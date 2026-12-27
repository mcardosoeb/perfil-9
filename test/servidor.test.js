import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { criarServidor } from '../server.js';

const abrir = async (pastaDados) => {
  const s = criarServidor({ pastaDados });
  await new Promise((r) => s.listen(0, r));
  const base = `http://localhost:${s.address().port}`;
  const post = (rota, corpo = {}) => fetch(base + rota, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
  return { s, base, post };
};

test('cria mesa, conecta os dois aparelhos, recusa toque duplo e guarda a partida', async () => {
  const pasta = mkdtempSync(join(tmpdir(), 'pista-'));
  let { s, base, post } = await abrir(pasta);
  const { codigo } = await (await post('/api/salas')).json();
  assert.match(codigo, /^[A-Z]{4}$/);

  const fluxo = await fetch(`${base}/api/salas/${codigo}/eventos?papel=tabuleiro`);
  const leitor = fluxo.body.getReader();
  let recebido = '';
  const esperar = async (trecho) => { while (!recebido.includes(trecho)) recebido += new TextDecoder().decode((await leitor.read()).value); };
  await esperar('"fase":"cadastro"');

  const rota = `/api/salas/${codigo}/acao`;
  assert.equal((await post(rota, { tipo: 'adicionarJogador', cor: 'vermelho', rev: 0 })).status, 200);
  await esperar('"nome":"Arara"');
  assert.equal((await post(rota, { tipo: 'adicionarJogador', cor: 'azul', rev: 0 })).status, 409);
  assert.equal((await post(rota, { tipo: 'iniciar', rev: 1 })).status, 422);
  assert.equal((await post(rota, { tipo: '__proto__', rev: 1 })).status, 422);

  const qr = await (await fetch(`${base}/api/salas/${codigo}/qr`)).text();
  assert.match(qr, /<svg/);
  assert.equal((await fetch(`${base}/api/salas/ZZZZ`)).status, 404);
  await leitor.cancel();
  s.encerrar();

  ({ s, base } = await abrir(pasta));
  assert.equal((await fetch(`${base}/api/salas/${codigo}`)).status, 200);
  s.encerrar();
});

test('não entrega arquivos de fora da pasta pública', async () => {
  const { s, base } = await abrir(mkdtempSync(join(tmpdir(), 'pista-')));
  for (const c of ['/dados/cartas-1.txt', '/..%2fserver.js', '/..%2f..%2fetc/passwd']) assert.equal((await fetch(base + c)).status, 404);
  assert.equal((await fetch(`${base}/saude`)).status, 200);
  s.encerrar();
});
