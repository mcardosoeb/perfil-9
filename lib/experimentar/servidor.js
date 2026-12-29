// Salas dos jogos em teste (/experimentar), ligadas ao server.js por WebSocket.
// São prévias: a sala vive só na memória e some quando o servidor reinicia ou depois de 2 horas sem ninguém.
import { randomInt } from 'node:crypto';
import qrcode from 'qrcode-generator';
import { WebSocketServer } from 'ws';
import { achar as acharJogo, caminho } from '../../public/experimentar/js/catalogo.js';
import { criarLimite, sortearCodigo } from '../codigo.js';
import { criarSala } from './sala.js';

export const CAMINHO = '/experimentar';
const MAX_SALAS = 300, MAX_CANAIS = 16, PASSO = 100, DORME = 2 * 60 * 60_000, MAX_POR_SEGUNDO = 40;
const APARELHO = /^[\w-]{8,40}$/;

class ErroHttp extends Error {
  constructor(status, mensagem) { super(mensagem); this.status = status; }
}

// velocidade: só para os testes, quantos passos do jogo cabem em cada 0,1 s.
export function criarExperimentar({ velocidade = 1, sorteio = () => randomInt(2 ** 40) / 2 ** 40 } = {}) {
  const salas = new Map(); // código -> { sala, canais, em }
  const { limitar, achar, limpar } = criarLimite(ErroHttp);
  const ws = new WebSocketServer({ noServer: true, maxPayload: 2048 });
  const buscar = (req, codigo) => achar(req, codigo, (c) => salas.get(c), 'Não achei essa sala. Confira o código na TV.');
  const manda = (canal, dados) => { if (canal.readyState === 1) canal.send(JSON.stringify(dados)); };

  // Cada tela recebe só o que mudou para ela; o relógio vai junto, mas não conta como mudança.
  function enviar({ sala, canais }) {
    for (const canal of canais) {
      const visao = sala.visao(canal.papel, canal.aparelho), texto = JSON.stringify(visao);
      if (texto === canal.ultimo) continue;
      canal.ultimo = texto;
      manda(canal, { e: visao, t: sala.t });
    }
    for (const { nome, dados, para } of sala.colherEventos()) {
      for (const canal of canais) if (para === null ? canal.papel === 'tv' : canal.aparelho === para) manda(canal, { v: nome, d: dados });
    }
  }

  const relogio = setInterval(() => {
    for (const item of salas.values()) {
      if (item.sala.fase !== 'jogo' || !item.canais.size) continue; // sem ninguém olhando, o jogo espera
      try { for (let i = 0; i < velocidade; i++) item.sala.passar(PASSO / 1000); enviar(item); } catch (erro) { console.error(`Jogo em teste ${item.sala.jogo.id}:`, erro); item.sala.voltar(); enviar(item); }
    }
  }, PASSO);
  const pulso = setInterval(() => {
    for (const canal of ws.clients) {
      if (!canal.vivo) { canal.terminate(); continue; }
      canal.vivo = false;
      canal.ping();
    }
  }, 20_000);
  const faxina = setInterval(() => {
    for (const [codigo, { canais, em }] of salas) if (!canais.size && Date.now() - em > DORME) salas.delete(codigo);
    limpar();
  }, 10 * 60_000);
  for (const r of [relogio, pulso, faxina]) r.unref();

  ws.on('connection', (canal, req, item, papel, aparelho) => {
    const { sala, canais } = item;
    Object.assign(canal, { vivo: true, papel, aparelho: papel === 'celular' ? aparelho : null, ultimo: '' });
    canais.add(canal);
    if (papel === 'celular') sala.ligar(aparelho, true);
    enviar(item);
    let janela = 0, usados = 0;
    canal.on('pong', () => { canal.vivo = true; });
    canal.on('error', () => canal.terminate());
    canal.on('message', (dados) => {
      const agora = Math.floor(Date.now() / 1000);
      if (agora !== janela) { janela = agora; usados = 0; }
      if (++usados > MAX_POR_SEGUNDO) return;
      let acao;
      try { acao = JSON.parse(dados); } catch { return; }
      if (!acao || typeof acao !== 'object') return;
      item.em = Date.now();
      const erro = sala.receber(papel, canal.aparelho, acao);
      if (erro) manda(canal, { erro });
      enviar(item);
    });
    canal.on('close', () => {
      canais.delete(canal);
      item.em = Date.now();
      if (papel === 'celular' && ![...canais].some((c) => c.aparelho === aparelho)) sala.ligar(aparelho, false);
      enviar(item);
    });
  });

  const json = (res, status, corpo) => {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    res.end(JSON.stringify(corpo));
  };

  return {
    atende: (caminho) => caminho.startsWith(`${CAMINHO}/api/`),
    async api(req, res, url) {
      const rota = url.pathname.slice(`${CAMINHO}/api`.length);
      const [, novo] = rota.match(/^\/salas\/nova\/([a-z]+)$/) ?? [];
      if (novo && req.method === 'POST') {
        const jogo = acharJogo(novo);
        if (jogo?.tela !== 'tv') throw new ErroHttp(404, 'Jogo não encontrado.');
        limitar(req, 'criar', 40);
        if (salas.size >= MAX_SALAS) throw new ErroHttp(503, 'Há salas demais abertas. Tente daqui a pouco.');
        const codigo = sortearCodigo((c) => salas.has(c));
        salas.set(codigo, { sala: criarSala({ codigo, jogo, sorteio }), canais: new Set(), em: Date.now() });
        return json(res, 201, { codigo, jogo: jogo.id });
      }
      const [, codigo, resto] = rota.match(/^\/salas\/([A-Z]{4})(?:\/(\w+))?$/) ?? [];
      if (!codigo || req.method !== 'GET') throw new ErroHttp(404, 'Endereço não encontrado.');
      const { sala } = buscar(req, codigo);
      if (!resto) return json(res, 200, { codigo, jogo: sala.jogo.id });
      if (resto !== 'qr') throw new ErroHttp(404, 'Endereço não encontrado.');
      const protocolo = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
      const qr = qrcode(0, 'M');
      qr.addData(`${protocolo}://${req.headers.host}${caminho(sala.jogo)}/celular?sala=${codigo}`);
      qr.make();
      res.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'no-store' });
      return res.end(qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true }));
    },
    // Devolve false quando o endereço não é destes jogos.
    ligar(req, soquete, cabeca) {
      let url, origem;
      try { url = new URL(req.url, 'http://local'); } catch { return false; }
      if (url.pathname !== `${CAMINHO}/api/ao-vivo`) return false;
      const negar = () => { soquete.on('error', () => {}); soquete.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'); return true; };
      try { origem = new URL(req.headers.origin).host; } catch { return negar(); }
      const papel = url.searchParams.get('papel') === 'celular' ? 'celular' : 'tv', aparelho = url.searchParams.get('aparelho') ?? '';
      if (origem !== req.headers.host || (papel === 'celular' && !APARELHO.test(aparelho))) return negar();
      let item;
      try { item = buscar(req, url.searchParams.get('sala')); } catch { return negar(); }
      if (item.canais.size >= MAX_CANAIS) return negar();
      ws.handleUpgrade(req, soquete, cabeca, (canal) => ws.emit('connection', canal, req, item, papel, aparelho));
      return true;
    },
    encerrar() {
      for (const r of [relogio, pulso, faxina]) clearInterval(r);
      for (const canal of ws.clients) canal.terminate();
    },
  };
}
