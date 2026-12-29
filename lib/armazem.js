// Guarda as salas em memória e em JSON, gravado de forma atômica, para sobreviver a reinícios.
// Cada sala tem a partida (estado) e a memória das suas cartas (acervo). Elas não vencem.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { importarMesas, novoAcervo } from './acervo.js';
import { categoriaDaPalavra } from '../public/js/pistas.js';
import { completar, novaSala } from './jogo.js';

export const CASA = 'CASA'; // a sala da família, que sempre existe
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

export function abrirArmazem(pasta, cartas) {
  const salas = new Map(); // código -> { estado, acervo, em }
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
    salas.set(CASA, juntarNaCasa(mesas.map((s) => arrumar(s, acervo)), acervo));
    if (mesas.length) console.log(`Sala Casa criada com ${mesas.length} mesas: ${Object.keys(acervo.vistas).length} cartas já saíram, ${acervo.palavras.length} palavras guardadas.`);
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
  if (!guardado) gravarAgora();

  return {
    salas, gravarAgora,
    buscar: (codigo) => salas.get(antigas.has(codigo) ? CASA : codigo),
    existe: (codigo) => salas.has(codigo) || antigas.has(codigo),
    guardar(estado) {
      salas.set(estado.codigo, { estado, acervo: salas.get(estado.codigo)?.acervo ?? novoAcervo(), em: Date.now() });
      agendar();
    },
    limpar(emUso) {
      for (const [codigo, { estado, acervo, em }] of salas) {
        const semUso = !estado.jogadores.length && !Object.keys(acervo.vistas).length && !acervo.palavras.length && Date.now() - em > SEM_USO;
        if (semUso && codigo !== CASA && !emUso(codigo)) { salas.delete(codigo); agendar(); }
      }
    },
  };
}
