// Peixes do Rio Paraná e o que mais vier na linha. fundo: de 0 (raso) a 1 (fundo). kg: do menor ao maior.
export const PESCA = {
  lambari: { nome: 'Lambari', fundo: [0, 0.45], kg: [0.1, 0.2], forca: 0.5, chance: 5 },
  piapara: { nome: 'Piapara', fundo: [0.1, 0.6], kg: [1, 4], forca: 0.8, chance: 5 },
  traira: { nome: 'Traíra', fundo: [0, 0.5], kg: [1, 3], forca: 0.9, chance: 4 },
  pacu: { nome: 'Pacu', fundo: [0.3, 0.8], kg: [3, 9], forca: 1.05, chance: 4 },
  dourado: { nome: 'Dourado', fundo: [0.4, 1], kg: [5, 16], forca: 1.3, chance: 3 },
  pintado: { nome: 'Pintado', fundo: [0.6, 1], kg: [8, 28], forca: 1.4, chance: 2.5 },
  jau: { nome: 'Jaú', fundo: [0.8, 1], kg: [20, 60], forca: 1.65, chance: 1.5 },
  bota: { nome: 'Bota velha', fundo: [0.2, 1], kg: [0, 0], forca: 0.4, chance: 1.6 },
  pneu: { nome: 'Pneu', fundo: [0.5, 1], kg: [0, 0], forca: 0.7, chance: 1 },
  lata: { nome: 'Lata', fundo: [0, 0.7], kg: [0, 0], forca: 0.3, chance: 1.2 },
};
