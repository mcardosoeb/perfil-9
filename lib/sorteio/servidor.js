// Servidor do Sorteio, ligado ao server.js: salas, ações (POST) e estado ao vivo (SSE). Quem sorteia é o servidor; a TV só mostra.
import { randomInt } from 'node:crypto';
import qrcode from 'qrcode-generator';
import { abrirArquivo } from '../arquivo.js';
import { criarLimite, sortearCodigo } from '../codigo.js';
import { aplicar, noBalde, novaSala } from './regras.js';

export const CAMINHO = '/sorteio';
const API = `${CAMINHO}/api`, DIA = 24 * 60 * 60_000;
const MAX_SALAS = 2000, MAX_LEMBRADAS = 40, MAX_OUVINTES = 24;
const VENCE_VAZIA = 2 * DIA, VENCE = 180 * DIA; // a TV cria uma sala sozinha, então sobram muitas vazias

export function criarSorteio({ pastaDados, json, lerCorpo, ErroHttp, sorteio = (n) => randomInt(n) }) {
  const { dados, gravar } = abrirArquivo(pastaDados, 'sorteio.json', { salas: [] });
  const salas = new Map(dados.salas.map((s) => [s.estado.codigo, s])); // código -> { estado, em }
  const ouvintes = new Map(); // código -> Set de { res, papel }
  const { limitar, achar, limpar } = criarLimite(ErroHttp);

  let espera = null;
  function gravarAgora() {
    if (!espera) return;
    clearTimeout(espera);
    espera = null;
    try { gravar({ salas: [...salas.values()] }); } catch (erro) { console.error('Não consegui gravar o Sorteio:', erro.message); }
  }
  function guardar(estado) {
    salas.set(estado.codigo, { estado, em: Date.now() });
    espera ??= setTimeout(gravarAgora, 500);
  }

  function enviar(codigo) {
    const lista = [...(ouvintes.get(codigo) ?? [])], { estado } = salas.get(codigo);
    const de = (papel) => lista.filter((o) => o.papel === papel).length;
    const texto = `data: ${JSON.stringify({ ...estado, conectados: { tv: de('tv'), celular: de('celular') } })}\n\n`;
    for (const { res } of lista) res.write(texto);
  }

  const pulso = setInterval(() => { for (const lista of ouvintes.values()) for (const { res } of lista) res.write(': vivo\n\n'); }, 20_000);
  const faxina = setInterval(() => {
    for (const [codigo, { estado, em }] of salas) {
      if (ouvintes.has(codigo) || Date.now() - em < (estado.nomes.length ? VENCE : VENCE_VAZIA)) continue;
      salas.delete(codigo);
      espera ??= setTimeout(gravarAgora, 500);
    }
    limpar();
  }, 10 * 60_000);
  pulso.unref();
  faxina.unref();

  // O servidor grava o cookie porque o Safari apaga em 7 dias o que a página guarda sozinha.
  const lembradas = (req) => req.headers.cookie?.match(/(?:^|;\s*)salas_sorteio=([A-Z.]*)/)?.[1].split('.') ?? [];
  function lembrar(req, res, codigo) {
    const lista = [...new Set([codigo, ...lembradas(req)])].filter((c) => salas.has(c)).slice(0, MAX_LEMBRADAS);
    res.setHeader('set-cookie', `salas_sorteio=${lista.join('.')}; Path=${CAMINHO}; Max-Age=34560000; HttpOnly; SameSite=Lax`);
  }
  const resumir = ({ estado, em }) => ({ codigo: estado.codigo, nome: estado.nome, em, nomes: estado.nomes.length, faltam: noBalde(estado).length });

  return {
    atende: (caminho) => caminho.startsWith(`${API}/`),
    async api(req, res, url) {
      const rota = url.pathname.slice(API.length);
      if (rota === '/salas' && req.method === 'POST') {
        limitar(req, 'criar', 30);
        if (salas.size >= MAX_SALAS) throw new ErroHttp(503, 'Há salas demais no sorteio. Continue em uma das que já existem.');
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
      const sala = achar(req, codigo, (c) => salas.get(c), 'Não achei essa sala. Confira o código na TV.');

      if (!resto && req.method === 'GET') { lembrar(req, res, codigo); return json(res, 200, resumir(sala)); }
      if (resto === 'qr' && req.method === 'GET') {
        const protocolo = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http', qr = qrcode(0, 'M');
        qr.addData(`${protocolo}://${req.headers.host}${CAMINHO}/celular?sala=${codigo}`);
        qr.make();
        res.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'no-store' });
        return res.end(qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true }));
      }
      if (resto === 'eventos' && req.method === 'GET') {
        if ((ouvintes.get(codigo)?.size ?? 0) >= MAX_OUVINTES) throw new ErroHttp(503, 'Há aparelhos demais nesta sala.');
        const ouvinte = { res, papel: url.searchParams.get('papel') === 'celular' ? 'celular' : 'tv' };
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
        return enviar(codigo);
      }
      if (resto === 'acao' && req.method === 'POST') {
        const acao = await lerCorpo(req); // a sala pode ter mudado enquanto o pedido chegava: lê o estado só agora
        const { estado, repetidos = [] } = aplicar(salas.get(codigo).estado, acao, sorteio);
        guardar(estado);
        json(res, 200, { rev: estado.rev, repetidos });
        return enviar(codigo);
      }
      throw new ErroHttp(404, 'Endereço não encontrado.');
    },
    encerrar() {
      clearInterval(pulso);
      clearInterval(faxina);
      gravarAgora();
      for (const lista of ouvintes.values()) for (const { res } of lista) res.end();
    },
  };
}
