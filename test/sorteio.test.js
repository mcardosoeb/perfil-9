import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { aplicar, MAX_NOMES, noBalde, novaSala } from '../lib/sorteio/regras.js';
import { criarServidor } from '../server.js';

const acaso = (n) => Math.floor(Math.random() * n);
const fazer = (e, acao, sorteio = acaso) => aplicar(e, { rev: e.rev, ...acao }, sorteio).estado;
const com = (texto) => fazer(novaSala('ABCD'), { tipo: 'adicionar', texto });

test('cada nome sai uma vez só, todos saem, e dá para recomeçar com os mesmos', () => {
  let e = com('Ana\nBia, Caio;Davi\n\n  Eva  Maria ');
  assert.deepEqual(e.nomes.map((n) => n.nome), ['Ana', 'Bia', 'Caio', 'Davi', 'Eva Maria']);
  while (noBalde(e).length) e = fazer(e, { tipo: 'sortear' });
  assert.deepEqual([...e.saiu].sort(), e.nomes.map((n) => n.id));
  assert.throws(() => fazer(e, { tipo: 'sortear' }), /já saíram/);
  e = fazer(e, { tipo: 'recomecar' });
  assert.equal(noBalde(e).length, 5);
});

test('o sorteio dá a mesma chance a todos', () => {
  const e = com('a,b,c,d'), vezes = {};
  for (let i = 0; i < 8000; i++) { const [id] = fazer(e, { tipo: 'sortear' }).saiu; vezes[id] = (vezes[id] ?? 0) + 1; }
  for (const id of [1, 2, 3, 4]) assert.ok(Math.abs(vezes[id] - 2000) < 250, `${id}: ${vezes[id]}`);
});

test('repetido não entra, toque duplo não sorteia duas vezes, e quem saiu não pode ser tirado', () => {
  let e = com('José, Ana');
  assert.deepEqual(aplicar(e, { tipo: 'adicionar', texto: 'JOSE\nBia' }, acaso).repetidos, ['JOSE']);
  assert.throws(() => fazer(e, { tipo: 'adicionar', texto: 'ana' }), /já está na lista/);
  assert.throws(() => fazer(e, { tipo: 'adicionar', texto: Array.from({ length: MAX_NOMES }, (_, i) => `n${i}`).join() }), /Cabem até/);
  assert.throws(() => fazer(e, { tipo: 'adicionar', texto: 'x'.repeat(41) }), /até 40 letras/);
  const rev = e.rev;
  e = fazer(e, { tipo: 'sortear' }, () => 0);
  assert.throws(() => aplicar(e, { tipo: 'sortear', rev }, acaso), /já mudou/);
  assert.throws(() => fazer(e, { tipo: 'remover', id: e.saiu[0] }), /já saiu/);
  e = fazer(e, { tipo: 'remover', id: noBalde(e)[0].id });
  // Nome novo depois de tirar outro não herda o número de ninguém.
  e = fazer(e, { tipo: 'adicionar', texto: 'Caio' });
  assert.deepEqual(noBalde(e).map((n) => [n.id, n.nome]), [[3, 'Caio']]);
});

test('servidor: a TV recebe na hora, a sala sobrevive ao reinício, e outra família não vê', async (t) => {
  const pastaDados = mkdtempSync(join(tmpdir(), 'sorteio-'));
  const abrir = async () => { const s = criarServidor({ pastaDados }); await new Promise((r) => s.listen(0, r)); t.after(() => s.encerrar()); return [s, `http://localhost:${s.address().port}`]; };
  let [s, base] = await abrir();
  const mandar = (rota, corpo) => fetch(`${base}/sorteio/api${rota}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
  const criada = await mandar('/salas', {}), cookie = criada.headers.get('set-cookie').split(';')[0], { codigo } = await criada.json();
  const fluxo = (await fetch(`${base}/sorteio/api/salas/${codigo}/eventos?papel=tv`)).body.getReader();
  let recebido = '';
  const esperar = async (texto) => { while (!recebido.includes(texto)) recebido += new TextDecoder().decode((await fluxo.read()).value); };
  await esperar('"rev":0');
  assert.equal((await mandar(`/salas/${codigo}/acao`, { tipo: 'adicionar', texto: 'Ana\nBia' })).status, 200);
  await esperar('"Bia"');
  assert.equal((await mandar(`/salas/${codigo}/acao`, { tipo: 'sortear', rev: 1 })).status, 200);
  assert.equal((await mandar(`/salas/${codigo}/acao`, { tipo: 'sortear', rev: 1 })).status, 422);
  await esperar('"rev":2');
  await fluxo.cancel();
  s.encerrar();
  [s, base] = await abrir();
  const lista = async (cabecalhos) => (await fetch(`${base}/sorteio/api/salas`, { headers: cabecalhos })).json();
  const [{ em, ...minha }] = await lista({ cookie });
  assert.deepEqual(minha, { codigo, nome: 'Sorteio', nomes: 2, faltam: 1 });
  assert.deepEqual(await lista({}), []);
  for (const tela of ['', '/tv', '/celular', '/um-celular']) assert.match(await (await fetch(`${base}/sorteio${tela}`)).text(), /\/v\d+\.\d+\.\d+\/sorteio\/app\.js/);
  assert.equal((await fetch(`${base}/v1.0.0/sorteio/app.js`)).status, 200);
  assert.equal((await fetch(`${base}/v1.0.0/traco-secreto/js/som.js`)).status, 200);
});
