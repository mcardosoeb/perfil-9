// Quem ajudou a manter o site: a lista pública da tarja e a página com senha em que o dono cadastra os nomes.
// Tudo fica em DATA_DIR/apoio.json. A senha é criada pelo dono, com um código de uso único que sai só no registro do servidor.
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const VALIDADE = 90 * 24 * 60 * 60_000; // tempo que o celular do dono continua dentro
const MAX_NOMES = 500, MAX_SESSOES = 10;
const resumo = (texto) => createHash('sha256').update(texto).digest('hex');
const iguais = (a, b) => timingSafeEqual(Buffer.from(resumo(a)), Buffer.from(resumo(b)));
const misturar = (senha, sal) => scryptSync(senha, sal, 32).toString('hex');

export function diaValido(dia) {
  if (typeof dia !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(dia)) return false;
  const data = new Date(`${dia}T00:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().startsWith(dia);
}

export function criarApoio({ pastaDados, trocarSenha = false, json, lerCorpo, limitar, ErroHttp }) {
  const arquivo = join(pastaDados, 'apoio.json');
  let dados = { senha: null, sessoes: [], nomes: [] };
  try { dados = { ...dados, ...JSON.parse(readFileSync(arquivo, 'utf8')) }; } catch (erro) {
    if (erro.code !== 'ENOENT') {
      console.error('Não consegui ler apoio.json:', erro.message);
      try { renameSync(arquivo, `${arquivo}.ruim`); } catch { /* segue sem ele */ }
    }
  }
  if (trocarSenha) dados = { ...dados, senha: null, sessoes: [] };
  let codigo = dados.senha ? null : randomBytes(9).toString('base64url');
  if (codigo) console.log(`Apoio: para criar a senha, abra /apoiadores#criar=${codigo}`);

  function gravar(novo) {
    mkdirSync(pastaDados, { recursive: true });
    writeFileSync(`${arquivo}.tmp`, JSON.stringify(novo), { mode: 0o600 });
    renameSync(`${arquivo}.tmp`, arquivo);
    dados = novo;
  }

  const cracha = (req) => req.headers.cookie?.match(/(?:^|;\s*)apoio=([\w-]+)/)?.[1];
  const dentro = (req) => {
    const c = cracha(req);
    return !!c && dados.sessoes.some((s) => s.ate > Date.now() && s.resumo === resumo(c));
  };
  function cookie(req, res, valor, segundos) {
    const seguro = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
    res.setHeader('set-cookie', `apoio=${valor}; Path=/api/apoio; Max-Age=${segundos}; HttpOnly; SameSite=Strict${seguro}`);
  }
  function entrar(req, res, novo) {
    const c = randomBytes(24).toString('base64url');
    const validas = novo.sessoes.filter((s) => s.ate > Date.now()).slice(-(MAX_SESSOES - 1));
    gravar({ ...novo, sessoes: [...validas, { resumo: resumo(c), ate: Date.now() + VALIDADE }] });
    cookie(req, res, c, VALIDADE / 1000);
  }

  // Do mais recente para o mais antigo.
  const ordenados = () => [...dados.nomes].reverse().sort((a, b) => b.dia.localeCompare(a.dia));

  async function api(req, res, url) {
    const rota = `${req.method} ${url.pathname.slice('/api/apoio'.length)}`;
    if (rota === 'GET ') return json(res, 200, { nomes: ordenados().map(({ nome, dia }) => ({ nome, dia })) });
    if (rota === 'GET /painel') {
      const ok = dentro(req);
      return json(res, 200, { temSenha: !!dados.senha, dentro: ok, nomes: ok ? ordenados() : [] });
    }
    if (rota === 'POST /senha') {
      const corpo = await lerCorpo(req);
      limitar(req, 'apoio', 10);
      if (!codigo || typeof corpo.codigo !== 'string' || !iguais(corpo.codigo, codigo)) throw new ErroHttp(403, 'Este link já foi usado ou venceu.');
      if (typeof corpo.senha !== 'string' || corpo.senha.length < 8 || corpo.senha.length > 200) throw new ErroHttp(422, 'Use uma senha com 8 letras ou números, ou mais.');
      const sal = randomBytes(16).toString('hex');
      entrar(req, res, { ...dados, senha: { sal, valor: misturar(corpo.senha, sal) }, sessoes: [] });
      codigo = null;
      return json(res, 200, { ok: true });
    }
    if (rota === 'POST /entrar') {
      const { senha } = await lerCorpo(req);
      limitar(req, 'apoio', 10);
      if (!dados.senha || typeof senha !== 'string' || senha.length > 200 || !iguais(misturar(senha, dados.senha.sal), dados.senha.valor)) throw new ErroHttp(403, 'Senha errada.');
      entrar(req, res, dados);
      return json(res, 200, { ok: true });
    }
    if (rota === 'POST /jogou') {
      await lerCorpo(req);
      res.setHeader('set-cookie', 'jogou=1; Path=/; Max-Age=34560000; SameSite=Lax');
      return json(res, 200, { ok: true });
    }
    if (!dentro(req)) throw new ErroHttp(401, 'Entre com a senha.');
    if (rota === 'POST /sair') {
      await lerCorpo(req);
      gravar({ ...dados, sessoes: dados.sessoes.filter((s) => s.resumo !== resumo(cracha(req))) });
      cookie(req, res, '', 0);
      return json(res, 200, { ok: true });
    }
    if (rota === 'POST /nomes') {
      const corpo = await lerCorpo(req);
      const nome = typeof corpo.nome === 'string' ? corpo.nome.replace(/\s+/g, ' ').trim() : '';
      if (!nome || nome.length > 80) throw new ErroHttp(422, 'Escreva o nome, com até 80 letras.');
      if (!diaValido(corpo.dia)) throw new ErroHttp(422, 'Confira a data.');
      if (dados.nomes.length >= MAX_NOMES) throw new ErroHttp(422, 'A lista está cheia. Tire um nome antigo.');
      if (dados.nomes.some((n) => n.nome === nome && n.dia === corpo.dia)) throw new ErroHttp(422, 'Este nome já está na tarja nesse dia.');
      gravar({ ...dados, nomes: [...dados.nomes, { id: randomUUID(), nome, dia: corpo.dia }] });
      return json(res, 201, { nomes: ordenados() });
    }
    if (rota === 'POST /tirar') {
      const { id } = await lerCorpo(req);
      gravar({ ...dados, nomes: dados.nomes.filter((n) => n.id !== id) });
      return json(res, 200, { nomes: ordenados() });
    }
    throw new ErroHttp(404, 'Endereço não encontrado.');
  }

  return { atende: (caminho) => caminho === '/api/apoio' || caminho.startsWith('/api/apoio/'), api };
}
