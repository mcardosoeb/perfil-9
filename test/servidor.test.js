import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { criarServidor } from '../server.js';
import { chave, novoAcervo } from '../lib/acervo.js';
import { carregarCartas } from '../lib/cartas.js';
import { aplicar, novaSala } from '../lib/jogo.js';

const abrir = async (pastaDados) => {
  const s = criarServidor({ pastaDados });
  await new Promise((r) => s.listen(0, r));
  const base = `http://localhost:${s.address().port}`;
  const post = (rota, corpo = {}) => fetch(base + rota, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
  return { s, base, post };
};

test('cria mesa, conecta os dois aparelhos, recusa toque duplo e guarda a partida', async () => {
  const pasta = mkdtempSync(join(tmpdir(), 'pista-'));
  let { s, base, post } = await abrir(pasta);
  const { codigo } = await (await post('/api/salas')).json();
  assert.match(codigo, /^[A-Z]{4}$/);

  const fluxo = await fetch(`${base}/api/salas/${codigo}/eventos?papel=tabuleiro`);
  const leitor = fluxo.body.getReader();
  let recebido = '';
  const esperar = async (trecho) => { while (!recebido.includes(trecho)) recebido += new TextDecoder().decode((await leitor.read()).value); };
  await esperar('"fase":"cadastro"');

  const rota = `/api/salas/${codigo}/acao`;
  assert.equal((await post(rota, { tipo: 'adicionarJogador', cor: 'vermelho', rev: 0 })).status, 200);
  await esperar('"nome":"Arara"');
  assert.equal((await post(rota, { tipo: 'adicionarJogador', cor: 'azul', rev: 0 })).status, 409);
  assert.equal((await post(rota, { tipo: 'iniciar', rev: 1 })).status, 422);
  assert.equal((await post(rota, { tipo: '__proto__', rev: 1 })).status, 422);

  const qr = await (await fetch(`${base}/api/salas/${codigo}/qr`)).text();
  assert.match(qr, /<svg/);
  assert.equal((await fetch(`${base}/api/salas/ZZZZ`)).status, 404);
  await leitor.cancel();
  s.encerrar();

  ({ s, base } = await abrir(pasta));
  assert.equal((await fetch(`${base}/api/salas/${codigo}`)).status, 200);
  s.encerrar();
});

test('a raiz é a escolha do jogo, os links do CARDOSO 9 continuam e nada sai de fora da pasta pública', async () => {
  const { s, base } = await abrir(mkdtempSync(join(tmpdir(), 'pista-')));
  const pagina = async (c) => (await fetch(base + c)).text();
  assert.match(await pagina('/'), /href="\/cardoso-9"/);
  for (const c of ['/um-celular', '/traco-secreto/um-celular']) assert.equal((await fetch(base + c)).status, 200);
  for (const c of ['/cardoso-9', '/tabuleiro', '/cartas?mesa=CASA']) assert.match(await pagina(c), /id="app"/);
  for (const c of ['/dados/cartas-1.txt', '/..%2fserver.js', '/..%2f..%2fetc/passwd']) assert.equal((await fetch(base + c)).status, 404);
  assert.equal((await fetch(`${base}/saude`)).status, 200);
  s.encerrar();
});

test('cada sala guarda as suas cartas e palavras, e tudo sobrevive ao reinício', async () => {
  const pasta = mkdtempSync(join(tmpdir(), 'pista-'));
  let { s, base, post } = await abrir(pasta);
  const agir = async (codigo, ...acoes) => { for (const [tipo, extra, rev] of acoes) assert.equal((await post(`/api/salas/${codigo}/acao`, { tipo, ...extra, rev })).status, 200); };
  const palavras = async (codigo) => (await fetch(`${base}/api/salas/${codigo}/palavras?jogador=1`)).json();
  const ver = async (codigo) => (await fetch(`${base}/api/salas/${codigo}`)).json();
  const criada = await post('/api/salas', { nome: '  Praia   de Itapoá ' });
  const { codigo } = await criada.json(), pistas = Array.from({ length: 16 }, (_, i) => `Pista ${i}`);
  await agir(codigo, ['adicionarJogador', { cor: 'roxo' }, 0], ['guardarPalavra', { jogador: 1, resposta: 'Zabumba', categoria: 'objeto', pistas }, 1],
    ['adicionarJogador', { cor: 'azul' }, 2], ['iniciar', {}, 3], ['abrirCarta', {}, 4]);
  const { codigo: outra } = await (await post('/api/salas', { nome: 'Outra família' })).json();
  await agir(outra, ['adicionarJogador', { cor: 'roxo' }, 0]);
  assert.deepEqual(await palavras(outra), []);
  s.encerrar();

  ({ s, base, post } = await abrir(pasta));
  const sala = await ver(codigo);
  assert.deepEqual([sala.nome, sala.emJogo, sala.rodada, sala.descansando], ['Praia de Itapoá', true, 1, 1]);
  assert.equal((await ver(outra)).descansando, 0);
  // O aparelho que entrou na sala a encontra na lista; os outros não veem nenhuma.
  const cookie = criada.headers.get('set-cookie').split(';')[0];
  const lista = async (headers) => (await (await fetch(`${base}/api/salas`, { headers })).json()).map((x) => x.codigo).sort();
  assert.deepEqual(await lista({ cookie }), [codigo]);
  assert.deepEqual(await lista({}), []);
  await agir(codigo, ['novoJogo', {}, 5]);
  const [p] = await palavras(codigo);
  assert.equal(p.resposta, 'Zabumba');
  assert.ok(p.volta > Date.now() + 59 * 24 * 3_600_000);
  s.encerrar();
});

test('as mesas antigas viram a sala Casa, com a partida, as vitórias e o tempo de cada carta', async () => {
  const pasta = mkdtempSync(join(tmpdir(), 'pista-')), cartas = carregarCartas('dados'), agora = Date.now();
  const acervo = { ...novoAcervo(), ineditas: true, vistas: { [chave(cartas[0].resposta)]: agora - 5_000, [chave(cartas[1].resposta)]: agora - 9_000 } };
  const mesa = (codigo, vitorias, em, ...tipos) => {
    const cores = ['roxo', 'azul'].map((cor) => ({ tipo: 'adicionarJogador', cor }));
    const estado = [...cores, ...tipos.map((tipo) => ({ tipo }))].reduce((e, a) => aplicar(e, a, { cartas, sorteio: Math.random }), novaSala(codigo));
    delete estado.nome; // as versões antigas não tinham nome
    return { estado: { ...estado, vitorias }, em };
  };
  const mesas = [mesa('ABCD', { Sapo: 2 }, agora - 9_000), mesa('EFGH', { Sapo: 1, Luke: 1 }, agora - 1_000, 'iniciar', 'abrirCarta', 'pularCarta'), { estado: novaSala('JKLM'), em: agora }];
  writeFileSync(join(pasta, 'mesas.json'), JSON.stringify(mesas));
  writeFileSync(join(pasta, 'acervo.json'), JSON.stringify(acervo));
  let casa;
  for (let vez = 0; vez < 2; vez++) { // na segunda, já lê salas.json
    const { s, base } = await abrir(pasta);
    casa ??= JSON.parse(readFileSync(join(pasta, 'salas.json'), 'utf8')).salas[0].estado.codigo;
    assert.notEqual(casa, 'CASA');
    for (const codigo of [casa, 'ABCD', 'EFGH', 'JKLM']) {
      const sala = await (await fetch(`${base}/api/salas/${codigo}`)).json();
      assert.deepEqual([sala.codigo, sala.nome, sala.emJogo, sala.descansando], [casa, 'Casa Cardoso', true, 2]);
    }
    s.encerrar();
    const { salas } = JSON.parse(readFileSync(join(pasta, 'salas.json'), 'utf8'));
    assert.equal(salas.length, 1);
    assert.deepEqual(salas[0].acervo, acervo);
    assert.equal(salas[0].estado.carta, mesas[1].estado.carta);
    assert.deepEqual(salas[0].estado.vitorias, { Sapo: 3, Luke: 1 });
  }
  assert.ok(existsSync(join(pasta, 'mesas.json'))); // a cópia de segurança fica
});

test('a entrada pede os arquivos no endereço da versão, e eles abrem com o que importam', async () => {
  const { s, base } = await abrir(mkdtempSync(join(tmpdir(), 'pista-')));
  const pagina = await (await fetch(`${base}/cardoso-9`)).text();
  const enderecos = [...pagina.matchAll(/(?:href|src)="(\/v[^"]+)"/g)].map((m) => m[1]);
  assert.ok(enderecos.some((e) => /^\/v\d+\.\d+\.\d+\/js\/app\.js$/.test(e)));
  const prefixo = enderecos[0].match(/^\/v[^/]+/)[0];
  for (const e of [...enderecos, `${prefixo}/js/inicio.js`, `${prefixo}/sons/CREDITOS.txt`]) assert.equal((await fetch(base + e)).status, 200, e);
  assert.equal((await fetch(`${base}${prefixo}/server.js`)).status, 404);
  s.closeAllConnections(); s.close();
});
