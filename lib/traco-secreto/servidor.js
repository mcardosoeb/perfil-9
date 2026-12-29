// Servidor do Traço Secreto, ligado ao server.js: salas, ações, estado ao vivo (SSE) e o traço em tempo real (WebSocket).
// O traço sobe por WebSocket porque, com 130 ms até o servidor, um POST por vez atrasa cada pedaço em mais uma viagem.
import { randomInt } from 'node:crypto';
import { join } from 'node:path';
import qrcode from 'qrcode-generator';
import { WebSocketServer } from 'ws';
import { abrirArmazem, CASA } from './armazem.js';
import { aplicar, DESCANSO, ErroJogo, novaSala, riscar, visao } from './jogo.js';
import { carregarPalavras } from './palavras.js';

export const CAMINHO = '/traco-secreto';
const LETRAS = 'ABCDEFGHJKLMNPRSTUVXZ'; // sem as que se confundem (I, O, Q)
const MAX_SALAS = 2000, MAX_LEMBRADAS = 40, MAX_OUVINTES = 24;
const APARELHO = /^[\w-]{8,40}$/;

class ErroHttp extends Error {
  constructor(status, mensagem) { super(mensagem); this.status = status; }
}

export function criarTracoSecreto({ pastaDados, pastaPalavras, versao, sorteio = () => randomInt(2 ** 40) / 2 ** 40 }) {
  const listas = carregarPalavras(pastaPalavras);
  const armazem = abrirArmazem(join(pastaDados, 'traco-secreto'));
  const { salas } = armazem;
  const ouvintes = new Map(); // código -> Set de { res, papel, aparelho }
  const relogios = new Map(); // código -> { prazo, espera }
  const usos = new Map(); // limite de pedidos por IP
  const ws = new WebSocketServer({ noServer: true, maxPayload: 16_384 });

  function limitar(req, tipo, maximo) {
    const chave = `${tipo}|${req.headers['x-real-ip'] || req.socket.remoteAddress}`, agora = Date.now(), uso = usos.get(chave);
    if (!uso || uso.ate < agora) usos.set(chave, { n: 1, ate: agora + 10 * 60_000 });
    else if (++uso.n > maximo) throw new ErroHttp(429, 'Muitas tentativas. Espere alguns minutos.');
  }

  const celulares = (codigo) => new Set([...(ouvintes.get(codigo) ?? [])].filter((o) => o.papel === 'celular').map((o) => o.aparelho)).size;
  const tvs = (codigo) => [...(ouvintes.get(codigo) ?? [])].filter((o) => o.papel === 'tv').length;
  const evento = (tipo, dados) => `event: ${tipo}\ndata: ${JSON.stringify(dados)}\n\n`;

  function enviar(codigo, so = null) {
    const lista = so ? [so] : ouvintes.get(codigo) ?? [], { estado } = salas.get(codigo);
    const conectados = { tv: tvs(codigo), celular: celulares(codigo) };
    for (const { res, papel, aparelho } of lista) res.write(evento('estado', { ...visao(estado, papel, aparelho), conectados, versao, agora: Date.now() }));
  }
  function enviarTraco(codigo, dados, menos = null) {
    const texto = evento('traco', dados);
    for (const o of ouvintes.get(codigo) ?? []) if (o.aparelho !== menos || o.papel === 'tv') o.res.write(texto);
  }
  const desenhoAtual = ({ estado, desenhos }) => ({ t: 'tudo', f: estado.folha, tracos: desenhos[estado.folha] ?? [] });

  // O fim dos 60 segundos é do servidor: vale mesmo se o celular apagar.
  function vigiar(codigo) {
    const { prazo } = salas.get(codigo).estado, atual = relogios.get(codigo);
    if (atual?.prazo === prazo) return;
    clearTimeout(atual?.espera);
    relogios.delete(codigo);
    if (!prazo) return;
    const espera = setTimeout(() => {
      relogios.delete(codigo);
      if (salas.get(codigo)?.estado.prazo !== prazo) return;
      try { mudar(codigo, { tipo: 'tempo' }); } catch (erro) { if (!(erro instanceof ErroJogo)) console.error(erro); vigiar(codigo); }
    }, Math.max(0, prazo - Date.now()) + 5);
    espera.unref();
    relogios.set(codigo, { prazo, espera });
  }

  function mudar(codigo, acao) {
    const { estado, vistas } = salas.get(codigo);
    const novo = aplicar(estado, acao, { ...listas, vistas, sorteio, celulares: celulares(codigo) });
    armazem.guardar(novo);
    vigiar(codigo);
    enviar(codigo);
    if (novo.folha !== estado.folha) enviarTraco(codigo, desenhoAtual(salas.get(codigo)));
    return novo;
  }
  for (const codigo of salas.keys()) vigiar(codigo);

  // O servidor grava o cookie porque o Safari apaga em 7 dias o que a página guarda sozinha.
  const lembradas = (req) => req.headers.cookie?.match(/(?:^|;\s*)salas_traco=([A-Z.]*)/)?.[1].split('.') ?? [];
  function lembrar(req, res, codigo) {
    const lista = [...new Set([codigo, ...lembradas(req)])].filter((c) => salas.has(c)).slice(0, MAX_LEMBRADAS);
    res.setHeader('set-cookie', `salas_traco=${lista.join('.')}; Path=${CAMINHO}; Max-Age=34560000; HttpOnly; SameSite=Lax`);
  }
  const resumir = ({ estado: { codigo, nome, fase, rodada, jogadores, pontos }, vistas, em }) => ({
    codigo, nome, em, rodada, pontos, emJogo: fase !== 'cadastro' && fase !== 'fim', jogadores: jogadores.length,
    descansando: Object.values(vistas).filter((quando) => Date.now() - quando < DESCANSO).length,
  });

  async function lerCorpo(req) {
    if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) throw new ErroHttp(415, 'Formato inválido.');
    let texto = '';
    for await (const parte of req) {
      texto += parte;
      if (texto.length > 4096) throw new ErroHttp(413, 'Pedido grande demais.');
    }
    let corpo;
    try { corpo = JSON.parse(texto); } catch { /* tratado abaixo */ }
    if (!corpo || typeof corpo !== 'object') throw new ErroHttp(400, 'Pedido inválido.');
    return corpo;
  }
  const json = (res, status, corpo) => {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    res.end(JSON.stringify(corpo));
  };

  async function api(req, res, url) {
    const rota = url.pathname.slice(`${CAMINHO}/api`.length);
    if (rota === '/salas' && req.method === 'POST') {
      limitar(req, 'criar', 30);
      if (salas.size >= MAX_SALAS) throw new ErroHttp(503, 'Há salas demais no jogo. Continue em uma das que já existem.');
      const { nome: pedido } = await lerCorpo(req);
      const nome = typeof pedido === 'string' ? pedido.replace(/\s+/g, ' ').trim().slice(0, 24) : '';
      let codigo;
      do codigo = Array.from({ length: 4 }, () => LETRAS[randomInt(LETRAS.length)]).join(''); while (salas.has(codigo));
      armazem.guardar(novaSala(codigo, nome || undefined));
      lembrar(req, res, codigo);
      return json(res, 201, { codigo });
    }
    // As salas em que este aparelho já entrou, e a Casa. As outras só com o código.
    if (rota === '/salas' && req.method === 'GET') {
      const lista = [...new Set([CASA, ...lembradas(req)])].map((c) => salas.get(c)).filter(Boolean);
      return json(res, 200, lista.sort((a, b) => b.em - a.em).map(resumir));
    }
    const [, codigo, resto] = rota.match(/^\/salas\/([A-Z]{4})(?:\/(\w+))?$/) ?? [];
    if (!codigo) throw new ErroHttp(404, 'Endereço não encontrado.');
    const sala = salas.get(codigo);
    if (!sala) {
      limitar(req, 'erro', 60); // freia quem tenta adivinhar códigos
      throw new ErroHttp(404, 'Não achei essa sala. Confira o código na TV.');
    }

    if (!resto && req.method === 'GET') { lembrar(req, res, codigo); return json(res, 200, resumir(sala)); }

    if (resto === 'qr' && req.method === 'GET') {
      const protocolo = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
      const qr = qrcode(0, 'M');
      qr.addData(`${protocolo}://${req.headers.host}${CAMINHO}/celular?sala=${codigo}`);
      qr.make();
      res.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'no-store' });
      return res.end(qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true }));
    }

    // Só os desenhos de rodadas que já acabaram.
    if (resto === 'galeria' && req.method === 'GET') {
      return json(res, 200, Object.fromEntries(sala.estado.galeria.map((g) => [g.folha, sala.desenhos[g.folha] ?? []])));
    }

    if (resto === 'eventos' && req.method === 'GET') {
      const papel = url.searchParams.get('papel') === 'celular' ? 'celular' : 'tv', aparelho = url.searchParams.get('aparelho');
      if (papel === 'celular' && !APARELHO.test(aparelho ?? '')) throw new ErroHttp(400, 'Aparelho inválido.');
      if ((ouvintes.get(codigo)?.size ?? 0) >= MAX_OUVINTES) throw new ErroHttp(503, 'Há aparelhos demais nesta sala.');
      const ouvinte = { res, papel, aparelho };
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' });
      res.write('retry: 1500\n\n');
      if (!ouvintes.has(codigo)) ouvintes.set(codigo, new Set());
      ouvintes.get(codigo).add(ouvinte);
      req.on('close', () => {
        const lista = ouvintes.get(codigo);
        lista?.delete(ouvinte);
        if (lista && !lista.size) ouvintes.delete(codigo);
        if (salas.has(codigo)) enviar(codigo);
      });
      enviar(codigo);
      return res.write(evento('traco', desenhoAtual(sala)));
    }

    if (resto === 'acao' && req.method === 'POST') {
      const acao = await lerCorpo(req), { estado } = salas.get(codigo);
      // rev antiga = toque duplo ou os dois celulares ao mesmo tempo: não vale duas vezes.
      if (acao.rev !== estado.rev) throw new ErroHttp(409, 'O jogo já mudou. Confira e toque de novo.');
      if (!APARELHO.test(acao.aparelho ?? '')) throw new ErroHttp(400, 'Aparelho inválido.');
      if (acao.tipo === 'tempo') throw new ErroHttp(422, 'O relógio é do servidor.');
      return json(res, 200, { rev: mudar(codigo, acao).rev });
    }

    // Trocar de sala pelo celular leva a TV junto: ninguém precisa mexer nela.
    if (resto === 'levar' && req.method === 'POST') {
      const { para } = await lerCorpo(req);
      if (typeof para !== 'string' || !salas.has(para)) throw new ErroHttp(404, 'Não achei essa sala.');
      for (const { res: r } of ouvintes.get(codigo) ?? []) r.write(evento('ir', { sala: para }));
      return json(res, 200, { ok: true });
    }
    throw new ErroHttp(404, 'Endereço não encontrado.');
  }

  ws.on('connection', (canal, req, codigo, aparelho) => {
    canal.vivo = true;
    canal.on('pong', () => { canal.vivo = true; });
    canal.on('error', () => canal.terminate());
    canal.on('message', (dados) => {
      const sala = salas.get(codigo);
      if (!sala) return canal.close();
      let m;
      try { m = JSON.parse(dados); } catch { return; }
      const desenho = (sala.desenhos[sala.estado.folha] ??= []);
      const novo = riscar(sala.estado, desenho, aparelho, m);
      if (novo) enviarTraco(codigo, novo, aparelho);
    });
  });

  const pulso = setInterval(() => {
    for (const lista of ouvintes.values()) for (const { res } of lista) res.write(': vivo\n\n');
    for (const canal of ws.clients) {
      if (!canal.vivo) { canal.terminate(); continue; }
      canal.vivo = false;
      canal.ping();
    }
  }, 20_000);
  const faxina = setInterval(() => {
    armazem.limpar((codigo) => ouvintes.has(codigo));
    for (const [chave, uso] of usos) if (uso.ate < Date.now()) usos.delete(chave);
  }, 10 * 60_000);
  pulso.unref();
  faxina.unref();

  return {
    atende: (caminho) => caminho.startsWith(`${CAMINHO}/api/`),
    async api(req, res, url) {
      try { await api(req, res, url); } catch (erro) {
        const status = erro instanceof ErroJogo ? 422 : erro.status ?? 500;
        if (status === 500) console.error(erro);
        if (!res.headersSent) json(res, status, { erro: status === 500 ? 'Algo deu errado. Tente de novo.' : erro.message });
        else res.end();
      }
    },
    ligarTraco(req, soquete, cabeca) {
      const negar = () => { soquete.on('error', () => {}); soquete.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'); };
      let url, origem;
      try { url = new URL(req.url, 'http://local'); origem = new URL(req.headers.origin).host; } catch { return negar(); }
      const codigo = url.searchParams.get('sala'), aparelho = url.searchParams.get('aparelho');
      if (url.pathname !== `${CAMINHO}/api/traco` || origem !== req.headers.host || !salas.has(codigo) || !APARELHO.test(aparelho ?? '')) return negar();
      ws.handleUpgrade(req, soquete, cabeca, (canal) => ws.emit('connection', canal, req, codigo, aparelho));
    },
    encerrar() {
      clearInterval(pulso);
      clearInterval(faxina);
      for (const { espera } of relogios.values()) clearTimeout(espera);
      for (const codigo of ouvintes.keys()) armazem.marcar(codigo); // o desenho em andamento também fica guardado
      armazem.gravarAgora();
      for (const lista of ouvintes.values()) for (const { res } of lista) res.end();
      for (const canal of ws.clients) canal.terminate();
    },
  };
}
