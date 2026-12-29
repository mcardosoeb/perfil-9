// Salas do Traço Secreto: um arquivo por sala em DATA_DIR/traco-secreto, separado das salas do CARDOSO 9.
import { mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CASA, sortearCodigo } from '../codigo.js';
import { completar, DESCANSO, folhasEmUso } from './jogo.js';

const SEM_USO = 2 * 24 * 60 * 60_000; // só sai a sala em que ninguém nunca entrou para jogar; a TV cria uma sozinha, então sobram muitas

export function abrirArmazem(pasta, codigoDaCasa) {
  const salas = new Map(); // código -> { estado, desenhos: { folha: [traços] }, vistas: { palavra: quando saiu }, em, casa? } (casa: a sala da família do dono)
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
    salas.set(estado.codigo, { ...antes, estado, desenhos, vistas, em: agora });
    marcar(estado.codigo);
  }
  // Até a 1.28 a Casa tinha o código CASA e aparecia para todo visitante: ganha um código sorteado, como as outras.
  // Se ela já ganhou o seu, um CASA antigo que sobrou no disco é ignorado, para não nascer uma segunda Casa.
  if ([...salas.values()].some((s) => s.casa)) salas.delete(CASA);
  const aberta = salas.get(CASA);
  if (aberta) {
    const codigo = codigoDaCasa && !salas.has(codigoDaCasa) ? codigoDaCasa : sortearCodigo((c) => salas.has(c)); // de preferência o mesmo do CARDOSO 9
    salas.set(codigo, { ...aberta, estado: { ...aberta.estado, codigo, historico: [], rev: aberta.estado.rev + 1 }, casa: true });
    salas.delete(CASA);
    marcar(codigo);
    gravarAgora();
    if (!mudaram.has(codigo)) renameSync(arquivo(CASA), `${arquivo(CASA)}.antes-da-1.29`);
  }

  return {
    salas, guardar, marcar, gravarAgora,
    casa: () => [...salas.values()].find((s) => s.casa)?.estado.codigo ?? null,
    limpar(emUso) {
      for (const [codigo, { estado, vistas, em, casa }] of salas) {
        if (casa || emUso(codigo) || estado.jogadores.length || Object.keys(vistas).length || Date.now() - em < SEM_USO) continue;
        salas.delete(codigo);
        mudaram.delete(codigo);
        try { unlinkSync(arquivo(codigo)); } catch { /* ainda não tinha arquivo */ }
      }
    },
  };
}
