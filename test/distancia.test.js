import test from 'node:test';
import assert from 'node:assert/strict';
import { carregarCartas } from '../lib/cartas.js';
import { aplicar, completar, mesmaPalavra, novaSala, visao } from '../lib/jogo.js';
import { maiusculas } from '../public/js/palpite.js';

const cartas = carregarCartas(new URL('../dados', import.meta.url).pathname);
const ctx = { cartas, sorteio: Math.random };
const P = 'celular-principal', L = 'celular-longe';
const fazer = (e, ...acoes) => acoes.reduce((s, a) => aplicar(s, { aparelho: P, lar: 1, ...a }, ctx), e);
// Arara e Lua na casa 1, Luke na casa 2, sem ordens do dia.
function mesa() {
  let e = fazer(novaSala('ABCD'), ...['vermelho', 'azul', 'branco'].map((cor) => ({ tipo: 'adicionarJogador', cor })), { tipo: 'configurar', distancia: true });
  e = fazer(e, { tipo: 'mudarDeLar', id: e.jogadores[1].id, lar: 2 }, { tipo: 'iniciar' }, { tipo: 'abrirCarta' });
  return { ...e, ordem: [...Array(20).keys()].map((i) => i % 16) };
}
const abrir = (numero, mais) => ({ tipo: 'abrirPista', numero, ...mais });
const dizer = (texto, mais) => ({ tipo: 'responder', texto, ...mais });
const resposta = (e) => cartas.find((c) => c.id === e.carta).resposta;

test('o palpite só tem maiúsculas sem acento, e a palavra tem de ser igual', () => {
  assert.equal(maiusculas('Violão é ótimo! 9'), 'VIOLAO E OTIMO 9');
  assert.ok(mesmaPalavra('GUARDA CHUVA', 'Guarda-chuva'));
  assert.ok(mesmaPalavra('O VIOLAO', 'Violão'));
  for (const quase of ['VIOLOES', 'VIOLA', 'VIOLAO AZUL', 'O']) assert.ok(!mesmaPalavra(quase, 'Violão'), quase);
  // Toda resposta do baralho pode ser escrita com as teclas permitidas.
  for (const c of cartas) assert.ok(mesmaPalavra(maiusculas(c.resposta), c.resposta), c.id);
  const todas = cartas.map((c) => maiusculas(c.resposta).replace(/^(O|A|OS|AS|UM|UMA) +/, '').replace(/[ -]/g, ''));
  assert.ok(todas.every(Boolean));
});

test('erro passa a vez e fica na conversa; acerto anda e encerra, sem leitor', () => {
  let e = fazer(mesa(), abrir(1), dizer('zzz'));
  assert.equal(e.vez, 1);
  assert.throws(() => fazer(e, abrir(2)), /Agora é a vez de Luke/);
  e = fazer(e, abrir(2, { lar: 2, aparelho: L }));
  assert.throws(() => fazer(e, dizer('Zzz', { lar: 2, aparelho: L })), /já foi tentada/);
  e = fazer(e, dizer(resposta(e), { lar: 2, aparelho: L }));
  assert.equal(e.fase, 'resultado');
  assert.deepEqual(e.jogadores.map((j) => j.pos), [0, 18, 0]);
  assert.deepEqual(e.conversa.map((m) => [m.texto === 'ZZZ', m.certo, m.lar]), [[true, false, 1], [false, true, 2]]);
  assert.throws(() => fazer(e, { tipo: 'proximaRodada', aparelho: L }), /aparelho principal/);
  e = fazer(e, { tipo: 'proximaRodada' });
  assert.equal(e.vez, 1); // quem começa muda a cada rodada
  assert.equal(e.conversa.length, 2);
});

test('a resposta não vai para nenhum aparelho antes do fim da rodada', () => {
  let e = fazer(mesa(), abrir(1));
  for (const [papel, aparelho] of [['cartas', P], ['cartas', L], ['tabuleiro', P]]) {
    const v = visao(e, papel, cartas, aparelho);
    assert.equal(v.carta, null);
    assert.ok(!JSON.stringify(v).includes(resposta(e)));
    assert.ok(!('principal' in v));
  }
  assert.equal(visao(e, 'cartas', cartas, P).souPrincipal, true);
  assert.equal(visao(e, 'cartas', cartas, L).souPrincipal, false);
  for (const tipo of ['acertou', 'errou', 'usarFicha', 'desfazer', 'assumirCarta']) assert.throws(() => fazer(e, { tipo }));
});

test('ficha vale fora da vez, e o principal passa a vez de quem caiu', () => {
  let e = fazer(mesa(), abrir(1), dizer(''));
  assert.equal(e.vez, 1);
  e = fazer(e, dizer(''));
  assert.equal(e.vez, 2);
  assert.throws(() => fazer(e, dizer('ABC', { id: e.jogadores[1].id, lar: 2, aparelho: L })), /Agora é a vez/);
  e.jogadores[1].fichas = 1;
  const luke = { id: e.jogadores[1].id, lar: 2, aparelho: L };
  assert.throws(() => fazer(e, { tipo: 'pedirFicha', id: luke.id }), /Casa 2/);
  e = fazer(e, { tipo: 'pedirFicha', ...luke });
  assert.throws(() => fazer(e, abrir(2)), /está usando a ficha/);
  assert.throws(() => fazer(e, dizer('')), /está usando a ficha/);
  assert.throws(() => fazer(e, { tipo: 'guardarFicha' }), /Casa 2/);
  assert.throws(() => fazer(e, { tipo: 'fichaVenceu' }), /ainda não acabou/);
  const venceu = aplicar(e, { tipo: 'fichaVenceu', aparelho: P }, { ...ctx, agora: e.prazo });
  assert.deepEqual([venceu.fichaDe, venceu.jogadores[1].fichas, venceu.vez, venceu.conversa.at(-1).texto], [null, 0, 2, '']);
  e = fazer(e, dizer('ABC', luke));
  assert.deepEqual([e.vez, e.jogadores[1].fichas, e.conversa.at(-1).ficha], [2, 0, true]);
});

test('20 números sem acerto: ninguém anda; as casas mudam no começo da rodada; sala antiga continua', () => {
  let e = mesa();
  for (let n = 1; n <= 20; n++) e = fazer(e, abrir(n, { lar: e.jogadores[e.vez].lar }), dizer('', { lar: e.jogadores[e.vez].lar }));
  assert.equal(e.fase, 'resultado');
  assert.deepEqual(e.jogadores.map((j) => j.pos), [0, 0, 0]);
  assert.throws(() => fazer(e, { tipo: 'adicionarLar' }), /antes de a rodada/);
  e = fazer(e, { tipo: 'proximaRodada' }, { tipo: 'adicionarLar' }, { tipo: 'mudarDeLar', id: e.jogadores[0].id, lar: 3 }, { tipo: 'removerLar', lar: 3 });
  assert.equal(e.jogadores[0].lar, 1);
  const { lares, principal, conversa, proximaMensagem, ...antiga } = novaSala('ANTI');
  delete antiga.config.distancia;
  assert.equal(completar(antiga, ctx).lares.length, 2);
});
