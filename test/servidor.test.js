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

test('o acervo passa de uma mesa para outra e sobrevive ao reinício', async () => {
  const pasta = mkdtempSync(join(tmpdir(), 'pista-'));
  let { s, base, post } = await abrir(pasta);
  const novaMesa = async () => {
    const { codigo } = await (await post('/api/salas')).json();
    await post(`/api/salas/${codigo}/acao`, { tipo: 'adicionarJogador', cor: 'roxo', rev: 0 });
    return codigo;
  };
  const palavras = async (codigo) => (await fetch(`${base}/api/salas/${codigo}/palavras?jogador=1`)).json();
  const codigo = await novaMesa(), pistas = Array.from({ length: 16 }, (_, i) => `Pista ${i}`);
  assert.equal((await post(`/api/salas/${codigo}/acao`, { tipo: 'guardarPalavra', jogador: 1, resposta: 'Zabumba', categoria: 'objeto', pistas, rev: 1 })).status, 200);
  for (const [tipo, extra, rev] of [['adicionarJogador', { cor: 'azul' }, 2], ['iniciar', {}, 3], ['abrirCarta', {}, 4]]) {
    assert.equal((await post(`/api/salas/${codigo}/acao`, { tipo, ...extra, rev })).status, 200);
  }
  s.encerrar();
  ({ s, base, post } = await abrir(pasta));
  const [p] = await palavras(await novaMesa());
  assert.equal(p.resposta, 'Zabumba');
  assert.ok(p.volta > Date.now() + 167 * 3_600_000);
  s.encerrar();
});
