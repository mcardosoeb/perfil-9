// Modos Rio de Janeiro e Exército: baralho próprio, perguntas com três opções e nenhuma resposta fora do servidor antes da hora.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { novoAcervo } from '../lib/acervo.js';
import { carregarCartas } from '../lib/cartas.js';
import { aplicar, completar, novaSala, PERGUNTAS, visao } from '../lib/jogo.js';
import { MODOS } from '../public/js/modos.js';

const cartas = carregarCartas(new URL('../dados', import.meta.url).pathname);
const semente = (s) => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
function app(s = 1) {
  const ctx = { cartas, acervo: novoAcervo(), sorteio: semente(s), agora: 1e12 };
  return { ctx, fazer: (e, ...acoes) => acoes.reduce((x, a) => aplicar(x, typeof a === 'string' ? { tipo: a } : a, ctx), e) };
}
const comecada = (fazer, modo = 'rio') => fazer(novaSala('ABCD'), ...['vermelho', 'azul', 'branco'].map((cor) => ({ tipo: 'adicionarJogador', cor })), { tipo: 'configurar', modo }, 'iniciar', 'abrirCarta');
const daPergunta = (e) => e.ordem.findIndex((x) => x.tipo === 'pergunta') + 1;

test('começa desligado, e as cartas dos modos não saem no jogo comum', () => {
  assert.equal(novaSala('ABCD').config.modo, '');
  for (let s = 1; s < 60; s++) {
    const e = comecada(app(s).fazer, '');
    assert.ok(!/^(rio|exercito):/.test(e.carta));
    assert.ok(!e.ordem.some((x) => x.tipo === 'pergunta'));
  }
});

for (const modo of Object.keys(MODOS)) test(`${modo}: só carta do modo, com 16 pistas, 2 perguntas e 2 ordens; acabando elas, vêm as outras`, () => {
  const { fazer, ctx } = app(3);
  let e = comecada(fazer, modo);
  const saiu = new Set(), quantas = cartas.filter((c) => c.modo === modo).length;
  assert.ok(quantas >= 40);
  for (let i = 0; i < quantas; i++) {
    assert.ok(e.carta.startsWith(`${modo}:`), `${i}: ${e.carta}`);
    saiu.add(e.carta);
    assert.equal(e.ordem.filter((x) => typeof x === 'number').length, 16);
    assert.equal(e.ordem.filter((x) => x.tipo === 'pergunta').length, 2);
    e = fazer(e, 'pularCarta');
  }
  assert.equal(saiu.size, quantas);
  assert.ok(!/^(rio|exercito):/.test(e.carta));
  assert.equal(visao(novaSala('ABCD'), 'tabuleiro', cartas, null, ctx).config.modo, '');
});

for (const modo of Object.keys(MODOS)) test(`${modo}: a resposta não sai antes de alguém marcar; certo avança 2 e errado volta 1`, () => {
  const { fazer } = app(5);
  const base = comecada(fazer, modo), n = daPergunta(base);
  base.jogadores[base.vez].pos = 5;
  const e = fazer(base, { tipo: 'abrirPista', numero: n });
  for (const papel of ['tabuleiro', 'cartas']) {
    const v = visao(e, papel, cartas), { surpresa } = v;
    assert.deepEqual(Object.keys(surpresa).sort(), ['numero', 'opcoes', 'texto', 'tipo']);
    assert.ok(!('perguntadas' in v) && !('ordem' in v));
    assert.equal(v.podePalpitar, false);
  }
  assert.throws(() => fazer(e, 'seguir'), /Responda/);
  for (const opcao of [3, -1, '0', undefined]) assert.throws(() => fazer(e, { tipo: 'responderPergunta', opcao }));
  const certa = e.surpresa.ops.indexOf(0), ok = fazer(e, { tipo: 'responderPergunta', opcao: certa }), nao = fazer(e, { tipo: 'responderPergunta', opcao: (certa + 1) % 3 });
  assert.equal(ok.jogadores[ok.vez].pos, 7);
  assert.equal(nao.jogadores[nao.vez].pos, 4);
  assert.equal(visao(ok, 'tabuleiro', cartas).surpresa.certa, certa);
  assert.equal(visao(ok, 'tabuleiro', cartas).surpresa.opcoes[certa], PERGUNTAS[modo].lista[e.surpresa.qual - PERGUNTAS[modo].de][1]);
  assert.throws(() => fazer(ok, { tipo: 'responderPergunta', opcao: certa }), /já foi respondida/);
  assert.notEqual(fazer(ok, 'seguir').vez, ok.vez);
  assert.equal(fazer(ok, 'desfazer').jogadores[e.vez].pos, 5);
});

for (const modo of Object.keys(MODOS)) test(`${modo}: as perguntas só se repetem depois de saírem todas`, () => {
  const { fazer } = app(9);
  let e = comecada(fazer, modo);
  const vistas = e.ordem.filter((x) => x.tipo === 'pergunta').map((x) => x.qual);
  while (vistas.length + 2 <= PERGUNTAS[modo].lista.length) { e = fazer(e, 'pularCarta'); vistas.push(...e.ordem.filter((x) => x.tipo === 'pergunta').map((x) => x.qual)); }
  assert.equal(new Set(vistas).size, vistas.length);
});

test('dá para ligar e trocar de modo no meio da partida', () => {
  const { fazer } = app(2);
  let e = comecada(fazer, '');
  e = fazer(e, { tipo: 'configurar', modo: 'rio' }, { tipo: 'abrirPista', numero: e.ordem.findIndex((x) => typeof x === 'number') + 1 }, 'acertou', 'proximaRodada');
  assert.ok(e.carta.startsWith('rio:'));
  const vistas = e.perguntadas.length;
  e = fazer(e, { tipo: 'configurar', modo: 'exercito' }, 'abrirCarta', 'pularCarta');
  assert.ok(e.carta.startsWith('exercito:'));
  assert.equal(e.perguntadas.length, vistas + 2);
  for (const modo of ['paraná', 'toString', null, true]) assert.throws(() => fazer(e, { tipo: 'configurar', modo }), /inválido/);
});

test('sala gravada com o modo Rio de antes continua no Rio', () => {
  const { fazer, ctx } = app(4);
  const velha = comecada(fazer, 'rio');
  delete velha.config.modo;
  velha.config.rio = true;
  const e = completar(structuredClone(velha), ctx);
  assert.equal(e.config.modo, 'rio');
  assert.ok(!('rio' in e.config));
  assert.equal(e.carta, velha.carta);
  assert.equal(completar({ ...structuredClone(velha), config: { ...velha.config, rio: false } }, ctx).config.modo, '');
});

test('perguntas bem formadas, e todo lugar do cenário com som gravado e reação', () => {
  assert.deepEqual(Object.keys(MODOS), Object.keys(PERGUNTAS));
  const existe = (som, nome) => assert.ok(fs.existsSync(new URL(`../public/sons/${som}.mp3`, import.meta.url)), `${nome}: ${som}`);
  for (const [id, modo] of Object.entries(MODOS)) {
    const { lista } = PERGUNTAS[id], { marcos, reacoes } = modo.cenario;
    assert.equal(new Set(lista.map((p) => p[0])).size, lista.length);
    for (const p of lista) { assert.equal(p.length, 5, p[0]); assert.equal(new Set(p.slice(1, 4)).size, 3, p[0]); }
    for (const { nome } of marcos) { assert.ok(nome in reacoes, nome); existe(modo.sons[nome][0], nome); }
    for (const [som] of Object.values(modo.barulhos).flat()) existe(som, id);
    existe(`musica/${modo.musica}`, id);
    const medidas = { L: 1000, H: 560, via: { my: 300, B: 200 }, extremo: false };
    for (const [html, dura, barulho] of [...modo.passam.map((f) => f(medidas)), modo.emCima(500, 300, medidas)]) { assert.ok(!/NaN|undefined/.test(html) && dura > 0); assert.ok(modo.barulhos[barulho], barulho); }
    for (const tipo of ['anda', 'volta', 'perde', 'ficha', 'manda', 'recua']) for (let n = 1; n <= 20; n++) assert.ok(modo.ordem({ tipo, numero: n }, 3));
  }
});
