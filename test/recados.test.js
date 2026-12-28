import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { criarServidor } from '../server.js';
import { criarRecados, resumirAparelho } from '../lib/recados.js';

const pasta = () => mkdtempSync(join(tmpdir(), 'recados-'));
class ErroHttp extends Error { constructor(status, m) { super(m); this.status = status; } }

test('qualquer pessoa manda, e só o dono lê, resolve e apaga', async (t) => {
  const linhas = [], log = console.log;
  console.log = (l) => linhas.push(l);
  const s = criarServidor({ pastaDados: pasta() });
  console.log = log;
  await new Promise((r) => s.listen(0, r));
  t.after(() => s.encerrar());
  const base = `http://localhost:${s.address().port}/api/apoio`;
  const ver = async (rota = '', cookie = '') => (await fetch(base + rota, { headers: { cookie } })).json();
  const post = (rota, corpo, cookie = '') => fetch(base + rota, { method: 'POST', headers: { 'content-type': 'application/json', cookie, 'user-agent': 'Mozilla/5.0 (iPhone) Safari/600' }, body: JSON.stringify(corpo) });

  assert.equal((await post('/recado', { jogo: 'stop', tipo: 'erro', texto: '  A tecla <b>M</b> travou  ', nome: 'Ana', tela: '390 x 800' })).status, 201);
  assert.equal((await post('/recado', { jogo: 'site', tipo: 'sugestao', texto: 'Mais um jogo', tela: '<script>' })).status, 201);
  for (const ruim of [{ jogo: 'outro', tipo: 'erro', texto: 'a' }, { jogo: 'constructor', tipo: 'erro', texto: 'a' }, { jogo: 'stop', tipo: 'x', texto: 'a' }, { jogo: 'stop', tipo: 'erro', texto: ' \n ' }, { jogo: 'stop', tipo: 'erro', texto: 'a'.repeat(1001) }]) assert.equal((await post('/recado', ruim)).status, 422);

  assert.deepEqual(await ver(), { nomes: [] }, 'visitante não sabe que há recados');
  assert.deepEqual((await ver('/painel')).recados, []);
  for (const rota of ['/recados/vistos', '/recados/resolver', '/recados/apagar']) assert.equal((await post(rota, { id: 'x' })).status, 401);

  const codigo = linhas.join('\n').match(/#criar=([\w-]+)/)[1];
  const dono = (await post('/senha', { codigo, senha: 'senha-de-teste' })).headers.get('set-cookie').split(';')[0];
  assert.equal((await ver('', dono)).novos, 2);
  const { recados: [segundo, primeiro] } = await ver('/painel', dono);
  assert.equal(segundo.tela, '');
  assert.deepEqual([primeiro.jogo, primeiro.texto, primeiro.nome, primeiro.aparelho, primeiro.tela], ['Stop', 'A tecla <b>M</b> travou', 'Ana', 'iPhone, Safari', '390 x 800']);
  await post('/recados/vistos', { ate: segundo.em }, dono);
  assert.equal((await ver('', dono)).novos, 0);
  assert.equal((await (await post('/recados/resolver', { id: primeiro.id, resolvido: true }, dono)).json()).recados[1].resolvido, true);
  assert.equal((await (await post('/recados/apagar', { id: segundo.id }, dono)).json()).recados.length, 1);
  assert.equal((await fetch(base.replace('/api/apoio', '/central'))).status, 200);
  assert.equal((await fetch(base.replace('/api/apoio', '/apoiadores'))).status, 200);
  for (let i = 0; i < 5; i++) await post('/recado', { jogo: 'stop', tipo: 'erro', texto: 'de novo' });
  assert.equal((await post('/recado', { jogo: 'stop', tipo: 'erro', texto: 'de novo' })).status, 429);
});

test('a caixa sobrevive a um reinício e, cheia, só perde os resolvidos', () => {
  const pastaDados = pasta(), abrir = () => criarRecados({ pastaDados, versao: '1', ErroHttp });
  const a = abrir(), mandar = (x) => x.receber({ jogo: 'stop', tipo: 'erro', texto: 'oi' }, '');
  for (let i = 0; i < 1000; i++) mandar(a);
  assert.throws(() => mandar(a), { status: 503 });
  a.resolver(a.listar()[3].id, true);
  mandar(a);
  const b = abrir();
  assert.equal(b.listar().length, 1000);
  assert.ok(b.listar().every((r) => !r.resolvido));
});

test('aparelho', () => {
  assert.equal(resumirAparelho('Mozilla/5.0 (Macintosh) Version/18 Safari/605', true), 'iPad, Safari');
  assert.equal(resumirAparelho('Mozilla/5.0 (Linux; Android 14; SM-X200) Chrome/120 Safari/537'), 'Tablet Android, Chrome');
  assert.equal(resumirAparelho('Mozilla/5.0 (SMART-TV; Linux; Tizen 7.0) SamsungBrowser/4 TV Safari/537'), 'TV, Samsung Internet');
  assert.equal(resumirAparelho(), 'Aparelho desconhecido');
});
