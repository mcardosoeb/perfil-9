import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import WebSocket from 'ws';
import { CORES } from '../public/traco-secreto/js/folha.js';
import { criarServidor } from '../server.js';
import { PERSONAGENS as DO_CARDOSO_9 } from '../lib/jogo.js';
import { aplicar, completar, DESCANSO, ErroJogo, META, novaSala, PERSONAGENS, riscar, visao } from '../lib/traco-secreto/jogo.js';
import { carregarPalavras } from '../lib/traco-secreto/palavras.js';

const listas = carregarPalavras(new URL('../dados/traco-secreto', import.meta.url).pathname);
const A = 'aparelho-a', B = 'aparelho-b';
const contexto = (extra = {}) => ({ ...listas, vistas: {}, sorteio: Math.random, celulares: 2, agora: 1_000_000, ...extra });
const fazer = (e, ctx, ...acoes) => acoes.reduce((s, a) => aplicar(s, { aparelho: A, ...(typeof a === 'string' ? { tipo: a } : a) }, ctx), e);
const times = (n) => Array.from({ length: 2 * n }, (_, i) => ({ tipo: 'adicionar', time: i % 2, nome: `Pessoa ${i + 1}` }));
const sala = (n = 2, ctx = contexto()) => fazer(novaSala('ABCD'), ctx, ...times(n), 'iniciar');
const abrir = { tipo: 'abrir', artista: 0 };

test('150 palavras, 50 de cada valor, sem repetir, em 10 temas', () => {
  const { palavras, duplas } = listas;
  assert.equal(palavras.length, 150);
  assert.equal(new Set([...palavras, ...duplas].map((p) => p.texto.toLowerCase())).size, 150 + duplas.length);
  for (const valor of [1, 2, 3]) {
    assert.equal(palavras.filter((p) => p.valor === valor).length, 50);
    assert.equal(duplas.filter((p) => p.valor === valor).length, 10);
  }
  assert.equal(new Set(palavras.map((p) => p.tema)).size, 10);
});

test('partidas inteiras: a TV e o outro celular nunca recebem a palavra antes do fim da rodada', () => {
  const vistos = new Set();
  for (let partida = 0; partida < 40; partida++) {
    const ctx = contexto();
    let e = sala(2 + (partida % 4), ctx), passos = 0;
    while (e.fase !== 'fim') {
      assert.ok(++passos < 2000);
      const segredos = [...(e.palavra ? [e.palavra] : Object.values(e.opcoes ?? {}))].flatMap((p) => [p.texto, ...(p.metades ?? [])]);
      if (['passar', 'escolher', 'desenhar', 'roubo'].includes(e.fase)) {
        for (const v of [visao(e, 'tv', A), visao(e, 'tv', null), visao(e, 'celular', 'aparelho-x')]) {
          const { galeria, ...resto } = v, texto = JSON.stringify(resto);
          assert.ok(galeria.every((g) => g.rodada < e.rodada));
          for (const s of segredos) assert.ok(!texto.includes(`"${s}"`), `${e.fase}: ${s}`);
          assert.ok(!texto.includes(A));
        }
      }
      const dupla = e.artistas.length > 1;
      if (e.desafio) vistos.add(e.desafio);
      if (dupla) vistos.add('dupla');
      const r = Math.random();
      if (e.fase === 'passar') { e = fazer(e, ctx, abrir); if (dupla) e = fazer(e, ctx, { tipo: 'abrir', artista: 1, aparelho: B }); }
      else if (e.fase === 'escolher') {
        if (dupla) assert.equal(visao(e, 'celular', A).segredo.opcoes[0].texto, null);
        e = fazer(e, ctx, r < 0.1 ? 'pular' : { tipo: 'escolher', valor: Number(Object.keys(e.opcoes)[Math.floor(r * Object.keys(e.opcoes).length)]) });
      } else if (e.fase === 'desenhar') {
        if (dupla) {
          assert.equal(visao(e, 'celular', A).segredo.texto, e.palavra.metades[0]);
          assert.equal(visao(e, 'celular', B).segredo.texto, e.palavra.metades[1]);
          e = r < 0.5 ? fazer(e, ctx, ...[A, B].map((aparelho) => ({ tipo: 'metade', quem: r < 0.25 ? 'outro' : 'vez', aparelho }))) : fazer(e, ctx, 'acabou');
        } else e = fazer(e, ctx, r < 0.6 ? { tipo: 'julgar', quem: r < 0.2 ? 'outro' : 'vez' } : 'acabou');
      } else if (e.fase === 'roubo') e = fazer(e, ctx, { tipo: 'julgar', quem: r < 0.4 ? 'outro' : 'ninguem' });
      else if (e.fase === 'resultado') { assert.equal(visao(e, 'tv').palavra, e.palavra.texto); e = fazer(e, ctx, 'proxima'); }
      else if (e.fase === 'galeria') {
        const j = e.jogadores.find((x) => !e.votos[x.id] && e.galeria.some((g) => !g.artistas.includes(x.id)));
        e = fazer(e, ctx, { tipo: 'votar', id: j.id, folha: e.galeria.find((g) => !g.artistas.includes(j.id)).folha });
      }
    }
    assert.ok(Math.max(...e.pontos) >= META && Math.min(...e.pontos) < META);
    assert.equal(e.vitorias[0] + e.vitorias[1], 1);
    assert.ok(visao(e, 'tv').premios.engracado.length);
  }
  assert.deepEqual([...vistos].sort(), ['cabeca-baixo', 'dupla', 'some', 'um-traco']);
});

test('personagens são os do CARDOSO 9, um de cada, e as salas com ferramentas são convertidas', () => {
  assert.deepEqual(PERSONAGENS, DO_CARDOSO_9);
  const dez = sala(5);
  assert.deepEqual(dez.jogadores.map((j) => j.cor).sort(), Object.keys(PERSONAGENS).sort());
  assert.throws(() => fazer(sala(), contexto(), 'novoJogo', { tipo: 'adicionar', time: 0, nome: ' pessoa  1 ' }), /esse nome/);
  assert.throws(() => fazer(sala(), contexto(), 'novoJogo', { tipo: 'adicionar', time: 0, nome: ' ' }), /Escreva/);
  const antiga = { ...sala(), jogadores: [{ id: 1, time: 0, tipo: 'lapis', enfeite: 'oculos', nome: 'Lápis de óculos' }, { id: 2, time: 1, tipo: 'giz', enfeite: '', nome: 'Ana' }] };
  assert.deepEqual(completar(antiga).jogadores, [{ id: 1, time: 0, cor: 'vermelho', nome: 'Arara' }, { id: 2, time: 1, cor: 'azul', nome: 'Ana' }]);
});

test('times de 2 a 5, vez alternada e desenhista que roda no time', () => {
  const ctx = contexto({ celulares: 1 });
  assert.throws(() => fazer(novaSala('ABCD'), ctx, ...times(1), 'iniciar'), ErroJogo);
  assert.throws(() => fazer(novaSala('ABCD'), ctx, ...times(6)), ErroJogo);
  let e = sala(2, ctx);
  const ordem = [];
  for (let i = 0; i < 4; i++) { ordem.push([e.vez, e.artistas[0]]); e = fazer(e, ctx, abrir, { tipo: 'escolher', valor: 1 }, 'acabou', { tipo: 'julgar', quem: 'ninguem' }, 'proxima'); }
  assert.deepEqual([ordem[0][0], ordem[1][0]].sort(), [0, 1]);
  assert.equal(ordem[0][0], ordem[2][0]);
  assert.equal(new Set(ordem.map((o) => o[1])).size, 4);
});

test('roubo, correção do resultado e desfazer', () => {
  const ctx = contexto({ celulares: 1 });
  let e = fazer(sala(2, ctx), ctx, abrir, { tipo: 'escolher', valor: 3 });
  const time = e.vez;
  assert.throws(() => fazer(e, ctx, { tipo: 'julgar', quem: 'ninguem' }), /não acabou/);
  const antes = fazer(e, ctx, { tipo: 'julgar', quem: 'outro' }); // o outro time acertou durante o desenho
  assert.deepEqual([antes.fase, antes.resultado.time, antes.pontos[1 - time], antes.pontos[time]], ['resultado', 1 - time, 3, 0]);
  assert.throws(() => fazer(e, ctx, { tipo: 'julgar', quem: 'vez', aparelho: B }), /outro celular/);
  assert.throws(() => fazer(e, ctx, 'tempo'), ErroJogo);
  const folha = e.folha, volta = fazer(e, { ...ctx, agora: ctx.agora + 30_000 }, 'pular', 'desfazer');
  assert.equal(volta.folha, folha);
  assert.equal(volta.palavra.texto, e.palavra.texto);
  assert.equal(volta.prazo, e.prazo);
  assert.ok(fazer(volta, ctx, 'pular', { tipo: 'escolher', valor: 1 }).folha > folha + 2); // a folha nova não herda um desenho antigo
  e = fazer(e, { ...ctx, agora: e.prazo }, 'tempo', { tipo: 'julgar', quem: 'outro' });
  assert.equal(e.pontos[1 - time], 3);
  assert.throws(() => fazer(e, ctx, 'desfazer'), /desfazer/); // a palavra já apareceu na TV
  e = fazer(e, ctx, { tipo: 'corrigir', quem: 'vez' });
  assert.deepEqual([e.pontos[time], e.pontos[1 - time], e.galeria.length], [3, 0, 1]);
  assert.equal(fazer(e, ctx, 'proxima', 'desfazer').fase, 'resultado');
});

test('quatro mãos: o ponto vai para o time que disser as duas metades', () => {
  const ctx = contexto(), base = fazer(sala(3, ctx), ctx, abrir);
  const e = { ...base, artistas: base.artistas.concat(99), aparelhos: [A, B], fase: 'desenhar', prazo: ctx.agora + 1000, palavra: { texto: 'x', valor: 2, metades: ['y', 'z'] } };
  const meias = fazer(e, ctx, { tipo: 'metade', quem: 'vez' }, { tipo: 'metade', quem: 'outro', aparelho: B });
  assert.equal(meias.fase, 'desenhar');
  assert.deepEqual(visao(meias, 'tv').metades, [[true, false], [false, true]]);
  assert.equal(fazer(meias, ctx, { tipo: 'metade', quem: 'outro' }).resultado.time, 1 - e.vez);
  assert.throws(() => fazer(e, ctx, { tipo: 'julgar', quem: 'outro' }), /não acabou/);
});

test('palavra desenhada só volta depois de uma semana, e sem palavras a partida vai para a galeria', () => {
  const ctx = contexto({ celulares: 1, palavras: [1, 2, 3].map((valor) => ({ texto: `p${valor}`, valor })) });
  let e = fazer(sala(2, ctx), ctx, abrir, { tipo: 'escolher', valor: 1 }, { tipo: 'julgar', quem: 'vez' }, 'proxima');
  assert.deepEqual(Object.keys(e.opcoes), ['2', '3']);
  for (const valor of [2, 3]) e = fazer(e, ctx, abrir, { tipo: 'escolher', valor }, { tipo: 'julgar', quem: 'vez' }, 'proxima');
  assert.equal(e.fase, 'galeria');
  e = fazer(e, ctx, 'novoJogo');
  assert.throws(() => fazer(e, { ...ctx, agora: ctx.agora + DESCANSO - 1 }, 'iniciar'), /descansando/);
  assert.equal(fazer(e, { ...ctx, agora: ctx.agora + DESCANSO }, 'iniciar').fase, 'passar');
});

test('traço: só do desenhista, na folha certa, dentro do tempo, sem repetir pontos e com um traço só no desafio', () => {
  const ctx = contexto({ celulares: 1 }), e = fazer(sala(2, ctx), ctx, abrir, { tipo: 'escolher', valor: 1 }), agora = ctx.agora, d = [];
  const m = (extra) => ({ t: 'traco', f: e.folha, i: 1, o: 0, c: 0, g: 1, p: [0, 0, 100, 100], ...extra });
  for (const ruim of [m({ f: e.folha - 1 }), m({ p: [1, 2, 3] }), m({ p: [0, 1001] }), m({ p: ['a', 1] }), m({ o: 2 }), null]) assert.equal(riscar(e, d, A, ruim, agora), null);
  assert.equal(riscar(e, d, B, m(), agora), null);
  assert.equal(riscar(e, d, A, m(), e.prazo + 1), null);
  assert.deepEqual(riscar(e, d, A, m(), agora).p, [0, 0, 100, 100]);
  assert.deepEqual(riscar(e, d, A, m({ p: [0, 0, 100, 100, 200, 200] }), agora).p, [200, 200]);
  assert.equal(riscar(e, d, A, m(), agora), null);
  for (const n of Object.keys(CORES).map(Number)) assert.equal(riscar(e, [], A, m({ c: n }), agora).c, n);
  for (const ruim of [Object.keys(CORES).length + 1, -1, 1.5, 'red']) assert.equal(riscar(e, [], A, m({ c: ruim }), agora).c, 0);
  const um = { ...e, desafio: 'um-traco' };
  assert.equal(riscar(um, d, A, m({ i: 2 }), agora), null);
  assert.equal(riscar(um, d, A, { t: 'desfazer', f: e.folha, i: 1 }, agora), null);
  assert.equal(riscar(e, d, A, { t: 'desfazer', f: e.folha, i: 1 }, agora).i, 1);
  assert.equal(d.length, 0);
});

test('servidor: traço chega à TV, toque duplo é recusado, a sala continua depois de reiniciar e o CARDOSO 9 não muda', async () => {
  const pasta = mkdtempSync(join(tmpdir(), 'traco-'));
  const ligar = async () => {
    const s = criarServidor({ pastaDados: pasta });
    await new Promise((r) => s.listen(0, r));
    const host = `localhost:${s.address().port}`, api = `http://${host}/traco-secreto/api`;
    return { s, host, api, post: (rota, corpo) => fetch(api + rota, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }) };
  };
  let { s, host, api, post } = await ligar();
  for (const c of ['/traco-secreto', '/traco-secreto/tv', '/traco-secreto/celular?sala=CASA']) assert.match(await (await fetch(`http://${host}${c}`)).text(), /Traço Secreto/);
  const { codigo } = await (await post('/salas', { nome: 'Praia' })).json();
  let rev = 0;
  const agir = async (tipo, extra = {}) => { const r = await post(`/salas/${codigo}/acao`, { tipo, aparelho: A, rev, ...extra }); assert.equal(r.status, 200, tipo); rev = (await r.json()).rev; };

  const fluxo = (await fetch(`${api}/salas/${codigo}/eventos?papel=tv`)).body.getReader();
  let recebido = '';
  const esperar = async (trecho) => { while (!recebido.includes(trecho)) recebido += new TextDecoder().decode((await fluxo.read()).value); };
  for (const a of times(2)) await agir(a.tipo, a);
  assert.equal((await post(`/salas/${codigo}/acao`, { tipo: 'iniciar', aparelho: A, rev: rev - 1 })).status, 409);
  await agir('iniciar');
  await agir('abrir', { artista: 0 });
  assert.equal((await post(`/salas/${codigo}/acao`, { tipo: 'tempo', aparelho: A, rev })).status, 422);
  await agir('escolher', { valor: 2 });

  const endereco = `ws://${host}/traco-secreto/api/traco?sala=${codigo}&aparelho=${A}`;
  await assert.rejects(new Promise((ok, erro) => { const w = new WebSocket(endereco, { origin: 'http://outro.site' }); w.on('open', ok); w.on('error', erro); }));
  const canal = new WebSocket(endereco, { origin: `http://${host}` });
  await new Promise((r) => canal.on('open', r));
  await esperar('"fase":"desenhar"');
  const { folha } = JSON.parse(recebido.match(/data: (\{[^\n]*"fase":"desenhar"[^\n]*)/)[1]);
  canal.send(JSON.stringify({ t: 'traco', f: folha, i: 1, o: 0, c: 0, g: 1, p: [10, 20, 30, 40] }));
  await esperar('"p":[10,20,30,40]');
  assert.ok(!/segredo|"palavra"/.test(recebido));
  assert.deepEqual(await (await fetch(`${api}/salas/${codigo}/galeria`)).json(), {});
  await agir('julgar', { quem: 'vez' });
  await esperar('"palavra"');
  await fluxo.cancel();
  s.encerrar();

  const guardada = JSON.parse(readFileSync(join(pasta, 'traco-secreto', `${codigo}.json`), 'utf8'));
  assert.equal(Object.keys(guardada.vistas).length, 1);
  assert.ok(existsSync(join(pasta, 'salas.json')));
  assert.ok(!readFileSync(join(pasta, 'salas.json'), 'utf8').includes(codigo));
  ({ s, api, post } = await ligar());
  const sala = await (await fetch(`${api}/salas/${codigo}`)).json();
  assert.deepEqual([sala.nome, sala.emJogo, sala.rodada, sala.descansando], ['Praia', true, 1, 1]);
  assert.deepEqual((await (await fetch(`${api}/salas/${codigo}/galeria`)).json())[folha][0].p, [10, 20, 30, 40]);
  s.encerrar();
});
