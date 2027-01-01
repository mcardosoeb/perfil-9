import test from 'node:test';
import assert from 'node:assert/strict';
import { ANIMAIS } from '../public/js/animais.js';
import { carregarCartas, CATEGORIAS, NIVEIS } from '../lib/cartas.js';
import { DESCANSO, importarMesas, novoAcervo } from '../lib/acervo.js';
import { aplicar, completar, novaSala, PERSONAGENS, visao } from '../lib/jogo.js';

const cartas = carregarCartas(new URL('../dados', import.meta.url).pathname);
const ctx = { cartas, sorteio: Math.random };
const fazer = (e, ...acoes) => acoes.reduce((s, a) => aplicar(s, typeof a === 'string' ? { tipo: a } : a, ctx), e);
const mesaSorteada = (cores = ['vermelho', 'azul', 'branco'], casas = 60) =>
  fazer(novaSala('ABCD'), ...cores.map((cor) => ({ tipo: 'adicionarJogador', cor })), { tipo: 'configurar', casas }, 'iniciar', 'abrirCarta');
// Sem surpresas, para os testes que contam casas.
const mesa = (...a) => ({ ...mesaSorteada(...a), ordem: [...Array(20).keys()].map((i) => i % 16) });
const pista = (numero) => ({ tipo: 'abrirPista', numero });

test('cartas: respostas únicas, pistas únicas e sem entregar a resposta', () => {
  const nor = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  assert.equal(new Set(cartas.map((c) => c.id)).size, cartas.length);
  for (const c of cartas) {
    assert.equal(new Set(c.pistas).size, 16, c.resposta);
    for (const p of nor(c.resposta).split(/[ -]/).filter((x) => x.length > 3)) {
      for (const t of c.pistas) assert.ok(!new RegExp(`\\b${p}`).test(nor(t)), `${c.resposta}: ${t}`);
    }
  }
});

test('cada carta mistura 16 pistas e 4 surpresas em 20 números', () => {
  const { ordem } = mesaSorteada();
  assert.equal(ordem.length, 20);
  assert.equal(new Set(ordem.filter((x) => typeof x === 'number')).size, 16);
});

test('medalhas do fim: mais rápido, mais azarado e rei das surpresas, com empate dividido', () => {
  let e = mesa(['vermelho', 'azul', 'branco'], 40);
  e = { ...e, ordem: [{ tipo: 'volta', casas: 1 }, { tipo: 'recua', casas: 2 }, ...e.ordem.slice(2)] };
  e.jogadores[1].pos = 39;
  const [, azul, branco] = e.jogadores;
  e = fazer(e, pista(1), 'seguir', pista(2), { tipo: 'seguir', id: azul.id }, pista(3));
  assert.equal(visao(e, 'tabuleiro', cartas).medalhas, undefined);
  e.jogadores[1].pos = 39;
  const { medalhas } = visao(fazer(e, 'acertou'), 'tabuleiro', cartas);
  assert.deepEqual(medalhas.map((m) => [m.nome, m.ids]), [['Mais rápido', [azul.id]], ['Mais azarado', [azul.id]], ['Rei das surpresas', [azul.id, branco.id]]]);
  assert.match(medalhas[0].porque, /3 números abertos/);
});

test('acertar na primeira pista rende 19 casas, e o leitor anda 1', () => {
  const e = fazer(mesa(), pista(3), 'acertou');
  assert.equal(e.fase, 'resultado');
  assert.deepEqual(e.jogadores.map((j) => j.pos), [1, 19, 0]);
});

test('errar passa a vez pulando o leitor; com 7 abertas, 13 para quem acertou e 7 para o leitor', () => {
  let e = fazer(mesa(), pista(1), 'errou');
  assert.equal(e.vez, 2);
  for (const n of [2, 3, 4, 5, 6]) e = fazer(e, pista(n), 'errou');
  e = fazer(e, pista(7), 'acertou');
  assert.deepEqual(e.jogadores.map((j) => j.pos), [7, 13, 0]);
});

test('não abre número repetido, nem dois na mesma vez, nem palpita sem pista', () => {
  const e = mesa();
  assert.throws(() => fazer(e, 'acertou'));
  assert.throws(() => fazer(e, pista(1), pista(2)));
  assert.throws(() => fazer(e, pista(1), 'errou', pista(1)));
  assert.throws(() => fazer(e, pista(21)));
});

test('com os 20 números abertos e sem acerto, o leitor anda 20', () => {
  let e = mesa();
  for (let n = 1; n <= 20; n++) e = fazer(e, pista(n), 'errou');
  assert.equal(e.fase, 'resultado');
  assert.deepEqual(e.jogadores.map((j) => j.pos), [20, 0, 0]);
});

test('surpresa não dá palpite, mexe nas casas sem passar do limite e passa a vez', () => {
  const com = (surpresa, pos = 0) => { const e = mesa(); e.ordem[0] = surpresa; e.jogadores[1].pos = pos; return fazer(e, pista(1)); };
  const anda = com({ tipo: 'anda', casas: 3 }, 58);
  assert.equal(anda.jogadores[1].pos, 59);
  assert.throws(() => fazer(anda, 'acertou'));
  assert.equal(fazer(anda, 'seguir').vez, 2);
  assert.equal(com({ tipo: 'volta', casas: 3 }, 1).jogadores[1].pos, 0);
  const manda = com({ tipo: 'manda', casas: 2 });
  assert.throws(() => fazer(manda, 'seguir'));
  assert.throws(() => fazer(manda, { tipo: 'seguir', id: 2 }));
  assert.equal(fazer(manda, { tipo: 'seguir', id: 3 }).jogadores[2].pos, 2);
});

test('ficha de palpite vale fora da vez e é gasta', () => {
  let e = mesa();
  e.ordem[0] = { tipo: 'ficha' };
  e = fazer(e, pista(1), 'seguir', pista(2));
  assert.equal(e.vez, 2);
  assert.throws(() => fazer(e, { tipo: 'usarFicha', id: 3, certo: true }));
  assert.throws(() => fazer(e, { tipo: 'usarFicha', id: 1, certo: true }));
  const errou = fazer(e, { tipo: 'usarFicha', id: 2, certo: false });
  assert.deepEqual([errou.fase, errou.vez, errou.jogadores[1].fichas], ['pistas', 2, 0]);
  assert.deepEqual(fazer(e, { tipo: 'usarFicha', id: 2, certo: true }).jogadores.map((j) => j.pos), [2, 18, 0]);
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
  let e = mesa(['vermelho', 'azul', 'cinza']); // sem a Lua, que também é carta; e Sal está dentro de Sala: por isso as aspas
  const resposta = e.carta.split(':')[1];
  assert.equal(visao(e, 'cartas', cartas).carta.resposta, resposta);
  for (const c of cartas) assert.ok(!JSON.stringify(visao({ ...e, carta: c.id }, 'tabuleiro', cartas)).includes(`"${c.resposta}"`), c.id);
  e = fazer(e, pista(1), 'acertou');
  assert.ok(!JSON.stringify(visao(fazer(mesa(), pista(1)), 'tabuleiro', cartas)).includes('"pistas":'));
  assert.equal(visao(e, 'tabuleiro', cartas).carta.resposta, resposta);
  e = fazer(e, 'proximaRodada');
  assert.equal(visao(e, 'cartas', cartas).carta, null); // celular trocando de mão
});

test('partidas aleatórias sempre terminam com um vencedor', () => {
  for (const [n, casas] of [[2, 40], [4, 60], [9, 80], [2, 150], [10, 150]]) {
    let e = mesaSorteada(Object.keys(PERSONAGENS).slice(0, n), casas);
    assert.equal(e.config.casas, casas);
    while (e.fase !== 'fim') {
      if (e.fase === 'resultado') e = fazer(e, 'proximaRodada', 'abrirCarta');
      else if (e.surpresa) e = fazer(e, { tipo: 'seguir', id: e.jogadores[e.leitor].id });
      else e = fazer(e, pista([...Array(20).keys()].map((i) => i + 1).find((i) => !e.abertas.includes(i))));
      if (e.fase === 'pistas' && !e.surpresa && e.naVez.length) e = fazer(e, Math.random() < 0.15 ? 'acertou' : 'errou');
      assert.ok(e.rodada < 300);
      assert.ok(e.jogadores.every((j) => j.pos >= 0 && j.pos <= casas));
    }
    assert.equal(e.jogadores.find((j) => j.id === e.vencedor).pos, casas);
    const novo = fazer(e, 'novoJogo');
    assert.equal(novo.fase, 'cadastro');
    assert.ok(novo.jogadores.length === n && novo.jogadores.every((j) => j.pos === 0));
  }
});

test('com vários celulares, só o que abriu a carta vê a resposta', () => {
  let e = fazer(novaSala('ABCD'), { tipo: 'adicionarJogador', cor: 'vermelho' }, { tipo: 'adicionarJogador', cor: 'azul' }, 'iniciar', { tipo: 'abrirCarta', aparelho: 'a1' });
  assert.ok(visao(e, 'cartas', cartas, 'a1').carta);
  assert.equal(visao(e, 'cartas', cartas, 'b2').carta, null);
  assert.ok(!JSON.stringify(visao(e, 'cartas', cartas, 'b2')).includes('a1'));
  e = fazer(e, { tipo: 'assumirCarta', aparelho: 'b2' });
  assert.ok(visao(e, 'cartas', cartas, 'b2').carta);
});

test('categorias escolhidas valem para o sorteio, mesmo quando o baralho recomeça', () => {
  let e = novaSala('ABCD');
  for (const categoria of CATEGORIAS.filter((c) => c !== 'animal')) e = fazer(e, { tipo: 'configurar', categoria });
  assert.throws(() => fazer(e, { tipo: 'configurar', categoria: 'animal' }));
  e = fazer(e, { tipo: 'adicionarJogador', cor: 'vermelho' }, { tipo: 'adicionarJogador', cor: 'azul' }, 'iniciar');
  for (let i = 0; i < 40; i++) {
    assert.ok(e.carta.startsWith('animal:'));
    const antes = e.carta;
    e = fazer(e, 'pularCarta');
    assert.notEqual(e.carta, antes);
  }
});

test('nível escolhido vale para o sorteio, e todo nível tem cartas em todas as categorias', () => {
  for (const nivel of NIVEIS) {
    for (const c of CATEGORIAS) assert.ok(cartas.filter((x) => x.nivel === nivel && x.categoria === c).length >= 1, `${nivel} ${c}`);
    let e = fazer(novaSala('ABCD'), { tipo: 'configurar', nivel }, { tipo: 'adicionarJogador', cor: 'vermelho' }, { tipo: 'adicionarJogador', cor: 'azul' }, 'iniciar');
    for (let i = 0; i < 30; i++) {
      assert.equal(cartas.find((x) => x.id === e.carta).nivel, nivel);
      e = fazer(e, 'pularCarta');
    }
    assert.throws(() => fazer(e, { tipo: 'configurar', nivel: 'todos' }));
  }
  assert.throws(() => fazer(novaSala('ABCD'), { tipo: 'configurar', nivel: 'impossível' }));
});

test('a pista da vez aparece no tabuleiro, só ela e só até o palpite', () => {
  const e = fazer(mesa(), pista(1), 'errou', pista(2)), carta = cartas.find((c) => c.id === e.carta);
  const v = visao(e, 'tabuleiro', cartas);
  assert.deepEqual(v.pistaAtual, { n: 2, texto: carta.pistas[1] });
  assert.equal(v.carta, null);
  assert.ok(!JSON.stringify(v).includes(JSON.stringify(carta.pistas[0])));
  assert.equal(visao(fazer(e, 'errou'), 'tabuleiro', cartas).pistaAtual, null);
  const surpresa = { ...mesa(), ordem: Array(20).fill({ tipo: 'perde' }) };
  assert.equal(visao(fazer(surpresa, pista(1)), 'tabuleiro', cartas).pistaAtual, null);
});

test('pular carta traz outra fechada, sem mexer em casas, leitor ou vez, e dá para desfazer', () => {
  let e = mesa();
  e.ordem = e.ordem.map((_, i) => (i < 16 ? i : { tipo: 'perde' }));
  e = fazer(e, { tipo: 'abrirPista', numero: 1 }, 'errou', { tipo: 'abrirPista', numero: 2 });
  const nova = fazer(e, 'pularCarta');
  assert.notEqual(nova.carta, e.carta);
  assert.deepEqual([nova.abertas, nova.naVez, nova.fase], [[], [], 'pistas']);
  assert.deepEqual([nova.jogadores, nova.leitor, nova.vez, nova.rodada, nova.aparelho], [e.jogadores, e.leitor, e.vez, e.rodada, e.aparelho]);
  assert.ok(!JSON.stringify(visao(nova, 'tabuleiro', cartas)).includes('"resposta"'));
  const volta = fazer(nova, 'desfazer');
  assert.deepEqual([volta.carta, volta.abertas], [e.carta, e.abertas]);
  const comSurpresa = fazer(fazer(e, 'errou'), { tipo: 'abrirPista', numero: 17 });
  assert.throws(() => fazer(comSurpresa, 'pularCarta'));
});

test('só entram os personagens da família, um de cada, com o nome igual ao do desenho', () => {
  assert.deepEqual(PERSONAGENS, Object.fromEntries(Object.entries(ANIMAIS).map(([cor, a]) => [cor, a.nome])));
  const e = fazer(novaSala('ABCD'), ...Object.keys(PERSONAGENS).map((cor) => ({ tipo: 'adicionarJogador', cor, nome: 'Outro' })));
  assert.deepEqual(e.jogadores.map((j) => j.nome), Object.values(PERSONAGENS));
  for (const cor of ['vermelho', 'rosa', 'constructor', undefined]) assert.throws(() => fazer(e, { tipo: 'adicionarJogador', cor }));
});

test('partida com nomes digitados continua, com os personagens e as vitórias', () => {
  const e = mesa();
  e.jogadores[0].nome = 'Ana';
  e.jogadores[0].pos = 9;
  e.vitorias = { Ana: 2, Luke: 1 };
  const nova = completar(e, ctx);
  assert.deepEqual(nova.jogadores.map((j) => j.nome), ['Arara', 'Luke', 'Lua']);
  assert.deepEqual(nova.vitorias, { Arara: 2, Luke: 1 });
  assert.deepEqual([nova.fase, nova.jogadores[0].pos], ['pistas', 9]);
});

test('mesa sem nível gravado continua, e carta que saiu do baralho é trocada', () => {
  const e = mesa();
  delete e.config.nivel;
  assert.equal(completar(e, ctx).config.nivel, 'todos');
  assert.equal(e.fase, 'pistas');
  for (const fase of ['passar', 'pistas', 'resultado', 'fim']) {
    const velha = { ...structuredClone(e), fase, carta: 'lugar:Atlântida' };
    const nova = completar(velha, ctx);
    assert.ok(nova.carta === null || cartas.some((c) => c.id === nova.carta));
    assert.deepEqual(nova.jogadores.map((j) => j.nome), ['Arara', 'Luke', 'Lua']);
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

test('ficha tem relógio mesmo com o do palpite desligado, e a rodada espera', () => {
  const em = (agora) => (e, tipo, mais) => aplicar(e, { tipo, ...mais }, { ...ctx, agora });
  let e = fazer(mesa(), pista(1), 'errou', pista(2)); // vez de Lua; Luke tem a ficha
  assert.equal(e.prazo, null);
  assert.throws(() => fazer(e, { tipo: 'pedirFicha', id: 2 }), /não tem ficha/);
  e.jogadores[1].fichas = e.jogadores[2].fichas = 1;
  assert.throws(() => fazer(e, { tipo: 'pedirFicha', id: 3 }), /não precisa/);
  const pediu = em(1000)(e, 'pedirFicha', { id: 2 }), v = visao(pediu, 'tabuleiro', cartas);
  assert.deepEqual([pediu.prazo, v.fichaDe, v.segundos, v.podeDesfazer, v.carta], [31000, 2, 30, false, null]);
  for (const a of ['errou', 'acertou', 'pularCarta', 'desfazer', pista(3), { tipo: 'pedirFicha', id: 3 }, { tipo: 'usarFicha', id: 3, certo: true }]) assert.throws(() => fazer(pediu, a), /Luke está usando/);
  const desistiu = fazer(pediu, 'guardarFicha');
  assert.deepEqual([desistiu.fichaDe, desistiu.prazo, desistiu.jogadores[1].fichas, desistiu.vez], [null, null, 1, 2]);
  const errou = fazer(pediu, { tipo: 'usarFicha', id: 2, certo: false });
  assert.deepEqual([errou.fichaDe, errou.prazo, errou.jogadores[1].fichas, errou.vez, errou.naVez], [null, null, 0, 2, [2]]);
  assert.equal(em(5000)(errou, 'desfazer').prazo, 35000); // marcou errado: volta ao palpite, com o tempo inteiro
  const certo = fazer(pediu, { tipo: 'usarFicha', id: 2, certo: true });
  assert.deepEqual([certo.fase, certo.fichaDe, certo.resultado.acertou], ['resultado', null, 2]);
  const com60 = em(0)(fazer(e, { tipo: 'configurar', tempo: 60 }), 'pedirFicha', { id: 2 });
  assert.equal(com60.prazo, 60000);
  assert.equal(em(7000)(com60, 'usarFicha', { id: 2, certo: false }).prazo, 67000); // o relógio de quem estava na vez recomeça
});

test('vitória entra no placar geral, continua no novo jogo e some se desfizer', () => {
  let e = mesa();
  e.jogadores[1].pos = 50;
  e = fazer(e, pista(1), 'acertou');
  assert.deepEqual(e.vitorias, { Luke: 1 });
  assert.deepEqual(fazer(e, 'novoJogo').vitorias, { Luke: 1 });
  assert.deepEqual(fazer(e, 'desfazer').vitorias, {});
});

test('mesa gravada por versão com outras regras recomeça com os mesmos jogadores', () => {
  const { regras, ...velha } = mesa();
  velha.vitorias = { Arara: 2 };
  const nova = completar(velha);
  assert.equal(nova.fase, 'cadastro');
  assert.deepEqual(nova.jogadores.map((j) => j.nome), ['Arara', 'Luke', 'Lua']);
  assert.deepEqual(nova.vitorias, { Arara: 2 });
  assert.equal(completar(nova), nova);
});

const pistasDe = (n) => Array.from({ length: 16 }, (_, i) => `Pista ${n} número ${i}`);
const guardar = (jogador, resposta, n = 1) => ({ tipo: 'guardarPalavra', jogador, resposta, categoria: 'objeto', pistas: pistasDe(n) });
const comJogadores = (...cores) => fazer(novaSala('ABCD'), ...cores.map((cor) => ({ tipo: 'adicionarJogador', cor })));
// Uma sala com o seu acervo e um relógio que os testes adiantam.
function aplicativo(baralho = cartas) {
  const app = { cartas: baralho, sorteio: Math.random, acervo: novoAcervo(), agora: 1_000 * DESCANSO };
  const contexto = () => ({ ...app });
  return Object.assign(app, {
    fazer: (e, ...acoes) => acoes.reduce((s, a) => aplicar(s, typeof a === 'string' ? { tipo: a } : a, contexto()), e),
    ver: (e, papel = 'tabuleiro', aparelho = null) => visao(e, papel, baralho, aparelho, contexto()),
  });
}
const semSurpresas = (e) => ({ ...e, ordem: [...Array(20).keys()].map((k) => k % 16) });

test('a palavra cadastrada só sai quando o dono dela é o leitor, e ninguém mais a recebe', () => {
  const app = aplicativo();
  let e = comJogadores('roxo', 'azul', 'branco');
  const [sapo, luke] = e.jogadores.map((j) => j.id);
  e = app.fazer(e, guardar(sapo, 'Zabumba', 1), guardar(sapo, 'Quindim', 2), guardar(luke, 'Berimbau', 3));
  const dono = { Zabumba: 0, Quindim: 0, Berimbau: 1 }, vistas = [];
  for (const papel of ['tabuleiro', 'cartas']) assert.doesNotMatch(JSON.stringify(app.ver(e, papel, 'x')), /Zabumba|Quindim|Berimbau|Pista \d/);
  assert.deepEqual(app.ver(e).palavras, { [sapo]: 2, [luke]: 1, 3: 0 });
  e = app.fazer(e, 'iniciar');
  for (let i = 0; i < 9; i++) {
    e = semSurpresas(e);
    e.jogadores.forEach((j) => { j.pos = 0; });
    const antes = JSON.stringify(app.ver(e));
    e = app.fazer(e, 'abrirCarta', pista(1), 'acertou');
    const { resposta } = app.ver(e).carta;
    if (resposta in dono) { assert.equal(e.leitor, dono[resposta]); assert.ok(!antes.includes(resposta)); vistas.push(resposta); }
    e = app.fazer(e, 'proximaRodada');
  }
  assert.deepEqual(vistas.sort(), ['Berimbau', 'Quindim', 'Zabumba']);
});

test('as palavras ficam guardadas para outra partida e voltam depois de 2 meses', () => {
  const app = aplicativo();
  let e = app.fazer(comJogadores('roxo', 'azul'), guardar(1, 'Zabumba'), guardar(1, 'Quindim', 2), 'iniciar', 'abrirCarta');
  const saiu = app.ver(e, 'cartas').carta.resposta;
  const outra = comJogadores('azul', 'roxo'); // outra mesa, com o Sapo em outra ordem
  assert.deepEqual(app.ver(outra).palavras, { 1: 0, 2: 1 });
  app.agora += DESCANSO - 1;
  assert.equal(app.ver(outra).palavras[2], 1);
  app.agora += 1;
  assert.equal(app.ver(outra).palavras[2], 2);
  e = app.fazer(outra, 'iniciar');
  assert.ok(e.palavras.every((p) => p.dono === 2));
  assert.ok(e.palavras.some((p) => p.resposta === saiu));
  // Tirar o personagem da mesa não apaga nada; tirar a palavra apaga, e só o dono pode.
  app.fazer(outra, { tipo: 'removerJogador', id: 2 }, { tipo: 'removerPalavra', jogador: 1, palavra: 'palavra:zabumba' });
  assert.equal(app.acervo.palavras.length, 2);
  app.fazer(outra, { tipo: 'removerPalavra', jogador: 2, palavra: 'palavra:zabumba' });
  assert.equal(app.acervo.palavras.length, 1);
});

test('no máximo 5 palavras de cada um por partida, sem repetir, e o baralho não repete a resposta', () => {
  const app = aplicativo();
  let e = comJogadores('roxo', 'azul');
  const [sapo, luke] = e.jogadores.map((j) => j.id);
  for (let i = 0; i < 7; i++) e = app.fazer(e, guardar(sapo, `Palavra${i}`, i));
  assert.throws(() => app.fazer(e, guardar(sapo, 'palavra0', 9)), /já guardou/);
  assert.throws(() => app.fazer(e, guardar(luke, 'palavra0', 9)), /Escolha outra/);
  assert.throws(() => app.fazer(e, { ...guardar(luke, 'Curta'), pistas: ['uma'] }), /completas/);
  assert.equal(app.fazer(e, 'iniciar').palavras.length, 5);

  const alvo = cartas[0], so = aplicativo(cartas.filter((c) => c.categoria === alvo.categoria).slice(0, 3));
  e = so.fazer(comJogadores('roxo', 'azul'), guardar(1, alvo.resposta.toUpperCase()));
  for (let i = 0; i < 20; i++) {
    let r = so.fazer({ ...e, config: { ...e.config, categorias: [alvo.categoria] } }, 'iniciar');
    assert.match(r.carta, /^palavra:/); // o Sapo lê primeiro
    r = so.fazer({ ...r, leitor: 1 }, 'pularCarta');
    assert.notEqual(r.carta, alvo.id);
  }
});

test('carta aberta descansa 2 meses na sala; a que ninguém abriu, não', () => {
  const app = aplicativo(cartas.filter((c) => c.categoria === 'lugar').slice(0, 12));
  const vistas = new Set();
  for (let i = 0; i < 12; i++) { // 12 mesas novas, 12 cartas diferentes
    const e = app.fazer(comJogadores('roxo', 'azul'), 'iniciar');
    app.fazer(comJogadores('verde', 'azul'), 'iniciar'); // sorteada e não aberta: não conta
    app.fazer(e, 'abrirCarta');
    assert.ok(!vistas.has(e.carta));
    vistas.add(e.carta);
    app.agora += 60_000;
    assert.deepEqual(app.ver(comJogadores('roxo')).baralho, { prontas: 11 - i, total: 12, ineditas: false, vistas: i + 1 });
  }
  // Tudo descansando: o jogo não para, e volta a mais antiga.
  assert.equal(app.fazer(comJogadores('roxo', 'azul'), 'iniciar').carta, [...vistas][0]);
  app.agora += DESCANSO;
  assert.equal(app.ver(comJogadores('roxo')).baralho.prontas, 12);
});

test('pular uma carta aberta e desfazer não zeram o descanso', () => {
  const app = aplicativo();
  const e = app.fazer(comJogadores('roxo', 'azul'), 'iniciar', 'abrirCarta', 'pularCarta', 'desfazer');
  assert.equal(Object.keys(app.acervo.vistas).length, 2);
  assert.equal(app.fazer(e, 'novoJogo').palavras.length, 0);
});

test('desfazer não perde as palavras da partida', () => {
  const app = aplicativo();
  const e = semSurpresas(app.fazer(comJogadores('roxo', 'azul'), guardar(1, 'Zabumba'), 'iniciar', 'abrirCarta'));
  const volta = app.fazer(e, pista(1), 'desfazer');
  assert.equal(volta.palavras.length, 1);
  assert.equal(app.ver(volta, 'cartas').carta.resposta, 'Zabumba');
});

test('mesas da versão anterior levam palavras e cartas usadas para o acervo', () => {
  const estado = { ...comJogadores('roxo', 'azul'), usadas: [cartas[3].id, 'palavra:9'], palavras: [
    { id: 'palavra:8', dono: 1, resposta: 'Zabumba', categoria: 'coisa', pistas: pistasDe(1) },
    { id: 'palavra:9', dono: 2, resposta: 'Quindim', categoria: 'coisa', pistas: pistasDe(2) },
  ] };
  const a = importarMesas([{ estado, em: 5_000 }], cartas);
  assert.deepEqual(a.palavras.map((p) => [p.cor, p.resposta]), [['roxo', 'Zabumba'], ['azul', 'Quindim']]);
  assert.deepEqual(Object.values(a.vistas), [5_000, 5_000]);
});

test('somente inéditas vale para a sala e não deixa voltar o que já saiu', () => {
  const app = aplicativo(cartas.filter((c) => c.categoria === 'lugar').slice(0, 6)), vistas = new Set();
  app.fazer(comJogadores('roxo'), guardar(1, 'Zabumba'), { tipo: 'configurar', ineditas: true });
  for (let i = 0; i < 6; i++) {
    const e = app.fazer(comJogadores('verde', 'azul'), 'iniciar', 'abrirCarta'); // sempre outra mesa
    assert.ok(!vistas.has(e.carta));
    vistas.add(e.carta);
    app.agora += DESCANSO; // descansada, mas já não é inédita
  }
  assert.deepEqual(app.ver(comJogadores('verde')).baralho, { prontas: 0, total: 6, ineditas: true, vistas: 6 });
  assert.equal(app.ver(comJogadores('roxo')).palavras[1], 1);
  app.fazer(comJogadores('roxo', 'azul'), 'iniciar', 'abrirCarta');
  app.agora += DESCANSO;
  assert.equal(app.ver(comJogadores('roxo')).palavras[1], 0);
  assert.ok(app.fazer(comJogadores('verde', 'azul'), 'iniciar').carta); // acabaram: o jogo não para
  const e = app.fazer(comJogadores('roxo', 'azul'), 'iniciar');
  assert.throws(() => app.fazer(e, { tipo: 'configurar', ineditas: false }), /antes de começar/);
});

test('mesa da época da categoria Coisa segue com a mesma carta e as categorias novas', () => {
  const e = fazer(comJogadores('roxo', 'azul'), 'iniciar', 'abrirCarta');
  Object.assign(e, { historico: ['{"carta":"coisa:Tatu"}'], carta: 'coisa:Abacaxi', usadas: ['coisa:Abacaxi', 'coisa:Tatu'], config: { ...e.config, categorias: ['coisa', 'ano'] },
    palavras: [{ id: 'palavra:x', dono: 1, resposta: 'Pato', categoria: 'coisa', pistas: ['É uma ave que nada', ...pistasDe(1).slice(1)] }] });
  const nova = completar(e, { cartas, sorteio: Math.random });
  assert.equal(nova.fase, 'pistas');
  assert.equal(nova.carta, 'comida:Abacaxi');
  assert.deepEqual(nova.historico, []);
  assert.deepEqual(nova.usadas, ['comida:Abacaxi', 'animal:Tatu']);
  assert.deepEqual(nova.config.categorias, ['animal', 'comida', 'objeto', 'natureza', 'tradicao', 'ano']);
  assert.equal(nova.palavras[0].categoria, 'animal');
});

test('zerar o histórico deixa tudo inédito, guarda as palavras e só vale antes de começar', () => {
  const app = aplicativo(cartas.slice(0, 6)), sala = comJogadores('roxo', 'azul');
  app.fazer(sala, guardar(1, 'Zabumba'));
  const e = app.fazer(sala, 'iniciar', 'abrirCarta');
  assert.throws(() => app.fazer(e, 'zerarVistas'), /antes de começar/);
  assert.equal(app.ver(sala).baralho.vistas, 1);
  app.fazer(sala, 'zerarVistas');
  assert.deepEqual([app.ver(sala).baralho.vistas, app.ver(sala).baralho.prontas, app.ver(sala).palavras[1]], [0, 6, 1]);
});
