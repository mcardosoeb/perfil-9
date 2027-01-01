// Modo Rio de Janeiro: baralho próprio, perguntas com três opções e nenhuma resposta fora do servidor antes da hora.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { novoAcervo } from '../lib/acervo.js';
import { carregarCartas } from '../lib/cartas.js';
import { aplicar, novaSala, visao } from '../lib/jogo.js';
import { PERGUNTAS_RIO } from '../lib/perguntas-rio.js';
import { MARCOS_RIO, ordemDoRio, REACOES_RIO, SOM_RIO } from '../public/js/rio.js';

const cartas = carregarCartas(new URL('../dados', import.meta.url).pathname);
const semente = (s) => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
function app(s = 1) {
  const ctx = { cartas, acervo: novoAcervo(), sorteio: semente(s), agora: 1e12 };
  return { ctx, fazer: (e, ...acoes) => acoes.reduce((x, a) => aplicar(x, typeof a === 'string' ? { tipo: a } : a, ctx), e) };
}
const comecada = (fazer, rio = true) => fazer(novaSala('ABCD'), ...['vermelho', 'azul', 'branco'].map((cor) => ({ tipo: 'adicionarJogador', cor })), { tipo: 'configurar', rio }, 'iniciar', 'abrirCarta');
const daPergunta = (e) => e.ordem.findIndex((x) => x.tipo === 'pergunta') + 1;

test('começa desligado, e as cartas do Rio não saem no jogo comum', () => {
  assert.equal(novaSala('ABCD').config.rio, false);
  for (let s = 1; s < 60; s++) {
    const e = comecada(app(s).fazer, false);
    assert.ok(!e.carta.startsWith('rio:'));
    assert.ok(!e.ordem.some((x) => x.tipo === 'pergunta'));
  }
});

test('ligado: só carta carioca, com 16 pistas, 2 perguntas e 2 ordens; acabando elas, vêm as outras', () => {
  const { fazer, ctx } = app(3);
  let e = comecada(fazer);
  const saiu = new Set(), quantas = cartas.filter((c) => c.rio).length;
  for (let i = 0; i < quantas; i++) {
    assert.ok(e.carta.startsWith('rio:'), `${i}: ${e.carta}`);
    saiu.add(e.carta);
    assert.equal(e.ordem.filter((x) => typeof x === 'number').length, 16);
    assert.equal(e.ordem.filter((x) => x.tipo === 'pergunta').length, 2);
    e = fazer(e, 'pularCarta');
  }
  assert.equal(saiu.size, quantas);
  assert.ok(!e.carta.startsWith('rio:'));
  assert.equal(visao(novaSala('ABCD'), 'tabuleiro', cartas, null, ctx).config.rio, false);
});

test('pergunta: a resposta não sai antes de alguém marcar; certo avança 2 e errado volta 1', () => {
  const { fazer } = app(5);
  const base = comecada(fazer), n = daPergunta(base);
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
  assert.equal(visao(ok, 'tabuleiro', cartas).surpresa.opcoes[certa], PERGUNTAS_RIO[e.surpresa.qual][1]);
  assert.throws(() => fazer(ok, { tipo: 'responderPergunta', opcao: certa }), /já foi respondida/);
  assert.notEqual(fazer(ok, 'seguir').vez, ok.vez);
  assert.equal(fazer(ok, 'desfazer').jogadores[e.vez].pos, 5);
});

test('as perguntas só se repetem depois de saírem todas', () => {
  const { fazer } = app(9);
  let e = comecada(fazer);
  const vistas = e.ordem.filter((x) => x.tipo === 'pergunta').map((x) => x.qual);
  while (vistas.length + 2 <= PERGUNTAS_RIO.length) { e = fazer(e, 'pularCarta'); vistas.push(...e.ordem.filter((x) => x.tipo === 'pergunta').map((x) => x.qual)); }
  assert.equal(new Set(vistas).size, vistas.length);
});

test('sala gravada antes do modo continua, e dá para ligar no meio da partida', () => {
  const { fazer } = app(2);
  let e = comecada(fazer, false);
  e = fazer(e, { tipo: 'configurar', rio: true }, { tipo: 'abrirPista', numero: e.ordem.findIndex((x) => typeof x === 'number') + 1 }, 'acertou', 'proximaRodada');
  assert.ok(e.carta.startsWith('rio:'));
});

test('perguntas bem formadas, e todo lugar do cenário com som gravado e reação', () => {
  assert.equal(new Set(PERGUNTAS_RIO.map((p) => p[0])).size, PERGUNTAS_RIO.length);
  for (const p of PERGUNTAS_RIO) { assert.equal(p.length, 5, p[0]); assert.equal(new Set(p.slice(1, 4)).size, 3, p[0]); }
  for (const { nome } of MARCOS_RIO) {
    assert.ok(nome in REACOES_RIO, nome);
    assert.ok(fs.existsSync(new URL(`../public/sons/${SOM_RIO[nome][0]}.mp3`, import.meta.url)), nome);
  }
  for (const tipo of ['anda', 'volta', 'perde', 'ficha', 'manda', 'recua']) for (let n = 1; n <= 20; n++) assert.ok(ordemDoRio({ tipo, numero: n }, 3));
});
