// Servidor do Cardoso e Ação, ligado ao server.js: salas, ações (POST), estado ao vivo (SSE), relógio e o traço do desenho (WebSocket).
import { randomInt } from 'node:crypto';
import qrcode from 'qrcode-generator';
import { WebSocketServer } from 'ws';
import { abrirArquivo } from '../arquivo.js';
import { criarLimite, sortearCodigo } from '../codigo.js';
import { riscar } from '../traco-secreto/jogo.js';
import { carregarCartas } from './cartas.js';
import { aplicar, atualizar, ErroJogo, novaSala, visao } from './regras.js';

// A página mudou de nome em 2027-01-01. Arquivos, API e cookie continuam no endereço antigo, para ninguém perder a sala.
export const CAMINHO = '/imagem-cardoso', PAGINA = '/cardoso-e-acao';
const API = `${CAMINHO}/api`, DIA = 24 * 60 * 60_000, APARELHO = /^[\w-]{8,40}$/;
const MAX_SALAS = 2000, MAX_LEMBRADAS = 40, MAX_OUVINTES = 24;
const VENCE_VAZIA = 2 * DIA; // a TV cria uma sala sozinha, então sobram muitas vazias; as usadas não vencem
const NAO_ACHEI = 'Não achei essa sala. Confira o código na TV.';

export function criarImagemCardoso({ pastaDados, pastaCartas, versao, json, lerCorpo, ErroHttp, sorteio = () => randomInt(2 ** 40) / 2 ** 40 }) {
  const cartas = carregarCartas(pastaCartas);
  const { dados, gravar } = abrirArquivo(pastaDados, 'imagem-cardoso.json', { salas: [] });
  const salas = new Map(dados.salas.map((s) => [s.estado.codigo, { ...s, estado: atualizar(s.estado) }])); // código -> { estado, vistas, em }
  const ouvintes = new Map(); // código -> Set de { res, papel, aparelho }
  const desenhos = new Map(); // código -> { folha, tracos }, só na memória
  const relogios = new Map(); // código -> { prazo, espera }
  const { limitar, achar, limpar } = criarLimite(ErroHttp);
  const ws = new WebSocketServer({ noServer: true, maxPayload: 16_384 });

  let espera = null;
  function gravarAgora() {
    if (!espera) return;
    clearTimeout(espera);
    espera = null;
    try { gravar({ salas: [...salas.values()] }); } catch (erro) { console.error('Não consegui gravar o Cardoso e Ação:', erro.message); }
  }
  function guardar(estado, vistas = {}) {
    salas.set(estado.codigo, { estado, vistas, em: Date.now() });
    espera ??= setTimeout(gravarAgora, 500);
  }

  const evento = (tipo, dado) => `event: ${tipo}\ndata: ${JSON.stringify(dado)}\n\n`;
  function enviar(codigo) {
    const lista = [...(ouvintes.get(codigo) ?? [])], { estado, vistas } = salas.get(codigo);
    const conectados = { tv: lista.filter((o) => o.papel === 'tv').length, celular: new Set(lista.filter((o) => o.papel === 'celular').map((o) => o.aparelho)).size };
    for (const { res, papel, aparelho } of lista) res.write(evento('estado', { ...visao(estado, papel, aparelho, cartas, vistas), conectados, versao, agora: Date.now() }));
  }
  function desenhoDe(codigo) {
    const { folha } = salas.get(codigo).estado;
    if (desenhos.get(codigo)?.folha !== folha) desenhos.set(codigo, { folha, tracos: [] });
    return desenhos.get(codigo);
  }
  const desenhoInteiro = (codigo) => { const { folha, tracos } = desenhoDe(codigo); return evento('traco', { t: 'tudo', f: folha, tracos }); };

  // O fim do tempo é do servidor: vale mesmo se o celular apagar.
  function vigiar(codigo) {
    const { prazo } = salas.get(codigo).estado, atual = relogios.get(codigo);
    if (atual?.prazo === prazo) return;
    clearTimeout(atual?.espera);
    relogios.delete(codigo);
    if (!prazo) return;
    const alarme = setTimeout(() => {
      relogios.delete(codigo);
      if (salas.get(codigo)?.estado.prazo !== prazo) return;
      try { mudar(codigo, { tipo: 'tempo' }); } catch (erro) { if (!(erro instanceof ErroJogo)) console.error(erro); vigiar(codigo); }
    }, Math.max(0, prazo - Date.now()) + 5);
    alarme.unref();
    relogios.set(codigo, { prazo, espera: alarme });
  }
  function mudar(codigo, acao) {
    const { estado, vistas } = salas.get(codigo), copia = { ...vistas };
    const novo = aplicar(estado, acao, { cartas, vistas: copia, sorteio });
    guardar(novo, copia);
    vigiar(codigo);
    enviar(codigo);
    if (novo.folha !== estado.folha) for (const { res } of ouvintes.get(codigo) ?? []) res.write(desenhoInteiro(codigo));
    return novo;
  }
  for (const codigo of salas.keys()) vigiar(codigo);

  const pulso = setInterval(() => {
    for (const lista of ouvintes.values()) for (const { res } of lista) res.write(': vivo\n\n');
    for (const canal of ws.clients) {
      if (!canal.vivo) { canal.terminate(); continue; }
      canal.vivo = false;
      canal.ping();
    }
  }, 20_000);
  const faxina = setInterval(() => {
    for (const [codigo, { estado, vistas, em }] of salas) {
      if (ouvintes.has(codigo)) continue;
      desenhos.delete(codigo);
      if (Date.now() - em < VENCE_VAZIA || Object.keys(vistas).length || estado.equipes.some((q) => q.gente.length)) continue;
      salas.delete(codigo);
      espera ??= setTimeout(gravarAgora, 500);
    }
    limpar();
  }, 10 * 60_000);
  pulso.unref();
  faxina.unref();

  // O servidor grava o cookie porque o Safari apaga em 7 dias o que a página guarda sozinha.
  const lembradas = (req) => req.headers.cookie?.match(/(?:^|;\s*)salas_imagem=([A-Z.]*)/)?.[1].split('.') ?? [];
  function lembrar(req, res, codigo) {
    const lista = [...new Set([codigo, ...lembradas(req)])].filter((c) => salas.has(c)).slice(0, MAX_LEMBRADAS);
    res.setHeader('set-cookie', `salas_imagem=${lista.join('.')}; Path=${CAMINHO}; Max-Age=34560000; HttpOnly; SameSite=Lax`);
  }
  const resumir = ({ estado, em }) => ({
    codigo: estado.codigo, nome: estado.nome, em, emJogo: !['cadastro', 'fim'].includes(estado.fase),
    equipes: estado.equipes.map(({ cor, casa }) => ({ cor, casa })), jogadores: estado.equipes.reduce((n, q) => n + q.gente.length, 0),
  });

  return {
    atende: (caminho) => caminho.startsWith(`${API}/`),
    async api(req, res, url) {
      const rota = url.pathname.slice(API.length);
      if (rota === '/salas' && req.method === 'POST') {
        limitar(req, 'criar', 30);
        if (salas.size >= MAX_SALAS) throw new ErroHttp(503, 'Há salas demais no jogo. Continue em uma das que já existem.');
        const { nome } = await lerCorpo(req), codigo = sortearCodigo((c) => salas.has(c));
        guardar(novaSala(codigo, typeof nome === 'string' ? nome.replace(/\s+/g, ' ').trim().slice(0, 24) : ''));
        lembrar(req, res, codigo);
        return json(res, 201, { codigo });
      }
      // Só as salas em que este aparelho já entrou. As outras, de outras famílias, só com o código.
      if (rota === '/salas' && req.method === 'GET') {
        return json(res, 200, lembradas(req).map((c) => salas.get(c)).filter(Boolean).sort((a, b) => b.em - a.em).map(resumir));
      }
      const [, codigo, resto] = rota.match(/^\/salas\/([A-Z]{4})(?:\/(\w+))?$/) ?? [];
      if (!codigo) throw new ErroHttp(404, 'Endereço não encontrado.');
      const sala = achar(req, codigo, (c) => salas.get(c), NAO_ACHEI);

      if (!resto && req.method === 'GET') { lembrar(req, res, codigo); return json(res, 200, resumir(sala)); }
      if (resto === 'qr' && req.method === 'GET') {
        const protocolo = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http', qr = qrcode(0, 'M');
        qr.addData(`${protocolo}://${req.headers.host}${PAGINA}/celular?sala=${codigo}`);
        qr.make();
        res.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'no-store' });
        return res.end(qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true }));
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
        return res.write(desenhoInteiro(codigo));
      }
      if (resto === 'acao' && req.method === 'POST') {
        const acao = await lerCorpo(req);
        // rev antiga = toque duplo ou dois celulares ao mesmo tempo: não vale duas vezes.
        if (acao.rev !== salas.get(codigo).estado.rev) throw new ErroHttp(409, 'O jogo já mudou. Confira e toque de novo.');
        if (!APARELHO.test(acao.aparelho ?? '')) throw new ErroHttp(400, 'Aparelho inválido.');
        if (acao.tipo === 'tempo') throw new ErroHttp(422, 'O relógio é do servidor.');
        try { return json(res, 200, { rev: mudar(codigo, acao).rev }); } catch (erro) {
          if (erro instanceof ErroJogo) throw new ErroHttp(422, erro.message);
          throw erro;
        }
      }
      throw new ErroHttp(404, 'Endereço não encontrado.');
    },
    // O dedo de quem desenha. Devolve false se o endereço não é daqui.
    ligarTraco(req, soquete, cabeca) {
      if (!req.url.startsWith(`${API}/traco?`)) return false;
      const negar = () => { soquete.on('error', () => {}); soquete.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'); return true; };
      let url, origem;
      try { url = new URL(req.url, 'http://local'); origem = new URL(req.headers.origin).host; } catch { return negar(); }
      const codigo = url.searchParams.get('sala'), aparelho = url.searchParams.get('aparelho');
      if (origem !== req.headers.host || !APARELHO.test(aparelho ?? '')) return negar();
      try { achar(req, codigo, (c) => salas.get(c), NAO_ACHEI); } catch { return negar(); }
      ws.handleUpgrade(req, soquete, cabeca, (canal) => {
        canal.vivo = true;
        canal.on('pong', () => { canal.vivo = true; });
        canal.on('error', () => canal.terminate());
        canal.on('message', (texto) => {
          const estado = salas.get(codigo)?.estado;
          if (!estado) return canal.close();
          let m;
          try { m = JSON.parse(texto); } catch { return undefined; }
          if (estado.fase !== 'valendo' || estado.forma !== 'desenho') return undefined;
          // As regras da folha são as do Traço Secreto.
          const novo = riscar({ fase: 'desenhar', prazo: estado.prazo, aparelhos: [estado.aparelho], folha: estado.folha, desafio: null }, desenhoDe(codigo).tracos, aparelho, m);
          if (novo) for (const o of ouvintes.get(codigo) ?? []) if (o.aparelho !== aparelho || o.papel === 'tv') o.res.write(evento('traco', novo));
          return undefined;
        });
      });
      return true;
    },
    encerrar() {
      clearInterval(pulso);
      clearInterval(faxina);
      for (const { espera: alarme } of relogios.values()) clearTimeout(alarme);
      gravarAgora();
      for (const lista of ouvintes.values()) for (const { res } of lista) res.end();
      for (const canal of ws.clients) canal.terminate();
    },
  };
}
