// Peixes do Rio Paraná e o que mais vier na linha. fundo: de 0 (raso) a 1 (fundo). kg: do menor ao maior.
export const PESCA = {
  lambari: { nome: 'Lambari', fundo: [0, 0.45], kg: [0.1, 0.2], forca: 0.5, chance: 5, corpo: '#c9d3d6', dorso: '#8fa3a8', nadadeira: '#e8a23a' },
  piapara: { nome: 'Piapara', fundo: [0.1, 0.6], kg: [1, 4], forca: 0.8, chance: 5, corpo: '#d9d2b4', dorso: '#8d8a5f', nadadeira: '#d9a441' },
  traira: { nome: 'Traíra', fundo: [0, 0.5], kg: [1, 3], forca: 0.9, chance: 4, corpo: '#8f8362', dorso: '#54492f', nadadeira: '#6b5d3e' },
  pacu: { nome: 'Pacu', fundo: [0.3, 0.8], kg: [3, 9], forca: 1.05, chance: 4, corpo: '#a7aeb0', dorso: '#5c6469', nadadeira: '#d8842b', alto: 1.5 },
  dourado: { nome: 'Dourado', fundo: [0.4, 1], kg: [5, 16], forca: 1.3, chance: 3, corpo: '#f0b429', dorso: '#b9790f', nadadeira: '#d9481c' },
  pintado: { nome: 'Pintado', fundo: [0.6, 1], kg: [8, 28], forca: 1.4, chance: 2.5, corpo: '#d5d6d2', dorso: '#7d8487', nadadeira: '#6a7175', pintas: true, bigode: true },
  jau: { nome: 'Jaú', fundo: [0.8, 1], kg: [20, 60], forca: 1.65, chance: 1.5, corpo: '#8c7a4e', dorso: '#5a4c2c', nadadeira: '#4a3f26', bigode: true, alto: 1.25 },
  bota: { nome: 'Bota velha', fundo: [0.2, 1], kg: [0, 0], forca: 0.4, chance: 1.6, figura: 'hiking-boot' },
  pneu: { nome: 'Pneu', fundo: [0.5, 1], kg: [0, 0], forca: 0.7, chance: 1, figura: 'wheel' },
  lata: { nome: 'Lata', fundo: [0, 0.7], kg: [0, 0], forca: 0.3, chance: 1.2, figura: 'canned-food' },
};
