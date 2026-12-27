// Lê as cartas de dados/cartas-*.txt.
// Formato: "# categoria | Resposta" e, abaixo, 12 pistas, uma por linha.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const CATEGORIAS = ['gente', 'lugar', 'objeto', 'natureza', 'sabor'];
export const PISTAS = 12;

export function lerCartas(texto) {
  return texto.trim().split(/\n\s*\n/).map((bloco) => {
    const [cabecalho, ...pistas] = bloco.split('\n').map((l) => l.trim());
    const [categoria, resposta] = cabecalho.replace(/^#\s*/, '').split(' | ');
    if (!CATEGORIAS.includes(categoria) || !resposta || pistas.length !== PISTAS) {
      throw new Error(`Carta inválida: ${cabecalho} (${pistas.length} pistas)`);
    }
    return { id: `${categoria}:${resposta}`, categoria, resposta, pistas };
  });
}

export function carregarCartas(pasta) {
  return readdirSync(pasta)
    .filter((f) => /^cartas-.*\.txt$/.test(f))
    .sort()
    .flatMap((f) => lerCartas(readFileSync(join(pasta, f), 'utf8')));
}
