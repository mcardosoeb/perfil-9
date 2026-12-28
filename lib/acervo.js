// O acervo é a memória do aplicativo, comum a todas as mesas: quando cada carta apareceu e as
// palavras que cada personagem cadastrou. Fechar o jogo ou abrir outra mesa não mexe nele.
export const DESCANSO = 7 * 24 * 60 * 60_000; // uma carta que apareceu só volta depois disso
export const MAX_GUARDADAS = 100; // palavras de cada personagem

export const novoAcervo = () => ({ vistas: {}, palavras: [], ineditas: false }); // vistas: chave da resposta -> quando apareceu
// ineditas: só saem as que nunca apareceram. Vale para todas as mesas, como o resto do acervo.

// Pela resposta, e não pelo id: a carta do baralho e a palavra de um jogador com a mesma resposta descansam juntas.
export const chave = (resposta) => resposta.normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
export const vistaEm = (acervo, carta) => acervo.vistas[chave(carta.resposta)] ?? 0;
export const voltaEm = (acervo, carta, agora) => {
  const vista = vistaEm(acervo, carta);
  return vista && agora - vista < DESCANSO ? vista + DESCANSO : null;
};
export const podeSair = (acervo, carta, agora) => (acervo.ineditas ? !vistaEm(acervo, carta) : !voltaEm(acervo, carta, agora));
export const marcarVista = (acervo, carta, agora) => { acervo.vistas[chave(carta.resposta)] = agora; };

export const palavrasDe = (acervo, cor) => acervo.palavras.filter((p) => p.cor === cor);
export const prontasDe = (acervo, cor, agora) => palavrasDe(acervo, cor).filter((p) => podeSair(acervo, p, agora));
export const guardarNoAcervo = (acervo, cor, { resposta, categoria, pistas }) => {
  acervo.palavras.push({ id: `palavra:${chave(resposta)}`, cor, resposta, categoria, pistas });
};

// Mesas da versão em que tudo ficava dentro delas: as palavras e as cartas já usadas vêm para o acervo.
export function importarMesas(mesas, cartas) {
  const acervo = novoAcervo();
  for (const { estado: e, em } of mesas) {
    const cor = (id) => e.jogadores.find((j) => j.id === id)?.cor;
    for (const p of e.palavras ?? []) {
      if (cor(p.dono) && !acervo.palavras.some((q) => chave(q.resposta) === chave(p.resposta))) guardarNoAcervo(acervo, cor(p.dono), p);
    }
    for (const c of [...cartas, ...(e.palavras ?? [])]) {
      if (e.usadas?.includes(c.id)) marcarVista(acervo, c, Math.max(em, vistaEm(acervo, c)));
    }
  }
  return acervo;
}
