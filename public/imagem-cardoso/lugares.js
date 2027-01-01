// Os lugares do cenário que reagem: ao toque e, na TV, sozinhos de vez em quando. As medidas são as da imagem de fundo.
import { elenco, peca } from './comum.js';

const serie = (n, fazer) => Array.from({ length: n }, (_, i) => fazer(i)).join('');
const atraso = (s) => `style="animation-delay:${s.toFixed(2)}s"`;
// Um bicho que não está jogando.
const visita = (usados) => { const livres = elenco().map(([cor]) => cor).filter((c) => !usados.includes(c)), lista = livres.length ? livres : usados; return peca(lista[Math.floor(Math.random() * lista.length)]); };
const poeira = (x, y) => serie(6, (i) => `<circle class="fumaca" ${atraso(i * 0.16)} cx="${x + (i % 3) * 16}" cy="${y - (i % 2) * 10}" r="${13 + (i % 3) * 4}"/>`);

// zona: onde se toca (x, y, largura, altura). fala: o balão. som: gravação em public/sons, só quando é tocado.
export const LUGARES = [
  { nome: 'Bandeira', zona: [630, 215, 120, 290], som: 'tambor', sentido: true, cena: () => serie(3, (i) => `<path class="vento" ${atraso(i * 0.3)} d="M${752 + i * 10} ${244 + i * 24}q20 -12 40 0t40 0"/>`), fala: ['Sentido!', 690, 205] },
  { nome: 'Jipe', zona: [735, 490, 255, 215], cena: () => `<path class="farol" d="M764 610L600 590 600 700Z"/><path class="farol" d="M812 634L650 660 670 770Z"/>${poeira(950, 640)}`, fala: ['Bi-bi!', 870, 480] },
  { nome: 'Barraca', zona: [400, 232, 230, 190], cena: () => serie(3, (i) => `<text class="ronco" ${atraso(i * 0.55)} x="515" y="270">${i === 2 ? 'Z' : 'z'}</text>`) },
  { nome: 'Pista de pneus', zona: [310, 570, 220, 160], cena: (usados) => `<g transform="translate(343 648) scale(1.250)"><g class="nos-pneus">${visita(usados)}</g></g>`, fala: ['Um, dois! Um, dois!', 400, 560] },
  { nome: 'Guarita', zona: [765, 255, 155, 210], cena: (usados) => `<svg x="793" y="335" width="42" height="90" viewBox="793 335 42 90"><g transform="translate(814 424)"><g class="espia">${visita(usados)}</g></g></svg>`, fala: ['Quem vem lá?', 845, 245] },
];
