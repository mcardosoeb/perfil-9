// Narração política: qual fala combina com cada momento, e de quanto em quanto ela aparece. Só regras, sem som nem tela.
// Os arquivos ficam em public/sons/narracao.
export const FALAS = {
  acertou: ['parabens', 'parabenizar', 'acertou', 'parabens-ai', 'nunca-antes', 'picanha', 'mito'],
  acertouMuito: ['pib', 'nunca-antes', 'picanha', 'mito'],
  errou: ['equivocado', 'calma', 'programa-social', 'no-tocante', 'desgraca'],
  vez: ['tua-vez'],
  avancou: ['pib', 'mito'],
  recuou: ['calma', 'heranca', 'sistema', 'desgraca'],
  leitor: ['ninguem-pega'],
  abriu: ['pegaram'],
  vitoria: ['grande-dia', 'recontagem'],
};
// Chance de falar em cada momento. A cada momento calado ela sobe, para o silêncio não durar demais.
const CHANCE = { acertou: 0.4, acertouMuito: 0.5, errou: 0.2, vez: 0.45, avancou: 0.4, recuou: 0.4, leitor: 0.15, abriu: 0.15, vitoria: 1 };
const SOBE = 0.1, DESCANSO = 12_000;

export function criarNarrador(sorteio = Math.random) {
  // fala: ordem em que saiu pela última vez. As que não saíram começam embaralhadas, para a partida não abrir sempre com as mesmas.
  const tocou = new Map(Object.values(FALAS).flat().map((f) => [f, -sorteio()]));
  let calado = 0, ultima = -Infinity, ordem = 0;
  return {
    // Devolve o nome da fala, ou null quando é para ficar quieto.
    sortear(momento, agora) {
      if (momento !== 'vitoria') {
        if (agora - ultima < DESCANSO) return null;
        if (sorteio() >= CHANCE[momento] + calado * SOBE) { calado += 1; return null; }
      }
      // Sorteia entre as que não saem há mais tempo, para não repetir.
      const antigas = [...FALAS[momento]].sort((a, b) => tocou.get(a) - tocou.get(b)).slice(0, Math.ceil(FALAS[momento].length / 2));
      const qual = antigas[Math.floor(sorteio() * antigas.length)];
      tocou.set(qual, ++ordem);
      calado = 0;
      ultima = agora;
      return qual;
    },
  };
}
