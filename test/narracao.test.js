import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { criarNarrador, FALAS } from '../public/js/narracao.js';

// Sorteio com semente, para o teste dar sempre o mesmo resultado.
const semente = (s) => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };

test('toda fala tem gravação, e toda gravação é usada', () => {
  const usadas = [...new Set(Object.values(FALAS).flat())].sort();
  const arquivos = fs.readdirSync(new URL('../public/sons/narracao', import.meta.url)).map((f) => f.replace('.mp3', '')).sort();
  assert.deepEqual(usadas, arquivos);
});

test('fala de vez em quando: nem sempre, nem nunca', () => {
  const n = criarNarrador(semente(7));
  let falou = 0, calado = 0, maior = 0;
  for (let i = 0; i < 2000; i++) {
    if (n.sortear('errou', i * 20_000)) { falou += 1; calado = 0; } else maior = Math.max(maior, ++calado);
  }
  assert.ok(falou > 500 && falou < 1000, `falou ${falou} em 2000`);
  assert.ok(maior <= 8, `ficou ${maior} vezes calado`);
});

test('não fala duas vezes seguidas em menos de 12 segundos, mas a vitória sempre fala', () => {
  const n = criarNarrador(() => 0);
  assert.ok(n.sortear('acertou', 0));
  assert.equal(n.sortear('vez', 5000), null);
  assert.equal(n.sortear('vitoria', 6000), 'grande-dia');
  assert.ok(n.sortear('vez', 18_000));
});

test('não repete a fala que acabou de sair', () => {
  const s = semente(3), n = criarNarrador(s);
  let antes = null;
  for (let i = 0; i < 500; i++) {
    const f = n.sortear('errou', i * 20_000);
    if (f) { assert.notEqual(f, antes); antes = f; }
  }
});
