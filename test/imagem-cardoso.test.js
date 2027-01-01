import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import WebSocket from 'ws';
import { carregarCartas, lerCartas } from '../lib/imagem-cardoso/cartas.js';
import { aplicar, atualizar, LETRAS, medalhas, novaSala, PERSONAGENS, tipoDaCasa, visao } from '../lib/imagem-cardoso/regras.js';
import { PERSONAGENS as DO_CARDOSO_9 } from '../lib/jogo.js';
import { criarServidor } from '../server.js';

const cartas = carregarCartas(new URL('../dados/imagem-cardoso', import.meta.url).pathname);
const A = 'aparelho-a', B = 'aparelho-b';
const mesa = (config = {}, equipes = 2) => {
  const ctx = { cartas, vistas: {}, sorteio: Math.random, agora: 1000 };
  const fazer = (e, tipo, dados = {}) => aplicar(e, { tipo, aparelho: A, ...dados }, ctx);
  let e = fazer(novaSala('ABCD'), 'configurar', config);
  for (let i = 2; i < equipes; i++) e = fazer(e, 'novaEquipe');
  e.equipes.forEach((q, i) => { for (const n of ['x', 'y']) e = fazer(e, 'adicionar', { equipe: q.id, nome: n + i }); });
  return { ctx, fazer, e: fazer(e, 'iniciar') };
};
// Vai até a palavra estar valendo.
const abrir = (m, e) => m.fazer(m.fazer(e, 'abrir', { letra: 'A' }), 'valer');

test('o baralho tem mais de 100 cartas de 6 itens, sem repetir nada', () => {
  assert.ok(cartas.length >= 100);
  const todos = cartas.flatMap((c) => LETRAS.map((l) => c[l].normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()));
  assert.equal(new Set(todos).size, cartas.length * 6);
  assert.ok(todos.every((t) => t && t.length <= 34));
  assert.throws(() => lerCartas('[P] x\na, b\n[O] y\na'), /categoria O/);
});

test('os personagens têm o nome do CARDOSO 9', () => {
  const nomes = Array.isArray(DO_CARDOSO_9) ? Object.fromEntries(DO_CARDOSO_9.map((p) => [p.cor, p.nome])) : DO_CARDOSO_9;
  for (const [cor, nome] of Object.entries(PERSONAGENS)) assert.equal(nome, nomes[cor]);
});

test('no Início todos jogam, e quem acerta anda o número do dado e continua', () => {
  const m = mesa();
  let { e } = m;
  assert.deepEqual([e.tipo, e.reps.length], ['todos', 1]);
  const outra = e.ordem[1];
  e = m.fazer(abrir(m, e), 'acertar', { equipe: outra });
  assert.deepEqual([e.fase, e.resultado.equipe], ['acertou', outra]);
  m.ctx.sorteio = () => 0.4; // dado 3
  e = m.fazer(e, 'andar');
  assert.deepEqual([e.equipes[e.vez].id, e.equipes[e.vez].casa, e.passo.dado, e.tipo, e.reps.length], [outra, 3, 3, 'comum', 1]);
});

// Uma rodada valendo, com a equipe da vez numa casa comum (1) ou em que todos acertam (5).
const rodada = (casa, equipes) => {
  const m = mesa({}, equipes);
  let e = m.fazer(abrir(m, m.e), 'acertar', { equipe: m.e.ordem[0] });
  const q = e.equipes.find((x) => x.id === e.resultado.equipe);
  q.casa = casa - 1;
  m.ctx.sorteio = () => 0; // dado 1
  e = m.fazer(e, 'andar');
  return { m, e: abrir(m, e) };
};
test('acabou o tempo: a outra equipe representa a mesma palavra, e a vez só passa depois de todas', () => {
  for (const [casa, tipo] of [[1, 'comum'], [5, 'todos']]) {
    const { m, e: inicio } = rodada(casa, 3), { ordem, carta, folha } = inicio;
    let e = inicio;
    assert.equal(e.tipo, tipo);
    assert.throws(() => m.fazer(e, 'tempo'), /não acabou/);
    for (const i of [0, 1, 2]) {
      assert.deepEqual([e.fase, e.carta, e.reps.length, e.reps[0].equipe], ['valendo', carta, 1, ordem[i]]);
      if (tipo === 'comum') assert.throws(() => m.fazer(e, 'acertar', { equipe: ordem[(i + 1) % 3] }), /só vale o palpite/);
      else assert.equal(m.fazer(e, 'acertar', { equipe: ordem[(i + 1) % 3] }).fase, 'acertou');
      assert.equal(m.fazer(e, 'acertar', { equipe: ordem[i] }).resultado.equipe, ordem[i]);
      m.ctx.agora += 60_000;
      e = m.fazer(e, 'tempo');
      if (i === 2) break;
      assert.equal(e.fase, 'repassa');
      assert.ok(!('palavra' in visao(e, 'tv', null, cartas)) && !visao(e, 'celular', A, cartas).segredo);
      e = m.fazer(e, 'ver', { aparelho: B });
      assert.ok(visao(e, 'celular', B, cartas).segredo && !visao(e, 'celular', A, cartas).segredo);
      assert.notEqual(e.folha, folha);
      e = m.fazer(e, 'valer', { aparelho: B });
    }
    assert.equal(e.fase, 'errou');
    assert.equal(m.fazer(e, 'seguir').ordem[0], ordem[1]);
  }
});

test('quem acerta na segunda tentativa anda e fica com a vez; acerto em cima da hora ainda vale', () => {
  const { m, e } = rodada(1, 2), [um, dois] = e.ordem, passou = m.fazer(e, 'desistir');
  assert.throws(() => m.fazer(passou, 'corrigir', { equipe: dois }), /só vale/);
  assert.deepEqual(m.fazer(passou, 'corrigir', { equipe: um }).resultado, { equipe: um, ganhou: false });
  assert.equal(m.fazer(passou, 'encerrar').fase, 'errou');
  const andou = m.fazer(m.fazer(m.fazer(m.fazer(passou, 'ver'), 'valer'), 'acertar', { equipe: dois }), 'andar');
  assert.deepEqual([andou.ordem[0], andou.equipes.find((q) => q.id === dois).casa], [dois, 1]);
});

test('sala da praça vira quartel: todos ganham farda, sem repetir ninguém nem perder a partida', () => {
  const m = mesa({ casas: 80 }, 4), velha = structuredClone(m.e);
  for (const [i, cor] of ['roxo', 'verde', 'amarelo', 'vermelho'].entries()) { velha.equipes[i].cor = cor; velha.equipes[i].casa = i; }
  velha.config.tema = 'praca';
  const e = atualizar(velha);
  assert.deepEqual(e.equipes.map((q) => q.cor).sort(), ['amarelo', 'azul', 'laranja', 'marinho']);
  assert.deepEqual([e.equipes[2].cor, e.config.tema, e.config.casas, e.fase, e.equipes.map((q) => q.casa).join()], ['amarelo', undefined, 80, 'vez', '0,1,2,3']);
  assert.equal(m.fazer(e, 'abrir', { letra: 'A' }).fase, 'carta');
  assert.throws(() => m.fazer(m.fazer(e, 'novoJogo'), 'trocarBicho', { equipe: 1, cor: 'roxo' }), /personagem/);
});

test('partida gravada na versão antiga continua', () => {
  const m = mesa(), { ordem, tentativa, ...antiga } = abrir(m, m.e);
  const e = atualizar({ ...antiga, outros: [], reps: ordem.map((id) => ({ equipe: id, id: 0 })) });
  assert.deepEqual([e.ordem, e.reps.length, m.fazer(e, 'desistir').reps[0].equipe], [ordem, 1, ordem[1]]);
});

test('sem a regra de continuar, a vez passa também no acerto', () => {
  const m = mesa({ continua: false }, 3);
  const q = m.e.equipes[m.e.vez].id, e = m.fazer(m.fazer(abrir(m, m.e), 'acertar', { equipe: q }), 'andar');
  assert.equal(e.vez, (m.e.vez + 1) % 3);
});

test('só ganha quem acerta estando no Fim, e o acerto marcado errado volta atrás', () => {
  const m = mesa({ casas: 30 });
  let { e } = m;
  const [um, dois] = e.ordem, casa = (id) => e.equipes.find((q) => q.id === id).casa;
  e.equipes.find((q) => q.id === um).casa = 29;
  m.ctx.sorteio = () => 0.9; // dado 6: não precisa do número exato
  e = m.fazer(m.fazer(abrir(m, e), 'acertar', { equipe: um }), 'andar');
  assert.deepEqual([casa(um), e.fase, e.tipo], [30, 'vez', 'todos']);
  e = m.fazer(abrir(m, e), 'acertar', { equipe: um });
  const { cor } = e.equipes.find((q) => q.id === um);
  assert.deepEqual([e.fase, e.vitorias[cor], e.placar[um]], ['fim', 1, 2]);
  e = m.fazer(e, 'corrigir', { equipe: dois });
  assert.deepEqual([e.fase, e.vitorias[cor], e.placar[um], e.placar[dois]], ['acertou', 0, 1, 1]);
  e = m.fazer(e, 'corrigir', { equipe: null });
  assert.deepEqual([e.fase, e.placar[dois]], ['errou', 0]);
});

test('todos da equipe representam, e dá para desfazer o dado, mas não ver a carta de novo', () => {
  const m = mesa();
  let { e } = m;
  const antes = e.reps[0].id, q = e.reps[0].equipe;
  e = m.fazer(m.fazer(abrir(m, e), 'acertar', { equipe: q }), 'andar');
  assert.notEqual(e.reps[0].id, antes);
  const voltou = m.fazer(e, 'desfazer');
  assert.deepEqual([voltou.fase, voltou.equipes.find((x) => x.id === q).casa], ['acertou', 0]);
  assert.throws(() => m.fazer(voltou, 'desfazer'), /desfazer/);
});

test('o tabuleiro: Início e Fim de todos, e os três tipos de casa aparecem', () => {
  for (const fim of [30, 50]) {
    const tipos = Array.from({ length: fim + 1 }, (_, i) => tipoDaCasa(i, fim));
    assert.deepEqual([tipos[0], tipos[fim]], ['todos', 'todos']);
    assert.ok(tipos.filter((t) => t === 'escolha').length >= 3 && tipos.filter((t) => t === 'comum').length > fim / 2);
  }
});

test('nenhuma palavra volta enquanto houver inédita na categoria', () => {
  const m = mesa();
  let e = m.fazer({ ...m.e, tipo: 'escolha' }, 'abrir', { letra: 'L' });
  const saiu = new Set([e.carta]);
  while (saiu.size < cartas.length) { m.ctx.agora++; e = m.fazer({ ...e, trocas: 0 }, 'pular'); assert.ok(!saiu.has(e.carta)); saiu.add(e.carta); }
  const primeira = [...saiu][0];
  m.ctx.agora++;
  assert.equal(m.fazer({ ...e, trocas: 0 }, 'pular').carta, primeira);
});

test('cada pessoa troca a palavra só duas vezes, também com o tempo correndo', () => {
  const m = mesa(), ver = (e) => visao(e, 'celular', e.aparelho, cartas).restam;
  let e = m.fazer({ ...m.e, tipo: 'escolha' }, 'abrir', { letra: 'L' });
  assert.equal(ver(e), 2);
  e = m.fazer(e, 'pular');
  e = m.fazer(m.fazer(e, 'valer'), 'pular');
  assert.equal(ver(e), 0);
  assert.throws(() => m.fazer(e, 'pular'), /2 vezes/);
  e = m.fazer(e, 'valer');
  assert.throws(() => m.fazer(e, 'pular'), /2 vezes/);
  e = m.fazer(m.fazer(e, 'desistir'), 'ver');
  assert.equal(ver(e), 2, 'a pessoa da outra equipe tem as trocas dela');
});

test('partidas inteiras acabam, e a palavra nunca vaza para a TV nem para outro celular', () => {
  for (let i = 0; i < 40; i++) {
    const m = mesa({ casas: [30, 50, 80][i % 3], forma: ['mimica', 'desenho', 'sorteio'][i % 3], continua: i % 4 > 0 }, 2 + (i % 3));
    let { e } = m, passos = 0;
    while (e.fase !== 'fim') {
      assert.ok(++passos < 3000);
      const tv = visao(e, 'tv', null, cartas), outro = visao(e, 'celular', B, cartas), meu = visao(e, 'celular', A, cartas);
      if (['carta', 'valendo'].includes(e.fase)) {
        const palavra = cartas[e.carta][e.letra];
        assert.equal(meu.segredo, palavra);
        for (const v of [tv, outro]) { assert.ok(!('segredo' in v) && !('palavra' in v) && !('carta' in v) && !('historico' in v)); assert.ok(!JSON.stringify(v).includes(`"${palavra}"`)); }
      }
      if (e.fase === 'vez') e = m.fazer(e, 'abrir', { letra: LETRAS[i % 6] });
      else if (e.fase === 'carta') e = m.fazer(e, 'valer');
      else if (e.fase === 'valendo') e = Math.random() < 0.6 ? m.fazer(e, 'acertar', { equipe: tv.podem[Math.floor(Math.random() * tv.podem.length)] }) : m.fazer(e, 'desistir');
      else if (e.fase === 'repassa') { assert.ok(!('palavra' in tv) && !('segredo' in meu)); e = m.fazer(e, 'ver'); }
      else e = m.fazer(e, e.fase === 'acertou' ? 'andar' : 'seguir');
    }
    assert.equal(e.equipes.find((q) => q.id === e.resultado.equipe).casa, e.config.casas);
  }
});

test('medalhas: quem fez acertar mais, o acerto mais rápido e a virada; corrigir desfaz', () => {
  let e = novaSala('ABCD');
  const ctx = { cartas, vistas: {}, sorteio: () => 0, agora: 0 }, fazer = (tipo, dados = {}, agora = 0) => { e = aplicar(e, { tipo, aparelho: A, ...dados }, { ...ctx, agora }); };
  for (const [equipe, nome] of [[1, 'Ana'], [1, 'Bia'], [2, 'Caio'], [2, 'Davi']]) fazer('adicionar', { equipe, nome });
  fazer('configurar', { continua: false, casas: 30 });
  fazer('iniciar');
  fazer('abrir'); fazer('valer'); fazer('tempo', {}, 60_000); fazer('ver'); fazer('valer', {}, 60_000);
  fazer('acertar', { equipe: 2 }, 69_000); // o tempo da 1 acabou, e a 2 acertou em 9 segundos
  assert.deepEqual(medalhas(e).map((m) => [m.nome, m.quem]), [['Melhor artista', ['Caio']], ['Resposta relâmpago', ['Equipe Mimi']], ['Rainha da virada', ['Equipe Mimi']]]);
  assert.match(medalhas(e)[1].porque, /9 segundos/);
  assert.equal(visao(e, 'tv', null, cartas).acertos, undefined);
  fazer('corrigir');
  assert.deepEqual(medalhas(e), []);
  e.equipes[0].casa = 30;
  fazer('corrigir', { equipe: 1 });
  assert.equal(e.fase, 'fim');
  assert.deepEqual(visao(e, 'tv', null, cartas).medalhas.map((m) => m.nome), ['Melhor artista']);
  delete e.acertos; // partida começada antes da 1.54.0
  assert.deepEqual(visao(e, 'tv', null, cartas).medalhas, []);
});

test('servidor: o desenho chega à TV, a sala sobrevive ao reinício, e as telas abrem', async (t) => {
  const pastaDados = mkdtempSync(join(tmpdir(), 'imagem-'));
  const ligar = async () => { const s = criarServidor({ pastaDados }); await new Promise((r) => s.listen(0, r)); t.after(() => s.encerrar()); return [s, `http://localhost:${s.address().port}`]; };
  let [s, base] = await ligar();
  const post = (rota, corpo) => fetch(`${base}/imagem-cardoso/api${rota}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
  const { codigo } = await (await post('/salas', {})).json();
  let rev = 0;
  const agir = async (tipo, dados) => { const r = await post(`/salas/${codigo}/acao`, { tipo, aparelho: A, rev, ...dados }); if (r.ok) ({ rev } = await r.json()); return r.status; };
  for (const [equipe, nome] of [[1, 'Ana'], [1, 'Bia'], [2, 'Caio'], [2, 'Davi']]) assert.equal(await agir('adicionar', { equipe, nome }), 200);
  assert.equal(await agir('configurar', { forma: 'desenho' }), 200);
  for (const tipo of ['iniciar', 'abrir', 'valer']) assert.equal(await agir(tipo), 200);
  assert.equal(await agir('tempo'), 422);
  assert.equal(await agir('acertar', { equipe: 1, rev: 1 }), 409);

  const fluxo = (await fetch(`${base}/imagem-cardoso/api/salas/${codigo}/eventos?papel=tv`)).body.getReader();
  let recebido = '';
  const esperar = async (texto) => { while (!recebido.includes(texto)) recebido += new TextDecoder().decode((await fluxo.read()).value); };
  await esperar('"tudo"');
  const f = JSON.parse(recebido.match(/event: estado\ndata: (.*)/)[1]).folha;
  const canal = (aparelho) => new Promise((certo, ruim) => { const c = new WebSocket(`${base.replace('http', 'ws')}/imagem-cardoso/api/traco?sala=${codigo}&aparelho=${aparelho}`, { origin: base }); c.on('open', () => certo(c)); c.on('error', ruim); });
  (await canal(B)).send(JSON.stringify({ t: 'traco', f, i: 1, c: 1, g: 0, o: 0, p: [7, 7] })); // quem não desenha não risca
  (await canal(A)).send(JSON.stringify({ t: 'traco', f, i: 1, c: 1, g: 0, o: 0, p: [10, 20, 30, 40] }));
  await esperar('[10,20,30,40]');
  assert.ok(!recebido.includes('[7,7]') && !recebido.includes('segredo'));
  await fluxo.cancel();
  assert.equal(await agir('acertar', { equipe: 1 }), 200);
  s.encerrar();
  [s, base] = await ligar();
  const sala = await (await fetch(`${base}/imagem-cardoso/api/salas/${codigo}`)).json();
  assert.deepEqual([sala.jogadores, sala.emJogo], [4, true]);
  for (const tela of ['', '/tv', '/celular', '/um-celular']) {
    assert.match(await (await fetch(`${base}/cardoso-e-acao${tela}`)).text(), /\/v\d+\.\d+\.\d+\/imagem-cardoso\/app\.js/);
    // O endereço do nome antigo leva ao novo, na mesma sala.
    const antigo = await fetch(`${base}/imagem-cardoso${tela}?sala=${codigo}`, { redirect: 'manual' });
    assert.deepEqual([antigo.status, antigo.headers.get('location')], [302, `/cardoso-e-acao${tela}?sala=${codigo}`]);
  }
});
