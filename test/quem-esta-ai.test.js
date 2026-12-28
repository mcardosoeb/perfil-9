import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { TEMAS } from '../public/quem-esta-ai/figuras.js';
import { escolher, repetir } from '../public/quem-esta-ai/escolha.js';
import { tirarFundo } from '../public/quem-esta-ai/casa.js';

test('toda figura tem desenho, nome e id próprio, e nenhum desenho sobra', () => {
  const todas = Object.values(TEMAS).flatMap((t) => t.figuras), usadas = new Set(Object.values(TEMAS).map((t) => t.capa).filter(Boolean));
  assert.equal(new Set(todas.map((f) => f.id)).size, todas.length);
  for (const f of todas) {
    assert.ok(f.nome && f.fala && (f.imagem || f.texto), f.id);
    for (const i of [f.imagem, f.contar?.imagem].filter(Boolean)) { usadas.add(i); assert.ok(existsSync(`public/quem-esta-ai/figuras/${i}.svg`), i); }
  }
  assert.deepEqual(readdirSync('public/quem-esta-ai/figuras').map((n) => n.replace('.svg', '')).filter((n) => !usadas.has(n)), []);
});

test('a partida traz de volta o que a criança errou e não repete figura', () => {
  const ids = [...'abcdefghijkl'], registro = { a: { certo: false, em: 1 }, b: { certo: false, em: 2 }, c: { certo: true, em: 3 }, d: { certo: true, em: 1 } };
  for (let i = 0; i < 200; i++) {
    const mao = escolher(ids, registro);
    assert.equal(new Set(mao).size, 8);
    for (const id of 'abcd') assert.ok(mao.includes(id));
  }
  assert.equal(escolher(['x', 'y'], {}).length, 2);
  const tudoErrado = Object.fromEntries(ids.map((id) => [id, { certo: false, em: 1 }]));
  assert.equal(new Set(escolher(ids, tudoErrado)).size, 8);
});

test('figura errada volta uma vez só', () => {
  const fila = repetir([...'abcdef'], 0, 'a');
  assert.equal(fila.join(''), 'abcdaef');
  assert.equal(repetir(fila, 4, 'a').join(''), 'abcdaef');
  assert.equal(repetir([...'ab'], 1, 'b').join(''), 'abb');
});

test('o recorte tira o fundo ligado à borda e guarda o branco de dentro', () => {
  const w = 9, data = new Uint8ClampedArray(w * w * 4).fill(255);
  for (let y = 2; y <= 6; y++) for (let x = 2; x <= 6; x++) if (x === 2 || x === 6 || y === 2 || y === 6) data.set([10, 10, 10, 255], (y * w + x) * 4);
  const { px, corte, resta } = tirarFundo({ data, width: w, height: w }, 30);
  assert.deepEqual(corte, [2, 2, 5, 5]);
  assert.equal(px[3], 0);
  assert.equal(px[(4 * w + 4) * 4 + 3], 255);
  assert.equal(Math.round(resta * 81), 25);
});
