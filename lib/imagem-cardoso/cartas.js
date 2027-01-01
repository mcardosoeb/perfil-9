// Lê as cartas de dados/imagem-cardoso. Cada categoria é uma coluna: a carta n junta o item n de cada uma.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LETRAS } from './regras.js';

export function lerCartas(texto) {
  const colunas = {};
  let atual = null;
  for (const linha of texto.split('\n').map((l) => l.trim())) {
    if (!linha || linha.startsWith('#')) continue;
    const letra = linha.match(/^\[([A-Z])\]/)?.[1];
    if (letra) atual = colunas[letra] = [];
    else if (atual) atual.push(...linha.split(', '));
    else throw new Error(`Linha de cartas sem categoria: ${linha}`);
  }
  const quantas = colunas[LETRAS[0]]?.length;
  for (const l of LETRAS) if (!colunas[l] || colunas[l].length !== quantas) throw new Error(`A categoria ${l} tem ${colunas[l]?.length ?? 0} itens, e a primeira tem ${quantas}.`);
  return Array.from({ length: quantas }, (_, i) => Object.fromEntries(LETRAS.map((l) => [l, colunas[l][i]])));
}

export const carregarCartas = (pasta) => lerCartas(readFileSync(join(pasta, 'cartas.txt'), 'utf8'));
