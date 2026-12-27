// Guarda as mesas em memória e num JSON, gravado de forma atômica, para sobreviver a reinícios.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { completar } from './jogo.js';

const VALIDADE = 7 * 24 * 60 * 60_000;

export function abrirArmazem(pasta, cartas) {
  const salas = new Map(); // código -> { estado, em }
  const arquivo = join(pasta, 'mesas.json');
  mkdirSync(pasta, { recursive: true });
  try {
    for (const s of JSON.parse(readFileSync(arquivo, 'utf8'))) salas.set(s.estado.codigo, { ...s, estado: completar(s.estado, { cartas, sorteio: Math.random }) });
  } catch (erro) {
    if (erro.code !== 'ENOENT') {
      console.error('Não consegui ler as mesas guardadas:', erro.message);
      try { renameSync(arquivo, `${arquivo}.ruim`); } catch { /* segue sem elas */ }
    }
  }

  let espera = null;
  function gravarAgora() {
    clearTimeout(espera);
    espera = null;
    try {
      writeFileSync(`${arquivo}.tmp`, JSON.stringify([...salas.values()]));
      renameSync(`${arquivo}.tmp`, arquivo);
    } catch (erro) { console.error('Não consegui gravar as mesas:', erro.message); }
  }
  const agendar = () => { espera ??= setTimeout(gravarAgora, 500); };

  return {
    salas,
    gravarAgora,
    guardar(estado) { salas.set(estado.codigo, { estado, em: Date.now() }); agendar(); },
    limpar(emUso) {
      for (const [codigo, s] of salas) {
        const vazia = !s.estado.jogadores.length && Date.now() - s.em > 24 * 60 * 60_000;
        if ((vazia || Date.now() - s.em > VALIDADE) && !emUso(codigo)) { salas.delete(codigo); agendar(); }
      }
    },
  };
}
