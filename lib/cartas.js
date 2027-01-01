// Lê as cartas de dados/cartas-*.txt.
// Formato: "# categoria | Resposta | nível" e, abaixo, 16 pistas, uma por linha.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const CATEGORIAS = ['pessoa', 'lugar', 'animal', 'comida', 'objeto', 'natureza', 'tradicao', 'ano', 'digital'];
export const NIVEIS = ['fácil', 'médio', 'difícil'];
export const PISTAS = 16;

export function lerCartas(texto) {
  return texto.trim().split(/\n\s*\n/).map((bloco) => {
    const [cabecalho, ...pistas] = bloco.split('\n').map((l) => l.trim());
    const [categoria, resposta, nivel] = cabecalho.replace(/^#\s*/, '').split(' | ');
    if (!CATEGORIAS.includes(categoria) || !resposta || !NIVEIS.includes(nivel) || pistas.length !== PISTAS) {
      throw new Error(`Carta inválida: ${cabecalho} (${pistas.length} pistas)`);
    }
    return { id: `${categoria}:${resposta}`, categoria, resposta, nivel, pistas };
  });
}

export function carregarCartas(pasta) {
  return readdirSync(pasta)
    .filter((f) => /^cartas-.*\.txt$/.test(f))
    .sort()
    .flatMap((f) => {
      const cartas = lerCartas(readFileSync(join(pasta, f), 'utf8'));
      // As dos modos temáticos têm id próprio, porque uma resposta pode existir também no baralho comum.
      const modo = f.match(/^cartas-(rio|exercito)-/)?.[1];
      return modo ? cartas.map((c) => ({ ...c, id: `${modo}:${c.id}`, modo })) : cartas;
    });
}
