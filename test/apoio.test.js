import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { criarServidor } from '../server.js';
import { diaValido } from '../lib/apoio.js';

async function abrir(t, pasta) {
  const linhas = [], log = console.log;
  console.log = (linha) => linhas.push(linha);
  const s = criarServidor({ pastaDados: pasta });
  console.log = log;
  await new Promise((r) => s.listen(0, r));
  t.after(() => s.encerrar());
  const base = `http://localhost:${s.address().port}/api/apoio`;
  return {
    s, codigo: linhas.join('\n').match(/#criar=([\w-]+)/)?.[1],
    ver: async (rota = '', cookie = '') => (await fetch(base + rota, { headers: { cookie } })).json(),
    post: (rota, corpo, cookie = '') => fetch(base + rota, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(corpo) }),
  };
}
const cracha = (r) => r.headers.get('set-cookie').split(';')[0];

test('só quem tem a senha mexe nos nomes, e a lista sobrevive a um reinício', async (t) => {
  const pasta = mkdtempSync(join(tmpdir(), 'apoio-'));
  const a = await abrir(t, pasta);
  assert.ok(a.codigo);
  assert.equal((await a.post('/senha', { codigo: 'errado', senha: 'senha-de-teste' })).status, 403);
  assert.equal((await a.post('/senha', { codigo: a.codigo, senha: 'curta' })).status, 422);
  assert.equal((await a.post('/nomes', { nome: 'Intruso', dia: '2026-12-28' })).status, 401);
  assert.equal((await a.post('/tirar', { id: 'x' }, 'apoio=inventado')).status, 401);
  const criada = await a.post('/senha', { codigo: a.codigo, senha: 'senha-de-teste' });
  assert.equal(criada.status, 200);
  assert.match(criada.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
  const dono = cracha(criada);
  assert.equal((await a.post('/senha', { codigo: a.codigo, senha: 'outra-senha' })).status, 403, 'o código vale uma vez só');

  assert.equal((await a.post('/nomes', { nome: '  ', dia: '2026-12-28' }, dono)).status, 422);
  assert.equal((await a.post('/nomes', { nome: 'Ana', dia: '2026-02-30' }, dono)).status, 422);
  assert.equal((await a.post('/nomes', { nome: ' Ana   Exemplo ', dia: '2026-12-27' }, dono)).status, 201);
  assert.equal((await a.post('/nomes', { nome: 'Ana Exemplo', dia: '2026-12-27' }, dono)).status, 422);
  const { nomes } = await (await a.post('/nomes', { nome: 'João <b>', dia: '2026-12-28' }, dono)).json();
  assert.deepEqual(await a.ver(), { nomes: [{ nome: 'João <b>', dia: '2026-12-28' }, { nome: 'Ana Exemplo', dia: '2026-12-27' }] });
  assert.deepEqual((await a.ver('/painel')).nomes, []);
  assert.ok(!readFileSync(join(pasta, 'apoio.json'), 'utf8').includes('senha-de-teste'));

  assert.match((await a.post('/jogou', {})).headers.get('set-cookie'), /^jogou=1; Path=\/; Max-Age/);

  const b = await abrir(t, pasta);
  assert.equal(b.codigo, undefined);
  assert.equal((await b.ver('/painel', dono)).dentro, true);
  assert.equal((await b.post('/tirar', { id: nomes[0].id }, dono)).status, 200);
  assert.equal((await b.ver()).nomes.length, 1);
  assert.equal((await b.post('/sair', {}, dono)).status, 200);
  assert.equal((await b.post('/tirar', { id: nomes[1].id }, dono)).status, 401);
  assert.equal((await b.post('/entrar', { senha: 'senha-de-teste' })).status, 200);
  for (let i = 0; i < 9; i++) assert.equal((await b.post('/entrar', { senha: 'errada' })).status, 403);
  assert.equal((await b.post('/entrar', { senha: 'senha-de-teste' })).status, 429);
});

test('datas', () => {
  assert.ok(diaValido('2026-12-28'));
  for (const d of ['2026-13-01', '2026-02-30', '28/12/2026', null, 5]) assert.ok(!diaValido(d));
});
