// Lê as palavras de dados/traco-secreto. O valor da palavra é o nível: fácil 1, média 2 e difícil 3.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const VALORES = { 'fácil': 1, 'média': 2, 'difícil': 3 };

function linhas(texto) {
  return texto.split('\n').map((l) => l.trim()).filter(Boolean);
}

export function lerPalavras(texto) {
  let tema = '';
  return linhas(texto).flatMap((linha) => {
    if (linha.startsWith('#')) { tema = linha.replace(/^#\s*/, ''); return []; }
    const [nivel, lista] = linha.split(': ');
    if (!VALORES[nivel] || !lista || !tema) throw new Error(`Linha de palavras inválida: ${linha}`);
    return lista.split(', ').map((texto) => ({ texto, valor: VALORES[nivel], tema }));
  });
}

export function lerDuplas(texto) {
  return linhas(texto).filter((l) => !l.startsWith('#')).map((linha) => {
    const [nivel, resto = ''] = linha.split(': ');
    const partes = resto.split(' | ');
    if (!VALORES[nivel] || partes.length !== 3) throw new Error(`Linha de dupla inválida: ${linha}`);
    return { texto: partes[2], metades: partes.slice(0, 2), valor: VALORES[nivel] };
  });
}

export const carregarPalavras = (pasta) => ({
  palavras: lerPalavras(readFileSync(join(pasta, 'palavras.txt'), 'utf8')),
  duplas: lerDuplas(readFileSync(join(pasta, 'duplas.txt'), 'utf8')),
});
