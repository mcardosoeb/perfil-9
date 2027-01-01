// A regra do dono: o jogo de uma família nunca mexe no de outra, a menos que estejam na mesma sala.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { criarServidor } from '../server.js';
import { novoAcervo } from '../lib/acervo.js';
import { abrirArmazem as abrirCartas } from '../lib/armazem.js';
import { novaSala } from '../lib/jogo.js';
import { novaSala as novaSalaTraco } from '../lib/traco-secreto/jogo.js';
import { abrirArmazem as abrirTraco } from '../lib/traco-secreto/armazem.js';

const JOGOS = { 'CARDOSO 9': ['/api', 'tabuleiro', (i) => ({ tipo: 'adicionarJogador', cor: ['roxo', 'azul'][i] })], 'Traço Secreto': ['/traco-secreto/api', 'tv', (i) => ({ tipo: 'adicionar', nome: `P${i}`, time: i })],
  'Cardoso e Ação': ['/imagem-cardoso/api', 'tv', (i) => ({ tipo: 'adicionar', nome: `P${i}`, equipe: i + 1 })],
  Sorteio: ['/sorteio/api', 'tv', (i) => ({ tipo: 'adicionar', texto: `P${i}` })] };
const pastaNova = () => mkdtempSync(join(tmpdir(), 'familias-'));

async function abrir(t, pastaDados) {
  const s = criarServidor({ pastaDados });
  await new Promise((r) => s.listen(0, r));
  t.after(() => s.encerrar());
  const base = `http://localhost:${s.address().port}`;
  // Cada aparelho tem o seu cookie.
  return Object.assign(() => {
    let cookie = '';
    return async (rota, corpo) => {
      const r = await fetch(base + rota, { headers: { cookie, 'content-type': 'application/json' }, ...(corpo && { method: 'POST', body: JSON.stringify(corpo) }) });
      cookie = r.headers.get('set-cookie')?.split(';')[0] ?? cookie;
      return { status: r.status, corpo: await r.json() };
    };
  }, { base, s });
}

for (const [jogo, [api, tela, jogador]] of Object.entries(JOGOS)) test(`${jogo}: duas famílias ao mesmo tempo não se veem nem se mexem`, async (t) => {
  const aparelho = await abrir(t, pastaNova()), a = aparelho(), b = aparelho(), estranho = aparelho();
  const salaA = (await a(`${api}/salas`, { nome: 'Casa' })).corpo.codigo, salaB = (await b(`${api}/salas`, { nome: 'Casa' })).corpo.codigo;
  assert.notEqual(salaA, salaB); // o mesmo nome não junta as salas

  const fluxo = (await fetch(`${aparelho.base}${api}/salas/${salaB}/eventos?papel=${tela}`)).body.getReader();
  let recebido = '';
  const ler = async () => { recebido += new TextDecoder().decode((await fluxo.read()).value); };
  while (!recebido.includes('"rev":0')) await ler();
  recebido = '';

  const antes = (await b(`${api}/salas/${salaB}`)).corpo;
  for (const i of [0, 1]) assert.equal((await a(`${api}/salas/${salaA}/acao`, { aparelho: 'aparelho-a', rev: i, ...jogador(i) })).status, 200);
  if (jogo === 'Traço Secreto') assert.equal((await a(`${api}/salas/${salaA}/levar`, { para: salaA })).status, 200);
  assert.deepEqual((await b(`${api}/salas/${salaB}`)).corpo, antes);
  const { jogadores, nomes } = (await a(`${api}/salas/${salaA}`)).corpo;
  assert.equal(jogadores?.length ?? jogadores ?? nomes, 2); // lista num jogo, contagem nos outros

  // Só a ação da própria família chega à tela dela, e nada da outra chegou antes.
  assert.equal((await b(`${api}/salas/${salaB}/acao`, { aparelho: 'aparelho-b', rev: 0, ...jogador(0) })).status, 200);
  while (!recebido.includes('"rev":1')) await ler();
  assert.ok(!recebido.includes(salaA) && !recebido.includes('"rev":2') && !recebido.includes('event: ir'));
  await fluxo.cancel();

  const lista = async (quem) => (await quem(`${api}/salas`)).corpo.map((s) => s.codigo);
  assert.deepEqual([await lista(a), await lista(b), await lista(estranho)], [[salaA], [salaB], []]);
});

test('a Casa que já existe ganha código próprio, com tudo dentro, e some para os visitantes', async (t) => {
  const pasta = pastaNova(), traco = join(pasta, 'traco-secreto');
  mkdirSync(traco);
  const comum = { rev: 7, historico: [JSON.stringify({ codigo: 'CASA' })] };
  writeFileSync(join(pasta, 'salas.json'), JSON.stringify({ antigas: ['ABCD'], salas: [{ estado: { ...novaSala('CASA', 'Casa'), ...comum, vitorias: { Sapo: 3 } }, acervo: { ...novoAcervo(), vistas: { x: Date.now() } }, em: 1 }] }));
  writeFileSync(join(traco, 'CASA.json'), JSON.stringify({ estado: { ...novaSalaTraco('CASA', 'Casa'), rev: 7, vitorias: [2, 1] }, desenhos: {}, vistas: { y: Date.now() }, em: 1 }));
  let codigo;
  for (let vez = 0; vez < 2; vez++) { // o código não muda no reinício
    const aparelho = await abrir(t, pasta), visitante = aparelho();
    const { salas } = JSON.parse(readFileSync(join(pasta, 'salas.json'), 'utf8'));
    assert.equal(salas.length, 1);
    const [{ estado, casa }] = salas;
    codigo ??= estado.codigo;
    assert.notEqual(codigo, 'CASA');
    assert.deepEqual([estado.codigo, estado.historico, estado.vitorias, casa], [codigo, [], { Sapo: 3 }, true]);
    assert.ok(existsSync(join(traco, `${codigo}.json`)) && !existsSync(join(traco, 'CASA.json')));
    assert.ok(existsSync(join(traco, 'CASA.json.antes-da-1.29')) && existsSync(join(pasta, 'salas.json.antes-da-1.29')));
    for (const api of ['/api', '/traco-secreto/api']) {
      assert.deepEqual((await visitante(`${api}/salas`)).corpo, []);
      assert.equal((await visitante(`${api}/salas/CASA`)).status, 410);
      const sala = (await aparelho()(`${api}/salas/${codigo}`)).corpo;
      assert.deepEqual([sala.nome, sala.descansando], [api === '/api' ? 'Casa Cardoso' : 'Casa', 1]);
    }
    assert.equal((await visitante('/api/salas/ABCD')).corpo.codigo, codigo); // QR code antigo da família
    assert.deepEqual((await visitante('/api/apoio/painel')).corpo.casas, {}); // o código só sai com a senha
    // Jogar não tira a marca da Casa.
    if (!vez) assert.equal((await aparelho()(`/api/salas/${codigo}/acao`, { tipo: 'adicionarJogador', cor: 'roxo', rev: 9 })).status, 200);
    aparelho.s.encerrar();
  }
  assert.equal(readdirSync(traco).length, 2);
});

test('quem tenta adivinhar códigos é barrado também nos que existem', async (t) => {
  const aparelho = await abrir(t, pastaNova()), a = aparelho();
  for (const api of ['/api', '/traco-secreto/api']) {
    const { codigo } = (await a(`${api}/salas`, { nome: 'Praia' })).corpo;
    for (let i = 0; i < 60; i++) assert.equal((await a(`${api}/salas/ZZ${String.fromCharCode(65 + (i / 26), 65 + (i % 26))}`)).status, 404);
    assert.equal((await a(`${api}/salas/${codigo}`)).status, 429);
  }
});

test('um CASA.json antigo que sobrou não cria uma segunda Casa', () => {
  const pasta = pastaNova(), sala = (codigo, mais) => writeFileSync(join(pasta, `${codigo}.json`), JSON.stringify({ estado: novaSalaTraco(codigo, 'Casa'), desenhos: {}, vistas: {}, em: 1, ...mais }));
  sala('CASA');
  sala('WXYZ', { casa: true });
  const armazem = abrirTraco(pasta, null);
  assert.deepEqual([[...armazem.salas.keys()], armazem.casa()], [['WXYZ'], 'WXYZ']);
});

test('as cartas vistas em outras salas do dono entram na Casa, sem mexer nessas salas nem nas outras', () => {
  const pasta = pastaNova(), arquivo = join(pasta, 'salas.json'), agora = Date.now();
  const sala = (codigo, nome, vistas, mais) => ({ estado: { ...novaSala(codigo, nome), vitorias: { Sapo: 2 } }, acervo: { ...novoAcervo(), vistas }, em: 1, ...mais });
  const outras = [sala('BBBB', 'Dele', { a: agora, b: 5 }), sala('CCCC', 'De outra família', { c: 7 })];
  writeFileSync(arquivo, JSON.stringify({ antigas: [], salas: [sala('AAAA', 'Casa', { a: 1, d: 3 }, { casa: true }), ...outras] }));
  const ler = () => JSON.parse(readFileSync(arquivo, 'utf8')).salas;
  const antes = JSON.stringify(ler().slice(1).map((s) => s.acervo));
  abrirCartas(pasta, [], 'BBBB, ZZZZ,AAAA');
  let [casa, ...resto] = ler();
  assert.deepEqual([casa.estado.codigo, casa.estado.nome, casa.estado.vitorias, casa.casa], ['AAAA', 'Casa Cardoso', { Sapo: 2 }, true]);
  assert.deepEqual(casa.acervo, { ...novoAcervo(), vistas: { a: agora, d: 3, b: 5 }, ineditas: true });
  assert.equal(JSON.stringify(resto.map((s) => s.acervo)), antes);
  // Reiniciar não religa Somente inéditas de quem desligou.
  casa.acervo.ineditas = false;
  writeFileSync(arquivo, JSON.stringify({ antigas: [], salas: [casa, ...resto] }));
  abrirCartas(pasta, [], 'BBBB');
  assert.equal(ler()[0].acervo.ineditas, false);
});

test('a sala nova do dono vira a Casa, com a memória da antiga, e o código antigo leva a ela', async (t) => {
  const pasta = pastaNova(), arquivo = join(pasta, 'salas.json');
  const palavra = (id) => ({ id, cor: 'roxo', resposta: id, categoria: 'objeto', pistas: [] });
  const sala = (codigo, nome, vitorias, acervo, mais) => ({ estado: { ...novaSala(codigo, nome), vitorias }, acervo: { ...novoAcervo(), ...acervo }, em: 1, ...mais });
  writeFileSync(arquivo, JSON.stringify({ antigas: ['DDDD'], salas: [sala('AAAA', 'Casa Cardoso', { Sapo: 2 }, { vistas: { a: 5, b: 6 }, palavras: [palavra('p')] }, { casa: true }),
    sala('BBBB', 'CARDOSO', { Sapo: 1 }, { vistas: { a: 9 } }), sala('CCCC', 'Outra família', {}, { vistas: { c: 7 } })] }));
  for (let vez = 0; vez < 2; vez++) abrirCartas(pasta, [], '', 'BBBB'); // repetir não soma de novo
  const { salas, antigas } = JSON.parse(readFileSync(arquivo, 'utf8'));
  assert.deepEqual(salas.map((s) => [s.estado.codigo, s.estado.nome, !!s.casa]), [['BBBB', 'CARDOSO', true], ['CCCC', 'Outra família', false]]);
  assert.deepEqual([salas[0].acervo.vistas, salas[0].acervo.ineditas, salas[0].acervo.palavras.length, salas[0].estado.vitorias], [{ a: 9, b: 6 }, true, 1, { Sapo: 3 }]);
  assert.deepEqual(salas[1].acervo.vistas, { c: 7 });
  assert.deepEqual(antigas, ['DDDD', 'AAAA']);
  const { base } = await abrir(t, pasta);
  const lista = async (cookie) => (await (await fetch(`${base}/api/salas`, { headers: { cookie } })).json()).map((s) => s.codigo);
  assert.deepEqual([await lista('salas=AAAA.BBBB'), await lista('salas=AAAA'), await lista('salas=CCCC')], [['BBBB'], ['BBBB'], ['CCCC']]);
});
