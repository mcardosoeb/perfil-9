// Regras do Sorteio, sem servidor: cada nome sai uma vez só; quando todos saíram, dá para recomeçar com os mesmos.
export const MAX_NOMES = 120, MAX_LETRAS = 40;

export class ErroSorteio extends Error { status = 422; }

const igual = (nome) => nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const limpar = (nome) => nome.replace(/\s+/g, ' ').trim();

// nomes: [{ id, nome }]; saiu: ids na ordem em que saíram.
export const novaSala = (codigo, nome) => ({ codigo, nome: nome || 'Sorteio', rev: 0, proximo: 1, nomes: [], saiu: [] });
export const noBalde = (e) => e.nomes.filter((n) => !e.saiu.includes(n.id));

// sorteio(n) devolve um inteiro de 0 a n - 1.
export function aplicar(e, acao, sorteio) {
  const novo = (mudou) => ({ ...e, ...mudou, rev: e.rev + 1 });
  // Toque duplo, ou dois celulares ao mesmo tempo: não vale duas vezes.
  if (['sortear', 'recomecar', 'apagarTudo'].includes(acao.tipo) && acao.rev !== e.rev) throw new ErroSorteio('O sorteio já mudou. Confira e toque de novo.');

  if (acao.tipo === 'adicionar') {
    if (typeof acao.texto !== 'string') throw new ErroSorteio('Escreva um nome.');
    const pedidos = acao.texto.split(/[\n,;]+/).map(limpar).filter(Boolean);
    if (!pedidos.length) throw new ErroSorteio('Escreva um nome.');
    // Nunca encurtar sozinho: duas pessoas virariam a mesma, e uma ficaria fora do sorteio sem ninguém notar.
    const longo = pedidos.find((n) => Array.from(n).length > MAX_LETRAS);
    if (longo) throw new ErroSorteio(`Use até ${MAX_LETRAS} letras em cada nome, um por linha. Encurte: ${Array.from(longo).slice(0, MAX_LETRAS).join('')}...`);
    const ja = new Set(e.nomes.map((n) => igual(n.nome))), entram = [], repetidos = [];
    for (const nome of pedidos) {
      if (ja.has(igual(nome))) { repetidos.push(nome); continue; }
      ja.add(igual(nome));
      entram.push({ id: e.proximo + entram.length, nome });
    }
    if (!entram.length) throw new ErroSorteio(repetidos.length === 1 ? `${repetidos[0]} já está na lista. Para outra pessoa, ponha o sobrenome.` : 'Esses nomes já estão na lista.');
    if (e.nomes.length + entram.length > MAX_NOMES) throw new ErroSorteio(`Cabem até ${MAX_NOMES} nomes no balde.`);
    return { estado: novo({ nomes: [...e.nomes, ...entram], proximo: e.proximo + entram.length }), repetidos };
  }
  if (acao.tipo === 'remover') {
    if (e.saiu.includes(acao.id)) throw new ErroSorteio('Esse nome já saiu.');
    if (!e.nomes.some((n) => n.id === acao.id)) return { estado: e };
    return { estado: novo({ nomes: e.nomes.filter((n) => n.id !== acao.id) }) };
  }
  if (acao.tipo === 'sortear') {
    const balde = noBalde(e);
    if (!balde.length) throw new ErroSorteio(e.nomes.length ? 'Todos os nomes já saíram.' : 'Ponha os nomes no balde primeiro.');
    return { estado: novo({ saiu: [...e.saiu, balde[sorteio(balde.length)].id] }) };
  }
  if (acao.tipo === 'recomecar') return { estado: novo({ saiu: [] }) };
  if (acao.tipo === 'apagarTudo') return { estado: novo({ nomes: [], saiu: [] }) };
  throw new ErroSorteio('Ação inválida.');
}
