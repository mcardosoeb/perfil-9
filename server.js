// Servidor do CARDOSO 9: arquivos da tela, ações do jogo (POST) e atualização ao vivo (SSE).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomInt } from 'node:crypto';
import qrcode from 'qrcode-generator';
import { carregarCartas } from './lib/cartas.js';
import { aplicar, ErroJogo, novaSala, visao } from './lib/jogo.js';
import { descansando, palavrasDe, podeSair, voltaEm } from './lib/acervo.js';
import { abrirArmazem } from './lib/armazem.js';
import { criarLimite, sortearCodigo } from './lib/codigo.js';
import { criarApoio } from './lib/apoio.js';
import { criarRecados } from './lib/recados.js';
import { CAMINHO as TESTE, criarExperimentar } from './lib/experimentar/servidor.js';
import { achar as acharTeste } from './public/experimentar/js/catalogo.js';
import { CAMINHO as QUEM, criarQuemEstaAi } from './lib/quem-esta-ai/servidor.js';
import { CAMINHO as IMAGEM, criarImagemCardoso, PAGINA as ACAO } from './lib/imagem-cardoso/servidor.js';
import { CAMINHO as SORTEIO, criarSorteio } from './lib/sorteio/servidor.js';
import { CAMINHO as TRACO, criarTracoSecreto } from './lib/traco-secreto/servidor.js';

const RAIZ = dirname(fileURLToPath(import.meta.url));
const PUBLICO = join(RAIZ, 'public');
const { version: VERSAO } = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8'));
const MAX_SALAS = 2000;
const MAX_LEMBRADAS = 40; // salas que um aparelho lembra
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8', '.mp3': 'audio/mpeg',
};
const CSP = "default-src 'self'; connect-src 'self' https://pt.wikipedia.org; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";

class ErroHttp extends Error {
  constructor(status, mensagem) { super(mensagem); this.status = status; }
}

export function criarServidor({ pastaDados, sorteio = () => randomInt(2 ** 40) / 2 ** 40, trocarSenha = false, velocidade, juntarNaCasa, novaCasa } = {}) {
  const cartas = carregarCartas(join(RAIZ, 'dados'));
  const armazem = abrirArmazem(pastaDados, cartas, juntarNaCasa, novaCasa);
  const { salas } = armazem;
  const traco = criarTracoSecreto({ pastaDados, pastaPalavras: join(RAIZ, 'dados', 'traco-secreto'), versao: VERSAO, casa: armazem.casa() });
  const experimentar = criarExperimentar({ velocidade });
  const ouvintes = new Map(); // código -> Set de { res, papel }
  const { limitar, achar, limpar: limparLimite } = criarLimite(ErroHttp);

  function conexoes(codigo) {
    const c = { tabuleiro: 0, cartas: 0 };
    for (const o of ouvintes.get(codigo) ?? []) c[o.papel] += 1;
    return c;
  }

  function enviar(codigo) {
    const lista = ouvintes.get(codigo);
    if (!lista?.size) return;
    const { estado, acervo } = salas.get(codigo);
    const conectados = conexoes(codigo);
    for (const { res, papel, aparelho } of lista) {
      res.write(`data: ${JSON.stringify({ ...visao(estado, papel, cartas, aparelho, { acervo }), conectados, versao: VERSAO, agora: Date.now() })}\n\n`);
    }
  }

  // O servidor grava o cookie porque o Safari apaga em 7 dias o que a página guarda sozinha.
  // Código antigo da Casa leva à sala de agora.
  const lembradas = (req) => [...new Set((req.headers.cookie?.match(/(?:^|;\s*)salas=([A-Z.]*)/)?.[1].split('.') ?? []).map((c) => armazem.buscar(c)?.estado.codigo).filter(Boolean))];
  function lembrar(req, res, codigo) {
    const lista = [...new Set([codigo, ...lembradas(req)])].filter((c) => salas.has(c)).slice(0, MAX_LEMBRADAS);
    res.setHeader('set-cookie', `salas=${lista.join('.')}; Path=/; Max-Age=34560000; HttpOnly; SameSite=Lax`);
  }

  const resumir = ({ estado: { codigo, nome, fase, rodada, jogadores }, acervo, em }) => ({
    codigo, nome, em, rodada, emJogo: fase !== 'cadastro' && fase !== 'fim',
    jogadores: jogadores.map(({ nome: n, cor }) => ({ nome: n, cor })), descansando: descansando(acervo, Date.now()),
  });

  const buscarSala = (req, codigo) => achar(req, codigo, armazem.buscar, 'Não achei essa sala. Confira o código no tabuleiro.');

  async function lerCorpo(req) {
    if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) throw new ErroHttp(415, 'Formato inválido.');
    let texto = '';
    for await (const parte of req) {
      texto += parte;
      if (texto.length > 8192) throw new ErroHttp(413, 'Pedido grande demais.');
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

  const quem = criarQuemEstaAi({ json, lerCorpo, ErroHttp });
  const sorteador = criarSorteio({ pastaDados, json, lerCorpo, ErroHttp });
  const imagem = criarImagemCardoso({ pastaDados, pastaCartas: join(RAIZ, 'dados', 'imagem-cardoso'), versao: VERSAO, json, lerCorpo, ErroHttp });

  async function api(req, res, url) {
    if (url.pathname === '/api/salas' && req.method === 'POST') {
      limitar(req, 'criar', 30);
      if (salas.size >= MAX_SALAS) throw new ErroHttp(503, 'Há salas demais no jogo. Continue em uma das que já existem.');
      const { nome: pedido } = await lerCorpo(req);
      const nome = typeof pedido === 'string' ? pedido.replace(/\s+/g, ' ').trim().slice(0, 24) : '';
      const codigo = sortearCodigo(armazem.existe);
      armazem.guardar(novaSala(codigo, nome || undefined));
      lembrar(req, res, codigo);
      return json(res, 201, { codigo });
    }
    // Só as salas em que este aparelho já entrou. As outras, de outras famílias, só com o código.
    if (url.pathname === '/api/salas' && req.method === 'GET') {
      const lista = lembradas(req).map((c) => salas.get(c)).filter(Boolean);
      return json(res, 200, lista.sort((a, b) => b.em - a.em).map(resumir));
    }
    const [, pedida, resto] = url.pathname.match(/^\/api\/salas\/([A-Z]{4})(?:\/(\w+))?$/) ?? [];
    if (!pedida) throw new ErroHttp(404, 'Endereço não encontrado.');
    const sala = buscarSala(req, pedida), { acervo } = sala, { codigo } = sala.estado;

    if (!resto && req.method === 'GET') {
      lembrar(req, res, codigo);
      return json(res, 200, resumir(sala));
    }

    if (resto === 'qr' && req.method === 'GET') {
      const protocolo = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
      const qr = qrcode(0, 'M');
      qr.addData(`${protocolo}://${req.headers.host}/cartas?mesa=${codigo}`);
      qr.make();
      res.writeHead(200, { 'content-type': TIPOS['.svg'], 'cache-control': 'no-store' });
      return res.end(qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true }));
    }

    // As palavras de um jogador, para ele conferir antes da partida. O tabuleiro nunca pede.
    if (resto === 'palavras' && req.method === 'GET') {
      if (sala.estado.fase !== 'cadastro') throw new ErroHttp(422, 'A partida já começou.');
      const cor = sala.estado.jogadores.find((j) => j.id === Number(url.searchParams.get('jogador')))?.cor;
      return json(res, 200, palavrasDe(acervo, cor).map((p) => ({ id: p.id, resposta: p.resposta, pronta: podeSair(acervo, p, Date.now()), volta: voltaEm(acervo, p, Date.now()) })));
    }

    if (resto === 'eventos' && req.method === 'GET') {
      const papel = url.searchParams.get('papel') === 'cartas' ? 'cartas' : 'tabuleiro';
      const ouvinte = { res, papel, aparelho: url.searchParams.get('aparelho')?.slice(0, 40) || null };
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
      const acao = await lerCorpo(req);
      // rev antiga = toque duplo ou os dois aparelhos ao mesmo tempo: não vale duas vezes.
      if (acao.rev !== sala.estado.rev) throw new ErroHttp(409, 'A sala já mudou. Confira e toque de novo.');
      const novo = aplicar(sala.estado, acao, { cartas, acervo, sorteio });
      armazem.guardar(novo);
      json(res, 200, { rev: novo.rev });
      return enviar(codigo);
    }
    throw new ErroHttp(404, 'Endereço não encontrado.');
  }

  // Jogo que saiu dos testes: /ID, /ID/tv, /ID/celular e /ID/um-celular. O endereço de quando estava em teste continua valendo.
  const jogoPronto = (caminho) => { const [, id] = caminho.match(/^\/([a-z]+)(?:\/(?:tv|celular|um-celular))?$/) ?? []; return acharTeste(id)?.pronto; };

  async function arquivo(req, res, url) {
    if (req.method !== 'GET' && req.method !== 'HEAD') throw new ErroHttp(405, 'Método não permitido.');
    let caminho;
    try { caminho = decodeURIComponent(url.pathname); } catch { throw new ErroHttp(400, 'Endereço inválido.'); }
    // /v1.42.0/js/app.js é /js/app.js: o endereço muda a cada versão, porque o navegador da TV reaproveita o arquivo antigo.
    caminho = caminho.replace(/^\/v\d+\.\d+\.\d+(?=\/(?:js|css|fontes|sons|quem-esta-ai|traco-secreto|sorteio|imagem-cardoso)\/)/, '');
    if (caminho === '/') caminho = '/hub.html';
    else if (['/central', '/apoiadores'].includes(caminho)) caminho = '/central.html';
    else if (['/cardoso-9', '/tabuleiro', '/cartas', '/um-celular'].includes(caminho)) caminho = '/index.html';
    else if ([TRACO, `${TRACO}/tv`, `${TRACO}/celular`, `${TRACO}/um-celular`].includes(caminho)) caminho = `${TRACO}/index.html`;
    else if ([QUEM, `${QUEM}/celular`].includes(caminho)) caminho += '/index.html';
    else if ([SORTEIO, `${SORTEIO}/tv`, `${SORTEIO}/celular`, `${SORTEIO}/um-celular`].includes(caminho)) caminho = `${SORTEIO}/index.html`;
    else if ([ACAO, `${ACAO}/tv`, `${ACAO}/celular`, `${ACAO}/um-celular`].includes(caminho)) caminho = `${IMAGEM}/index.html`;
    else if (caminho === '/stop') caminho = '/stop/index.html';
    else if (caminho === TESTE) caminho = `${TESTE}/index.html`;
    else if (acharTeste(caminho.match(/^\/experimentar\/([a-z]+)(?:\/(?:tv|celular))?$/)?.[1])) caminho = `${TESTE}/jogo.html`;
    else if (jogoPronto(caminho)) caminho = `${TESTE}/jogo.html`;
    // O nome antigo do Cardoso e Ação: QR codes e favoritos continuam abrindo.
    else if ([IMAGEM, `${IMAGEM}/`, `${IMAGEM}/tv`, `${IMAGEM}/celular`, `${IMAGEM}/um-celular`].includes(caminho)) {
      res.writeHead(302, { location: caminho.replace(IMAGEM, ACAO).replace(/\/$/, '') + url.search, 'cache-control': 'no-cache' });
      return res.end();
    }
    const destino = normalize(join(PUBLICO, caminho));
    if (!destino.startsWith(PUBLICO + sep)) throw new ErroHttp(404, 'Página não encontrada.');
    let conteudo;
    try { conteudo = await readFile(destino); } catch { throw new ErroHttp(404, 'Página não encontrada.'); }
    if (destino.endsWith('index.html')) conteudo = conteudo.toString().replaceAll('{{versao}}', VERSAO);
    const cache = extname(destino) === '.woff2' ? 'public, max-age=31536000, immutable' : 'no-cache';
    res.writeHead(200, { 'content-type': TIPOS[extname(destino)] ?? 'application/octet-stream', 'cache-control': cache });
    res.end(req.method === 'HEAD' ? undefined : conteudo);
  }

  const apoio = criarApoio({ pastaDados, trocarSenha, casas: () => ({ 'cardoso-9': armazem.casa(), 'traco-secreto': traco.casa() }), recados: criarRecados({ pastaDados, versao: VERSAO, ErroHttp }), json, lerCorpo, limitar, ErroHttp });

  const servidor = createServer(async (req, res) => {
    res.setHeader('x-content-type-options', 'nosniff');
    res.setHeader('referrer-policy', 'same-origin');
    res.setHeader('content-security-policy', CSP);
    try {
      const url = new URL(req.url, 'http://local');
      if (url.pathname === '/saude') return json(res, 200, { ok: true, versao: VERSAO });
      if (traco.atende(url.pathname)) await traco.api(req, res, url);
      else if (quem.atende(url.pathname)) await quem.api(req, res, url);
      else if (sorteador.atende(url.pathname)) await sorteador.api(req, res, url);
      else if (imagem.atende(url.pathname)) await imagem.api(req, res, url);
      else if (experimentar.atende(url.pathname)) await experimentar.api(req, res, url);
      else if (apoio.atende(url.pathname)) await apoio.api(req, res, url);
      else if (url.pathname.startsWith('/api/')) await api(req, res, url);
      else await arquivo(req, res, url);
    } catch (erro) {
      const status = erro instanceof ErroJogo ? 422 : erro.status ?? 500;
      if (status === 500) console.error(erro);
      if (!res.headersSent) json(res, status, { erro: status === 500 ? 'Algo deu errado. Tente de novo.' : erro.message });
      else res.end();
    }
  });

  servidor.on('upgrade', (req, soquete, cabeca) => { if (!experimentar.ligar(req, soquete, cabeca) && !imagem.ligarTraco(req, soquete, cabeca)) traco.ligarTraco(req, soquete, cabeca); });

  const pulso = setInterval(() => {
    for (const lista of ouvintes.values()) for (const { res } of lista) res.write(': vivo\n\n');
  }, 20_000);
  const faxina = setInterval(() => {
    armazem.limpar((codigo) => ouvintes.has(codigo));
    limparLimite();
  }, 10 * 60_000);
  pulso.unref();
  faxina.unref();

  servidor.encerrar = () => {
    clearInterval(pulso);
    clearInterval(faxina);
    armazem.gravarAgora();
    traco.encerrar();
    experimentar.encerrar();
    quem.encerrar();
    sorteador.encerrar();
    imagem.encerrar();
    for (const lista of ouvintes.values()) for (const { res } of lista) res.end();
    servidor.close();
    servidor.closeAllConnections();
  };
  return servidor;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const servidor = criarServidor({ pastaDados: process.env.DATA_DIR || join(RAIZ, 'data'), trocarSenha: process.env.TROCAR_SENHA_APOIO === '1', juntarNaCasa: process.env.JUNTAR_NA_CASA, novaCasa: process.env.NOVA_CASA });
  const porta = Number(process.env.PORT) || 3000;
  servidor.listen(porta, () => console.log(`CARDOSO 9 ${VERSAO} em http://localhost:${porta}`));
  for (const sinal of ['SIGTERM', 'SIGINT']) process.on(sinal, () => { servidor.encerrar(); process.exit(0); });
}
