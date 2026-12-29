// Salas do Traço Secreto: um arquivo por sala em DATA_DIR/traco-secreto, separado das salas do CARDOSO 9.
import { mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { completar, DESCANSO, folhasEmUso, novaSala } from './jogo.js';

export const CASA = 'CASA'; // a sala da família, que sempre existe
const SEM_USO = 30 * 24 * 60 * 60_000; // só sai a sala em que ninguém nunca entrou para jogar

export function abrirArmazem(pasta) {
  const salas = new Map(); // código -> { estado, desenhos: { folha: [traços] }, vistas: { palavra: quando saiu }, em }
  const mudaram = new Set();
  const arquivo = (codigo) => join(pasta, `${codigo}.json`);
  mkdirSync(pasta, { recursive: true });
  for (const nome of readdirSync(pasta).filter((f) => /^[A-Z]{4}\.json$/.test(f))) {
    try {
      const sala = JSON.parse(readFileSync(join(pasta, nome), 'utf8'));
      salas.set(sala.estado.codigo, { ...sala, estado: completar(sala.estado) });
    } catch (erro) {
      console.error(`Não consegui ler ${nome} do Traço Secreto:`, erro.message);
      try { renameSync(join(pasta, nome), join(pasta, `${nome}.ruim`)); } catch { /* segue sem ela */ }
    }
  }

  let espera = null;
  function gravarAgora() {
    clearTimeout(espera);
    espera = null;
    for (const codigo of mudaram) {
      try {
        writeFileSync(`${arquivo(codigo)}.tmp`, JSON.stringify(salas.get(codigo)));
        renameSync(`${arquivo(codigo)}.tmp`, arquivo(codigo));
        mudaram.delete(codigo);
      } catch (erro) { console.error(`Não consegui gravar a sala ${codigo} do Traço Secreto:`, erro.message); }
    }
  }
  function marcar(codigo) { mudaram.add(codigo); espera ??= setTimeout(gravarAgora, 500); }

  function guardar(estado) {
    const antes = salas.get(estado.codigo), emUso = folhasEmUso(estado), agora = Date.now();
    const desenhos = Object.fromEntries(Object.entries(antes?.desenhos ?? {}).filter(([folha]) => emUso.has(Number(folha))));
    const vistas = antes?.vistas ?? {};
    for (const [texto, quando] of Object.entries(vistas)) if (agora - quando >= DESCANSO) delete vistas[texto];
    salas.set(estado.codigo, { estado, desenhos, vistas, em: agora });
    marcar(estado.codigo);
  }
  if (!salas.has(CASA)) guardar(novaSala(CASA, 'Casa'));

  return {
    salas, guardar, marcar, gravarAgora,
    limpar(emUso) {
      for (const [codigo, { estado, vistas, em }] of salas) {
        if (codigo === CASA || emUso(codigo) || estado.jogadores.length || Object.keys(vistas).length || Date.now() - em < SEM_USO) continue;
        salas.delete(codigo);
        mudaram.delete(codigo);
        try { unlinkSync(arquivo(codigo)); } catch { /* ainda não tinha arquivo */ }
      }
    },
  };
}
