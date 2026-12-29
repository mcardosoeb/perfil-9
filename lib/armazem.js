// Guarda as salas em memória e em JSON, gravado de forma atômica, para sobreviver a reinícios.
// Cada sala tem a partida (estado) e a memória das suas cartas (acervo). Elas não vencem.
import { copyFileSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { importarMesas, novoAcervo } from './acervo.js';
import { categoriaDaPalavra } from '../public/js/pistas.js';
import { completar, novaSala } from './jogo.js';
import { CASA, sortearCodigo } from './codigo.js';

const SEM_USO = 30 * 24 * 60 * 60_000; // só sai a sala em que ninguém nunca entrou para jogar

// Do tempo em que o acervo era um só: tudo vira a sala Casa, com a última partida e as vitórias somadas.
function juntarNaCasa(mesas, acervo) {
  const ultima = mesas.filter((s) => s.estado.jogadores.length).sort((a, b) => b.em - a.em)[0];
  const estado = ultima?.estado ?? novaSala(CASA);
  const vitorias = {};
  for (const s of mesas) for (const [nome, n] of Object.entries(s.estado.vitorias)) vitorias[nome] = (vitorias[nome] ?? 0) + n;
  // O histórico do desfazer guarda o código antigo: recomeça vazio.
  Object.assign(estado, { codigo: CASA, nome: 'Casa', vitorias, historico: [], rev: estado.rev + 1 });
  return { estado, acervo, em: ultima?.em ?? Date.now() };
}

// As cartas que o dono viu em outras salas dele entram na memória da Casa. As outras salas não mudam.
// Repetir não faz diferença: só liga Somente inéditas quando entra carta nova, para respeitar quem desligar depois.
function juntarVistas(casa, outras) {
  const vistas = { ...casa.acervo.vistas };
  for (const { acervo } of outras) for (const [carta, quando] of Object.entries(acervo.vistas)) vistas[carta] = Math.max(quando, vistas[carta] ?? 0);
  const novas = Object.keys(vistas).length - Object.keys(casa.acervo.vistas).length;
  casa.acervo = { ...casa.acervo, vistas, ineditas: casa.acervo.ineditas || novas > 0 };
  return novas;
}

// novaCasa: código da sala que passa a ser a do dono, com a memória da Casa. O código da antiga leva a ela.
// juntar: códigos separados por vírgula. Vêm da variável JUNTAR_NA_CASA, nunca do repositório, que é público.
export function abrirArmazem(pasta, cartas, juntar = '', novaCasa = '') {
  const salas = new Map(); // código -> { estado, acervo, em, casa? } (casa: a sala da família do dono)
  const antigas = new Set(); // códigos de mesas que viraram a sala Casa
  const arquivo = join(pasta, 'salas.json');
  mkdirSync(pasta, { recursive: true });
  // Arquivo estragado: guarda uma cópia e segue sem ele.
  const lido = (caminho) => {
    try { return JSON.parse(readFileSync(caminho, 'utf8')); } catch (erro) {
      if (erro.code === 'ENOENT') return null;
      console.error(`Não consegui ler ${caminho}:`, erro.message);
      try { renameSync(caminho, `${caminho}.ruim`); } catch { /* segue sem ele */ }
      return null;
    }
  };
  const arrumar = (s, acervo) => {
    for (const p of acervo.palavras) if (p.categoria === 'coisa') p.categoria = categoriaDaPalavra(p); // a categoria "coisa" acabou
    return { ...s, acervo, estado: completar(s.estado, { cartas, acervo, sorteio: Math.random }) };
  };

  const guardado = lido(arquivo);
  if (guardado) {
    for (const s of guardado.salas) salas.set(s.estado.codigo, arrumar(s, { ...novoAcervo(), ...s.acervo }));
    for (const codigo of guardado.antigas) antigas.add(codigo);
  } else {
    // mesas.json e acervo.json, das versões até a 1.13, ficam na pasta como cópia de segurança.
    const mesas = lido(join(pasta, 'mesas.json')) ?? [];
    for (const s of mesas) antigas.add(s.estado.codigo);
    antigas.delete(CASA);
    const acervo = { ...novoAcervo(), ...(lido(join(pasta, 'acervo.json')) ?? importarMesas(mesas, cartas)) };
    if (mesas.length) salas.set(CASA, juntarNaCasa(mesas.map((s) => arrumar(s, acervo)), acervo));
    if (mesas.length) console.log(`Sala Casa criada com ${mesas.length} mesas: ${Object.keys(acervo.vistas).length} cartas já saíram, ${acervo.palavras.length} palavras guardadas.`);
  }

  // Até a 1.28 a Casa tinha o código CASA e aparecia para todo visitante: ganha um código sorteado, como as outras.
  // Se ela já ganhou o seu, um CASA antigo que sobrou no disco é ignorado, para não nascer uma segunda Casa.
  if ([...salas.values()].some((s) => s.casa)) salas.delete(CASA);
  const aberta = salas.get(CASA);
  if (aberta) {
    if (guardado) copyFileSync(arquivo, `${arquivo}.antes-da-1.29`);
    const codigo = sortearCodigo((c) => salas.has(c) || antigas.has(c));
    // O histórico do desfazer guarda o código antigo: recomeça vazio.
    salas.set(codigo, { ...aberta, estado: { ...aberta.estado, codigo, historico: [], rev: aberta.estado.rev + 1 }, casa: true });
    salas.delete(CASA);
  }
  const casa = () => [...salas.values()].find((s) => s.casa)?.estado.codigo ?? null;

  const velha = salas.get(casa()), nova = salas.get(novaCasa.trim());
  const mudou = velha && nova && velha !== nova;
  if (mudou) {
    copyFileSync(arquivo, `${arquivo}.antes-de-mudar-a-casa`);
    juntarVistas(nova, [velha]);
    nova.acervo.palavras.push(...velha.acervo.palavras.filter((p) => !nova.acervo.palavras.some((q) => q.id === p.id)));
    const vitorias = { ...velha.estado.vitorias };
    for (const [nome, n] of Object.entries(nova.estado.vitorias)) vitorias[nome] = (vitorias[nome] ?? 0) + n;
    nova.estado = { ...nova.estado, vitorias, historico: [], rev: nova.estado.rev + 1 };
    nova.casa = true;
    antigas.add(velha.estado.codigo);
    salas.delete(velha.estado.codigo);
    console.log(`A Casa mudou de sala, com ${Object.keys(nova.acervo.vistas).length} cartas vistas.`);
  }

  const daCasa = salas.get(casa());
  const renomear = daCasa?.estado.nome === 'Casa';
  if (renomear) daCasa.estado = { ...daCasa.estado, nome: 'Casa Cardoso', historico: [], rev: daCasa.estado.rev + 1 };
  const outras = juntar.split(',').map((c) => salas.get(c.trim())).filter((s) => s && s !== daCasa);
  const juntou = daCasa && outras.length > 0;
  if (juntou) {
    copyFileSync(arquivo, `${arquivo}.antes-de-juntar`);
    const novas = juntarVistas(daCasa, outras);
    console.log(`Casa: ${outras.length} salas juntadas, ${novas} cartas novas na memória, ${Object.keys(daCasa.acervo.vistas).length} no total.`);
  }

  let espera = null;
  function gravarAgora() {
    clearTimeout(espera);
    espera = null;
    try {
      writeFileSync(`${arquivo}.tmp`, JSON.stringify({ salas: [...salas.values()], antigas: [...antigas] }));
      renameSync(`${arquivo}.tmp`, arquivo);
    } catch (erro) { console.error(`Não consegui gravar ${arquivo}:`, erro.message); }
  }
  const agendar = () => { espera ??= setTimeout(gravarAgora, 500); };
  if (!guardado || aberta || mudou || renomear || juntou) gravarAgora();

  return {
    salas, gravarAgora, casa,
    buscar: (codigo) => salas.get(antigas.has(codigo) ? casa() : codigo),
    existe: (codigo) => salas.has(codigo) || antigas.has(codigo),
    guardar(estado) {
      salas.set(estado.codigo, { acervo: novoAcervo(), ...salas.get(estado.codigo), estado, em: Date.now() });
      agendar();
    },
    limpar(emUso) {
      for (const [codigo, { estado, acervo, em, casa: daCasa }] of salas) {
        const semUso = !estado.jogadores.length && !Object.keys(acervo.vistas).length && !acervo.palavras.length && Date.now() - em > SEM_USO;
        if (semUso && !daCasa && !emUso(codigo)) { salas.delete(codigo); agendar(); }
      }
    },
  };
}
