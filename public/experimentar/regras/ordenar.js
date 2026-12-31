// Placar do maior para o menor.
export const ordenar = (valores, texto = String) => valores.map((valor, j) => ({ j, valor: texto(valor), v: valor })).sort((a, b) => b.v - a.v);
