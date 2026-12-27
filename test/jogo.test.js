import test from 'node:test';
import assert from 'node:assert/strict';
import { carregarCartas } from '../lib/cartas.js';
import { aplicar, casasEspeciais, completar, novaSala, visao } from '../lib/jogo.js';

const cartas = carregarCartas(new URL('../dados', import.meta.url).pathname);
const ctx = { cartas, sorteio: Math.random };
const fazer = (e, ...acoes) => acoes.reduce((s, a) => aplicar(s, typeof a === 'string' ? { tipo: a } : a, ctx), e);
const mesa = (nomes = ['Ana', 'Beto', 'Caio'], casas = 45) =>
  fazer(novaSala('ABCD'), ...nomes.map((nome) => ({ tipo: 'adicionarJogador', nome })), { tipo: 'configurar', casas }, 'iniciar', 'abrirCarta');
const pista = (numero) => ({ tipo: 'abrirPista', numero });

test('cartas: respostas únicas, pistas únicas e sem entregar a resposta', () => {
  const nor = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  assert.equal(new Set(cartas.map((c) => c.id)).size, cartas.length);
  for (const c of cartas) {
    assert.equal(new Set(c.pistas).size, 12, c.resposta);
    for (const p of nor(c.resposta).split(/[ -]/).filter((x) => x.length > 3)) {
      for (const t of c.pistas) assert.ok(!new RegExp(`\\b${p}`).test(nor(t)), `${c.resposta}: ${t}`);
    }
  }
});

test('acertar na primeira pista rende 12 casas e nada ao leitor', () => {
  const e = fazer(mesa(), pista(3), 'acertou');
  assert.equal(e.fase, 'resultado');
  assert.deepEqual(e.jogadores.map((j) => j.pos), [0, 12, 0]);
});

test('errar passa a vez pulando o leitor, e o leitor ganha pelas pistas abertas', () => {
  let e = fazer(mesa(), pista(1), 'errou');
  assert.equal(e.vez, 2);
  e = fazer(e, pista(2), 'errou');
  assert.equal(e.vez, 1);
  e = fazer(e, pista(4), 'acertou'); // 3 abertas: 10 casas (buraco: volta 2) e leitor 2
  assert.equal(e.jogadores[1].pos, 8);
  assert.equal(e.jogadores[0].pos, 2);
});

test('não abre pista repetida, nem duas na mesma vez sem farol, nem palpita sem pista', () => {
  const e = mesa();
  assert.throws(() => fazer(e, 'acertou'));
  assert.throws(() => fazer(e, pista(1), pista(2)));
  assert.throws(() => fazer(e, pista(1), 'errou', pista(1)));
  assert.throws(() => fazer(e, pista(13)));
});

test('farol abre a segunda pista na mesma vez e é gasto', () => {
  let e = fazer(mesa(), pista(1), 'usarFarol');
  assert.throws(() => fazer(e, 'errou'));
  e = fazer(e, pista(2));
  assert.equal(e.jogadores[1].farois, 1);
  assert.throws(() => fazer(e, 'usarFarol'));
  assert.equal(fazer(e, 'errou').vez, 2);
});

test('depois da 12ª pista vem a última chance, e sem acerto o leitor anda 6', () => {
  let e = mesa();
  for (let n = 1; n <= 12; n++) e = fazer(e, pista(n), 'errou');
  assert.equal(e.fase, 'ultima');
  assert.throws(() => fazer(e, { tipo: 'acertou', id: e.jogadores[0].id }));
  assert.equal(fazer(e, { tipo: 'acertou', id: 3 }).jogadores[2].pos, 1);
  assert.equal(fazer(e, 'ninguem').jogadores[0].pos, 9); // 6 é posto: mais 3
});

test('carona leva quem está mais atrás', () => {
  const e = mesa();
  e.jogadores[1].pos = 7;
  const f = fazer(e, pista(1), 'acertou');
  assert.equal(f.jogadores[1].pos, 19);
  assert.equal(f.jogadores[0].pos, 3);
});

test('desfazer volta o palpite e as casas', () => {
  const antes = fazer(mesa(), pista(1));
  const e = fazer(antes, 'acertou', 'desfazer');
  assert.equal(e.fase, 'pistas');
  assert.equal(e.jogadores[1].pos, 0);
  assert.equal(e.carta, antes.carta);
  assert.ok(e.rev > antes.rev);
});

test('o tabuleiro nunca recebe a resposta antes da hora', () => {
  let e = mesa();
  const resposta = e.carta.split(':')[1];
  assert.equal(visao(e, 'cartas', cartas).carta.resposta, resposta);
  assert.ok(!JSON.stringify(visao(e, 'tabuleiro', cartas)).includes(resposta));
  e = fazer(e, pista(1), 'acertou');
  assert.ok(!JSON.stringify(visao(fazer(mesa(), pista(1)), 'tabuleiro', cartas)).includes('"pistas":'));
  assert.equal(visao(e, 'tabuleiro', cartas).carta.resposta, resposta);
  e = fazer(e, 'proximaRodada');
  assert.equal(visao(e, 'cartas', cartas).carta, null); // celular trocando de mão
});

test('partidas aleatórias sempre terminam com um vencedor', () => {
  for (const [n, casas] of [[2, 30], [4, 45], [8, 60]]) {
    let e = mesa(Array.from({ length: n }, (_, i) => `J${i}`), casas);
    while (e.fase !== 'fim') {
      if (e.fase === 'resultado') e = fazer(e, 'proximaRodada', 'abrirCarta');
      else if (e.fase === 'ultima') e = fazer(e, 'ninguem');
      else e = fazer(e, pista([...Array(12).keys()].map((i) => i + 1).find((i) => !e.abertas.includes(i))), Math.random() < 0.15 ? 'acertou' : 'errou');
      assert.ok(e.rodada < 300);
      assert.ok(e.jogadores.every((j) => j.pos >= 0 && j.pos <= casas));
    }
    assert.equal(e.jogadores.find((j) => j.id === e.vencedor).pos, casas);
    const novo = fazer(e, 'novoJogo');
    assert.equal(novo.fase, 'cadastro');
    assert.ok(novo.jogadores.length === n && novo.jogadores.every((j) => j.pos === 0));
  }
});

test('casas especiais não ficam coladas na chegada', () => {
  for (const c of [30, 45, 60]) assert.ok(Object.keys(casasEspeciais(c)).every((n) => n < c - 1));
});

test('com vários celulares, só o que abriu a carta vê a resposta', () => {
  let e = fazer(novaSala('ABCD'), { tipo: 'adicionarJogador', nome: 'Ana' }, { tipo: 'adicionarJogador', nome: 'Beto' }, 'iniciar', { tipo: 'abrirCarta', aparelho: 'a1' });
  assert.ok(visao(e, 'cartas', cartas, 'a1').carta);
  assert.equal(visao(e, 'cartas', cartas, 'b2').carta, null);
  assert.ok(!JSON.stringify(visao(e, 'cartas', cartas, 'b2')).includes('a1'));
  e = fazer(e, { tipo: 'assumirCarta', aparelho: 'b2' });
  assert.ok(visao(e, 'cartas', cartas, 'b2').carta);
});

test('categorias escolhidas valem para o sorteio, mesmo quando o baralho recomeça', () => {
  let e = novaSala('ABCD');
  for (const categoria of ['pessoa', 'lugar', 'ano', 'digital']) e = fazer(e, { tipo: 'configurar', categoria });
  assert.throws(() => fazer(e, { tipo: 'configurar', categoria: 'coisa' }));
  e = fazer(e, { tipo: 'adicionarJogador', nome: 'Ana' }, { tipo: 'adicionarJogador', nome: 'Beto' }, 'iniciar');
  for (let i = 0; i < 40; i++) {
    assert.ok(e.carta.startsWith('coisa:'));
    const antes = e.carta;
    e = fazer(e, 'trocarCarta');
    assert.notEqual(e.carta, antes);
  }
});

test('relógio liga com a pista, desliga no palpite e volta inteiro ao desfazer', () => {
  const com = (agora) => (e, tipo, mais) => aplicar(e, { tipo, ...mais }, { ...ctx, agora });
  let e = com(1000)(com(0)(mesa(), 'configurar', { tempo: 30 }), 'abrirPista', { numero: 1 });
  assert.equal(e.prazo, 31000);
  e = com(5000)(e, 'errou');
  assert.equal(e.prazo, null);
  assert.equal(com(9000)(e, 'desfazer').prazo, 39000);
});

test('vitória entra no placar geral, continua no novo jogo e some se desfizer', () => {
  let e = mesa();
  e.jogadores[1].pos = 40;
  e = fazer(e, pista(1), 'acertou');
  assert.deepEqual(e.vitorias, { Beto: 1 });
  assert.deepEqual(fazer(e, 'novoJogo').vitorias, { Beto: 1 });
  assert.deepEqual(fazer(e, 'desfazer').vitorias, {});
});

test('mesa gravada pela versão anterior continua jogável', () => {
  const { vitorias, prazo, ...velha } = mesa();
  velha.config = { casas: 45, mostrarPistas: false };
  velha.carta = 'sabor:Café';
  assert.equal(visao(completar(velha), 'cartas', cartas).carta.resposta, 'Café');
  assert.equal(fazer(completar(velha), pista(1), 'acertou').jogadores[1].pos, 12);
});
