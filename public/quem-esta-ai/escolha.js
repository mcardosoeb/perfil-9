// Que figuras saem em cada partida. É um jogo de memória: o que a criança errou volta antes, e o que ela já sabe volta de vez em quando.
export const POR_PARTIDA = 8;

const embaralhar = (lista, sorteio) => {
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(sorteio() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
};

// registro: id -> { certo: acertou da última vez?, em: quando saiu }
export function escolher(ids, registro, { quantas = POR_PARTIDA, sorteio = Math.random } = {}) {
  const todos = embaralhar(ids, sorteio);
  const errados = todos.filter((id) => registro[id] && !registro[id].certo);
  const novos = todos.filter((id) => !registro[id]);
  const sabidos = todos.filter((id) => registro[id]?.certo).sort((a, b) => registro[a].em - registro[b].em);
  const total = Math.min(quantas, todos.length);
  const mao = errados.slice(0, Math.ceil(total / 2));
  mao.push(...sabidos.slice(0, Math.floor(total / 4)));
  for (const id of [...novos, ...sabidos, ...errados]) if (mao.length < total && !mao.includes(id)) mao.push(id);
  return embaralhar(mao, sorteio);
}

// Errou: a figura volta uma vez, três jogadas depois, para ela tentar lembrar.
export function repetir(fila, posicao, id) {
  if (fila.indexOf(id) !== posicao) return fila;
  const nova = [...fila];
  nova.splice(Math.min(posicao + 4, nova.length), 0, id);
  return nova;
}
