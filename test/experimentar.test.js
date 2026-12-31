// Jogos em teste: cada um chega ao fim, ninguém vê o segredo do outro, e uma sala não mexe na outra.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WebSocket } from 'ws';
import { criarServidor } from '../server.js';
import { criarSala } from '../lib/experimentar/sala.js';
import pescaria from '../public/experimentar/regras/pescaria.js';
import leilao, { DESCANSAM, MICOS } from '../public/experimentar/regras/leilao.js';
import { caminho, JOGOS, naCentral } from '../public/experimentar/js/catalogo.js';

const NA_TV = JOGOS.filter((j) => j.tela === 'tv'), pagina = (c) => join(import.meta.dirname, '..', 'public', 'experimentar', c);
function sala(jogo, n) {
  const s = criarSala({ codigo: 'ABCD', jogo, sorteio: Math.random });
  for (let i = 0; i < n; i++) assert.equal(s.receber('tv', null, { tipo: 'robo' }), undefined);
  return s;
}

test('todo jogo de TV chega ao fim, com o mínimo e com o máximo de gente', () => {
  for (const jogo of NA_TV) for (const n of new Set([jogo.min, jogo.max])) for (let vez = 0; vez < 4; vez++) {
    const s = sala(jogo, n);
    assert.equal(s.receber('tv', null, { tipo: 'comecar' }), undefined);
    for (let i = 0; i < 9000 && s.fase === 'jogo'; i++) s.passar(0.1);
    assert.equal(s.fase, 'fim', jogo.id);
    const { fim } = s.visao('tv');
    if (Array.isArray(fim)) assert.deepEqual(fim.map((p) => p.j).sort(), Array.from({ length: n }, (_, j) => j));
    assert.equal(s.receber('tv', null, { tipo: 'comecar' }), undefined); // dá para jogar de novo
    assert.equal(s.fase, 'jogo');
  }
});

test('a TV não recebe o que é segredo', () => {
  const proibido = { pescaria: ['peixe'], leilao: ['baus', 'micos'] };
  for (const jogo of NA_TV) {
    const s = sala(jogo, jogo.max);
    s.receber('tv', null, { tipo: 'comecar' });
    for (let i = 0; i < 9000 && s.fase === 'jogo'; i++) {
      s.passar(0.1);
      const { g } = s.visao('tv');
      if (!g) continue;
      for (const campo of proibido[jogo.id]) assert.ok(!(campo in g) && !(g.p ?? []).some((p) => campo in p), `${jogo.id}: ${campo}`);
      if (g.passo === 'lance') assert.ok(g.lances === undefined && g.efeito === undefined);
    }
  }
});

test('com um celular só, a pescaria dura o tempo pedido, e o jogo tem tela e regras próprias', () => {
  let placar = null, t = 0;
  const ctx = { n: 1, jogadores: [{}], duracao: 60, get t() { return t; }, sorteio: Math.random, entre: (a) => a, avisar() {}, avisarUm() {}, acabar(p) { placar = p; } };
  const g = pescaria.iniciar(ctx);
  for (; t < 59.9; t += 0.1) pescaria.passar(g, 0.1, ctx);
  assert.equal(placar, null);
  t = 60;
  pescaria.passar(g, 0.1, ctx);
  assert.equal(placar.length, 1);
  for (const j of NA_TV) { assert.ok(j.um.frase && j.um.regras.length, j.id); assert.ok(existsSync(pagina(`jogos/${j.id}-um.js`)), j.id); }
});

function pregao(que, vistos = []) {
  const ctx = { n: 3, jogadores: [{}, {}, {}], t: 0, vistos, sorteio: Math.random, baralhar: (l) => [...l].sort(() => Math.random() - 0.5), avisar() {}, avisarUm() {}, acabar() {} };
  const g = leilao.iniciar(ctx);
  g.baus[0] = [que];
  return { g, ctx, dar: (...lances) => { lances.forEach((v, j) => leilao.agir(g, j, { tipo: 'lance', v }, ctx)); leilao.passar(g, 0, ctx); } };
}
test('leilão: o ímã leva tudo o que os outros apostaram', () => {
  const a = pregao('ima');
  a.dar(5, 9, 3);
  assert.deepEqual([a.g.vencedor, a.g.efeito.valor, a.g.moedas], [1, 8, [15, 19, 17]]);
  const b = pregao('ima');
  b.dar(0, 4, 0);
  assert.deepEqual([b.g.efeito.valor, b.g.moedas], [0, [20, 16, 20]]);
  const c = pregao('ouro');
  c.g.baus[0] = ['ouro', 8];
  c.dar(5, 9, 3); // nos outros baús, só quem levou paga
  assert.deepEqual(c.g.moedas, [20, 19, 20]);
});
test('leilão: os micos não se repetem de uma partida para a outra', () => {
  assert.equal(new Set(MICOS).size, MICOS.length);
  assert.ok(MICOS.every((m) => m.length <= 80));
  const vistos = [], sairam = [];
  for (let k = 0; k < 200; k++) { const p = pregao('mico', vistos); p.dar(1, 0, 0); sairam.push(p.g.efeito.mico); }
  for (let k = DESCANSAM; k < 200; k++) assert.ok(!sairam.slice(k - DESCANSAM, k).includes(sairam[k]));
  assert.equal(vistos.length, DESCANSAM);
  // A TV manda o que já saiu nela; o celular não mexe nisso.
  const s = sala(JOGOS.find((j) => j.id === 'leilao'), 2), quase = MICOS.map((_, i) => i).slice(0, -4), ultimos = new Set(MICOS.slice(-4));
  s.receber('tv', null, { tipo: 'vistos', lista: quase });
  s.receber('celular', 'aparelho-1', { tipo: 'vistos', lista: [] });
  s.receber('tv', null, { tipo: 'comecar' });
  for (let i = 0; i < 9000 && s.fase === 'jogo'; i++) { s.passar(0.1); const m = s.visao('tv').g?.efeito?.mico; if (m) assert.ok(ultimos.has(m)); }
  assert.equal(s.fase, 'fim');
});

test('ação sem sentido não derruba a partida', () => {
  for (const jogo of NA_TV) {
    const s = sala(jogo, 2);
    s.receber('celular', 'aparelho-1', { tipo: 'entrar', nome: '  Ana  ', bicho: 'amarelo' });
    s.receber('tv', null, { tipo: 'comecar' });
    for (let i = 0; i < 300; i++) {
      for (const tipo of ['mandar', 'correr', 'pular', 'banana', 'lancar', 'fisgar', 'fim', 'puxado', 'falar', 'escolher', 'responder', 'tomar', 'lance', 'voto', 'constructor', null]) for (const v of [undefined, -1, 1e9, '__proto__', NaN, {}]) s.receber('celular', 'aparelho-1', { tipo, i: v, forca: v, p: v, lugar: v, casa: v, r: v, c: v, v });
      s.passar(0.1);
    }
    assert.ok(['jogo', 'fim'].includes(s.fase));
  }
});

test('entrar: nome, bicho sem dono e lugar de robô', () => {
  const s = sala(JOGOS[0], 8), entrar = (id, nome, bicho) => s.receber('celular', id, { tipo: 'entrar', nome, bicho });
  assert.match(entrar('a', ' ', 'amarelo'), /nome/);
  assert.match(entrar('a', 'Ana', 'dragao'), /bicho/);
  assert.equal(entrar('a', 'Ana', 'verde'), undefined); // o bicho era de um robô, e a sala estava cheia
  assert.equal(s.visao('tv').jogadores.length, 8);
  assert.match(entrar('b', 'Beto', 'verde'), /já tem dono/);
  assert.equal(new Set(s.visao('tv').jogadores.map((p) => p.bicho)).size, 8);
  assert.ok(!JSON.stringify(s.visao('tv')).includes('"id"')); // o código do aparelho não sai
});

test('páginas, avaliação e duas famílias ao mesmo tempo', async (t) => {
  const s = criarServidor({ pastaDados: mkdtempSync(join(tmpdir(), 'experimentar-')) });
  await new Promise((r) => s.listen(0, r));
  t.after(() => s.encerrar());
  const base = `http://localhost:${s.address().port}`, json = { 'content-type': 'application/json' };
  const hub = await (await fetch(`${base}/`)).text();
  assert.match(hub, /href="\/experimentar"/);
  for (const j of JOGOS) {
    assert.equal((await fetch(`${base}${caminho(j)}`)).status, 200);
    if (j.pronto) { assert.ok(existsSync(join(import.meta.dirname, '..', 'public', 'jogos', `${j.id}.jpg`))); assert.match(hub, new RegExp(`href="/${j.id}"`)); for (const c of [`/${j.id}/tv`, `/${j.id}/celular`, `/experimentar/${j.id}/celular`, `/${j.id}/um-celular`]) assert.equal((await fetch(base + c)).status, 200); }
    else assert.equal((await fetch(`${base}/${j.id}`)).status, 404); // só o que ele aprovou tem endereço próprio
    for (const arq of [`jogos/${j.id}.js`, `jogos/${j.id}.css`, ...(j.pronto ? [] : [`capas/${j.id}.jpg`]), `fontes/${j.letra}.woff2`]) assert.ok(existsSync(pagina(arq)), arq);
    assert.equal((await fetch(`${base}/api/apoio/recado`, { method: 'POST', headers: json, body: JSON.stringify({ jogo: naCentral(j), tipo: 'sugestao', texto: 'Avaliação: Talvez.' }) })).status < 300, true);
  }
  for (const id of ['nada', 'cozinha']) assert.equal((await fetch(`${base}/experimentar/${id}`)).status, 404);
  assert.equal((await fetch(`${base}/experimentar/api/salas/nova/batata`, { method: 'POST' })).status, 404);

  const nova = async () => (await (await fetch(`${base}/experimentar/api/salas/nova/pescaria`, { method: 'POST' })).json()).codigo;
  const ligar = (codigo, papel, aparelho = '') => { const c = new WebSocket(`${base.replace('http', 'ws')}/experimentar/api/ao-vivo?sala=${codigo}&papel=${papel}&aparelho=${aparelho}`, { origin: base }); c.recebido = []; c.on('message', (m) => c.recebido.push(JSON.parse(m))); return new Promise((r, x) => { c.on('open', () => r(c)); c.on('error', x); }); };
  const ate = async (vale) => { for (let i = 0; i < 100; i++) { if (vale()) return; await new Promise((r) => setTimeout(r, 20)); } assert.fail('não chegou'); };
  const [a, b] = [await nova(), await nova()];
  assert.notEqual(a, b);
  const tvA = await ligar(a, 'tv'), tvB = await ligar(b, 'tv'), celA = await ligar(a, 'celular', 'aparelho-a');
  await ate(() => tvB.recebido.length);
  const antes = tvB.recebido.length;
  celA.send(JSON.stringify({ tipo: 'entrar', nome: 'Ana', bicho: 'azul' }));
  tvA.send(JSON.stringify({ tipo: 'robo' }));
  await ate(() => tvA.recebido.at(-1).e?.jogadores.length === 2);
  tvA.send(JSON.stringify({ tipo: 'comecar' }));
  await ate(() => tvA.recebido.at(-1).e?.fase === 'jogo');
  assert.equal(tvB.recebido.length, antes); // nada da outra família
  await assert.rejects(ligar('ZZZZ', 'tv'));
  for (const c of [tvA, tvB, celA]) c.terminate();
});

test('Nova partida no meio do jogo: só quem está na partida recomeça', () => {
  const jogo = NA_TV.find((j) => j.id === 'leilao'), s = criarSala({ codigo: 'ABCD', jogo, sorteio: Math.random });
  for (const [id, bicho] of [['aparelho-a', 'azul'], ['aparelho-b', 'verde'], ['aparelho-c', 'roxo']]) s.receber('celular', id, { tipo: 'entrar', nome: bicho, bicho });
  s.receber('celular', 'aparelho-a', { tipo: 'recomecar' });
  assert.equal(s.fase, 'sala');
  s.receber('celular', 'aparelho-a', { tipo: 'comecar' });
  for (let i = 0; i < 100; i++) s.passar(0.1);
  s.receber('celular', 'aparelho-x', { tipo: 'recomecar' });
  assert.equal(s.visao('tv').partida, 1);
  s.receber('celular', 'aparelho-b', { tipo: 'recomecar' });
  const v = s.visao('tv');
  assert.deepEqual([v.fase, v.partida, v.jogadores.length, s.t], ['jogo', 2, 3, 0]);
});
