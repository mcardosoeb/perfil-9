// Liga o celular do adulto à TV no Quem Está Aí?. O jogo roda na TV; aqui só passam a tela atual (TV -> celular) e os toques (celular -> TV).
// Nada é gravado: a sala vive na memória, e a TV a refaz com a sua chave quando o servidor reinicia.
import qrcode from 'qrcode-generator';
import { criarLimite, sortearCodigo } from '../codigo.js';

export const CAMINHO = '/quem-esta-ai';
const API = `${CAMINHO}/api`;
const MAX_SALAS = 500, MAX_CELULARES = 8, DORME = 2 * 60 * 60_000;
const CHAVE = /^[0-9a-f]{24}$/, CODIGO = /^[A-Z]{4}$/;

export function criarQuemEstaAi({ json, lerCorpo, ErroHttp }) {
  const salas = new Map(); // código -> { chave, tela, tvs, celulares, em }
  const { limitar, achar, limpar } = criarLimite(ErroHttp);
  const manda = (res, dados) => res.write(`data: ${JSON.stringify(dados)}\n\n`);
  const paraCelulares = (s) => { for (const res of s.celulares) manda(res, { tv: s.tvs.size > 0, tela: s.tela }); };
  const paraTv = (s, dados) => { for (const res of s.tvs) manda(res, dados); };
  const soATv = (s, chave) => { if (chave !== s.chave) throw new ErroHttp(403, 'Só a TV desta sala pode fazer isso.'); };

  const pulso = setInterval(() => { for (const s of salas.values()) for (const res of [...s.tvs, ...s.celulares]) res.write(': vivo\n\n'); }, 20_000);
  const faxina = setInterval(() => {
    for (const [codigo, s] of salas) if (!s.tvs.size && !s.celulares.size && Date.now() - s.em > DORME) salas.delete(codigo);
    limpar();
  }, 10 * 60_000);
  pulso.unref();
  faxina.unref();

  return {
    atende: (caminho) => caminho.startsWith(`${API}/`),
    async api(req, res, url) {
      const rota = url.pathname.slice(API.length);
      if (rota === '/salas' && req.method === 'POST') {
        const { codigo: antigo, chave } = await lerCorpo(req);
        if (!CHAVE.test(chave)) throw new ErroHttp(400, 'Pedido inválido.');
        if (salas.get(antigo)?.chave === chave) return json(res, 200, { codigo: antigo });
        limitar(req, 'criar', 40);
        if (salas.size >= MAX_SALAS) throw new ErroHttp(503, 'Há TVs demais ligadas. Tente daqui a pouco.');
        const codigo = CODIGO.test(antigo) && antigo !== 'CASA' && !salas.has(antigo) ? antigo : sortearCodigo((c) => salas.has(c));
        salas.set(codigo, { chave, tela: null, tvs: new Set(), celulares: new Set(), em: Date.now() });
        return json(res, 201, { codigo });
      }
      const [, codigo, resto] = rota.match(/^\/salas\/([A-Z]{4})(?:\/(\w+))?$/) ?? [];
      if (!codigo) throw new ErroHttp(404, 'Endereço não encontrado.');
      const s = achar(req, codigo, (c) => salas.get(c), 'Não achei essa TV. Confira o código que aparece nela.');
      s.em = Date.now();

      if (!resto && req.method === 'GET') return json(res, 200, { codigo });
      if (resto === 'qr' && req.method === 'GET') {
        const protocolo = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http', qr = qrcode(0, 'M');
        qr.addData(`${protocolo}://${req.headers.host}${CAMINHO}/celular?sala=${codigo}`);
        qr.make();
        res.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'no-store' });
        return res.end(qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true }));
      }
      if (resto === 'eventos' && req.method === 'GET') {
        const tv = url.searchParams.get('papel') === 'tv';
        if (tv) soATv(s, url.searchParams.get('chave'));
        else if (s.celulares.size >= MAX_CELULARES) throw new ErroHttp(503, 'Já há celulares demais nesta TV.');
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' });
        res.write('retry: 1500\n\n');
        const lista = tv ? s.tvs : s.celulares;
        const avisar = () => { paraTv(s, { celulares: s.celulares.size }); if (tv) paraCelulares(s); };
        lista.add(res);
        req.on('close', () => { lista.delete(res); s.em = Date.now(); avisar(); });
        if (!tv) manda(res, { tv: s.tvs.size > 0, tela: s.tela });
        return avisar();
      }
      if (resto === 'tela' && req.method === 'POST') {
        const { chave, tela } = await lerCorpo(req);
        soATv(s, chave);
        s.tela = tela ?? null;
        json(res, 200, {});
        return paraCelulares(s);
      }
      if (resto === 'acao' && req.method === 'POST') {
        const { tipo, valor, n } = await lerCorpo(req);
        if (!s.tvs.size) throw new ErroHttp(409, 'A TV saiu do jogo. Abra o jogo nela de novo.');
        paraTv(s, { acao: { tipo, valor, n } });
        return json(res, 200, {});
      }
      throw new ErroHttp(404, 'Endereço não encontrado.');
    },
    encerrar() {
      clearInterval(pulso);
      clearInterval(faxina);
      for (const s of salas.values()) for (const res of [...s.tvs, ...s.celulares]) res.end();
    },
  };
}
