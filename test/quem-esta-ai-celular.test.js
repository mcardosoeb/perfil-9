// Controlar pelo celular: a TV manda a tela, o celular manda os toques, e uma sala não alcança a outra.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { criarServidor } from '../server.js';

const CHAVES = ['a'.repeat(24), 'b'.repeat(24)];
async function abrir(t) {
  const s = criarServidor({ pastaDados: mkdtempSync(join(tmpdir(), 'quem-')) });
  await new Promise((r) => s.listen(0, r));
  t.after(() => s.encerrar());
  const base = `http://localhost:${s.address().port}/quem-esta-ai`;
  return {
    base,
    async post(rota, corpo) {
      const r = await fetch(`${base}/api/salas${rota}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
      return { status: r.status, ...(await r.json()) };
    },
    async ouvir(rota) {
      const leitor = (await fetch(`${base}/api/salas${rota}`)).body.getReader(), o = { texto: '', fechar: () => leitor.cancel() };
      o.ate = async (trecho) => { while (!o.texto.includes(trecho)) o.texto += new TextDecoder().decode((await leitor.read()).value); };
      return o;
    },
  };
}

test('a tela vai para o celular, o toque vai para a TV, e a outra família não recebe nada', async (t) => {
  const { base, post, ouvir } = await abrir(t);
  const [a, b] = (await Promise.all(CHAVES.map((chave) => post('', { chave })))).map((r) => r.codigo);
  assert.notEqual(a, b);
  const [tvA, tvB] = await Promise.all([a, b].map((c, i) => ouvir(`/${c}/eventos?papel=tv&chave=${CHAVES[i]}`)));
  const [celA, celB] = await Promise.all([a, b].map((c) => ouvir(`/${c}/eventos?papel=celular`)));
  await Promise.all([tvA, tvB].map((o) => o.ate('"celulares":1')));
  await post(`/${a}/tela`, { chave: CHAVES[0], tela: { tipo: 'pergunta', nome: 'Cobra', n: 1 } });
  await celA.ate('Cobra');
  await post(`/${a}/acao`, { tipo: 'acertou', n: 1 });
  await tvA.ate('"tipo":"acertou"');
  // O que vem depois, na sala B, chega sozinho.
  await post(`/${b}/tela`, { chave: CHAVES[1], tela: { nome: 'Gato' } });
  await post(`/${b}/acao`, { tipo: 'errou', n: 2 });
  await Promise.all([celB.ate('Gato'), tvB.ate('errou')]);
  assert.ok(!celB.texto.includes('Cobra') && !tvB.texto.includes('acertou'));
  assert.equal((await fetch(`${base}/api/salas/${a}/qr`)).headers.get('content-type'), 'image/svg+xml');
  await Promise.all([tvA, tvB].map((o) => o.fechar()));
  await celA.ate('"tv":false');
  assert.equal((await post(`/${a}/acao`, { tipo: 'acertou', n: 1 })).status, 409);
  await Promise.all([celA, celB].map((o) => o.fechar()));
});

test('só a TV dona da chave muda a tela ou refaz a sala', async (t) => {
  const { base, post } = await abrir(t);
  const refeita = await post('', { codigo: 'WXYZ', chave: CHAVES[0] }); // o servidor reiniciou
  assert.deepEqual([refeita.status, refeita.codigo], [201, 'WXYZ']);
  assert.equal((await post('', { codigo: 'WXYZ', chave: CHAVES[0] })).codigo, 'WXYZ');
  assert.notEqual((await post('', { codigo: 'WXYZ', chave: CHAVES[1] })).codigo, 'WXYZ');
  assert.equal((await post('/WXYZ/tela', { chave: CHAVES[1], tela: {} })).status, 403);
  assert.equal((await fetch(`${base}/api/salas/WXYZ/eventos?papel=tv&chave=${CHAVES[1]}`)).status, 403);
  assert.equal((await post('', { chave: 'x' })).status, 400);
  assert.equal((await fetch(`${base}/api/salas/ZZZZ`)).status, 404);
  assert.equal((await fetch(`${base}/celular`)).status, 200);
});
