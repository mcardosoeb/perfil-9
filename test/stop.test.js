import test from 'node:test';
import assert from 'node:assert/strict';
import { agir, LETRAS, LETRAS_DA_RODA, novaPartida } from '../public/stop/regras.js';
import { CARTAS } from '../public/stop/temas.js';

const nova = (n = 3, mais = {}) => novaPartida({ nomes: Array.from({ length: n }, (_, i) => `J${i}`), totalCartas: CARTAS.length, sorteio: () => 0, ...mais });
const fazer = (e, ...acoes) => acoes.reduce((s, a) => agir(s, ...[a].flat()), e);
const jogar = (e, l) => fazer(e, ['letra', l], 'passar');
const iniciada = (n, mais) => fazer(nova(n, mais), ['tema', 0], 'comecar');

test('cartas com dois temas e nenhum tema repetido', () => {
  assert.equal(LETRAS.length, 20);
  assert.ok(CARTAS.every((c) => c.length === 2 && c.every((t) => t && t.length <= 46)));
  assert.equal(new Set(CARTAS.flat()).size, CARTAS.length * 2);
});

test('só passa a vez com letra marcada, e letra usada não volta na rodada', () => {
  let e = iniciada(3);
  assert.equal(agir(e, 'passar'), e);
  e = agir(e, 'letra', 'A');
  assert.deepEqual(agir(e, 'letra', 'A').marcadas, []);
  assert.deepEqual(agir(e, 'letra', 'B').marcadas, ['B']);
  e = agir(e, 'passar');
  assert.equal(e.vez, 1);
  assert.equal(e.fase, 'vez');
  assert.equal(agir(e, 'letra', 'A'), e);
});

test('o tempo tira da rodada, e o último ganha a carta', () => {
  let e = agir(jogar(iniciada(3), 'A'), 'acabouTempo');
  assert.deepEqual([e.fase, e.vez, e.dentro, e.aviso], ['pronto', 2, [0, 2], { quem: 1, motivo: 'tempo' }]);
  assert.deepEqual(e.usadas, ['A']);
  e = fazer(e, 'comecar', 'acabouTempo');
  assert.deepEqual([e.fase, e.ganhador, e.jogadores[0].cartas], ['rodada', 0, 1]);
  const volta = agir(e, 'voltar'); // foi a tempo
  assert.deepEqual([volta.fase, volta.vez, volta.dentro, volta.jogadores[0].cartas], ['pronto', 2, [0, 2], 0]);
  e = agir(e, 'proximaRodada');
  assert.deepEqual([e.fase, e.vez, e.usadas, e.dentro], ['carta', 1, [], [0, 1, 2]]);
});

test('resposta recusada devolve a letra e tira quem respondeu, sem mexer na vez', () => {
  let e = fazer(jogar(iniciada(3), 'A'), 'naoValeu');
  assert.deepEqual([e.fase, e.vez, e.dentro, e.usadas], ['pronto', 1, [1, 2], []]);
  e = agir(e, 'voltar');
  assert.deepEqual([e.dentro, e.usadas, e.vez], [[0, 1, 2], ['A'], 1]);
  assert.equal(agir(iniciada(3), 'naoValeu').fase, 'vez');
});

test('letras esgotadas: desempate com duas respostas, e o ganhador leva as duas cartas', () => {
  let e = iniciada(2);
  const primeira = e.carta;
  for (const l of LETRAS) e = jogar(e, l);
  assert.deepEqual([e.fase, e.pedir, e.premio, e.usadas], ['carta', 2, 2, []]);
  assert.notEqual(e.carta, primeira);
  e = fazer(e, ['tema', 1], 'comecar', ['letra', 'A']);
  assert.equal(agir(e, 'passar'), e);
  e = fazer(e, ['letra', 'B'], 'passar', 'acabouTempo');
  assert.equal(e.jogadores[e.ganhador].cartas, 2);
});

test('a partida acaba na meta, e carta que já saiu fica para o fim do baralho', () => {
  let e = nova(2, { meta: 1, vistas: Array.from({ length: CARTAS.length - 1 }, (_, i) => i) });
  assert.equal(e.carta, CARTAS.length - 1);
  e = fazer(e, ['tema', 0], 'comecar', 'acabouTempo');
  assert.equal(e.fase, 'fim');
  assert.equal(agir(e, 'proximaRodada'), e);
  assert.equal(agir(e, 'voltar').fase, 'pronto');
});

test('a roda vai de A a S: T não vale, e o desempate vem quando essas 17 acabam', () => {
  assert.equal(LETRAS_DA_RODA.join(''), 'ABCDEFGHIJLMNOPRS');
  let e = iniciada(2, { letras: LETRAS_DA_RODA });
  assert.equal(agir(e, 'letra', 'T'), e);
  for (const l of LETRAS_DA_RODA) { assert.equal(e.pedir, 1); e = jogar(e, l); }
  assert.deepEqual([e.pedir, e.usadas, e.fase], [2, [], 'carta']);
  const { letras: _, ...antiga } = iniciada(2); // partida guardada antes
  assert.deepEqual(agir(antiga, 'letra', 'V').marcadas, ['V']);
});
