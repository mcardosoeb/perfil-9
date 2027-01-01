// Os lugares do cenário que reagem: ao toque e, na TV, sozinhos de vez em quando. As medidas são as da imagem de fundo.
import { elenco, peca } from './comum.js';

const serie = (n, fazer) => Array.from({ length: n }, (_, i) => fazer(i)).join('');
const atraso = (s) => `style="animation-delay:${s.toFixed(2)}s"`;
// Um bicho que não está jogando.
const visita = (usados) => { const livres = elenco().map(([cor]) => cor).filter((c) => !usados.includes(c)), lista = livres.length ? livres : usados; return peca(lista[Math.floor(Math.random() * lista.length)]); };
const petalas = (x, y) => serie(16, (i) => `<circle class="petala" style="--dx:${((i * 37) % 90) - 45}px;animation-delay:${((i % 8) * 0.18).toFixed(2)}s" cx="${x - 48 + ((i * 29) % 96)}" cy="${y + ((i * 17) % 50) - 20}" r="${5 + (i % 3) * 1.5}"/>`);
const LAMPADAS = [[432, 497], [464, 501], [496, 506], [528, 510], [560, 513], [591, 515], [623, 517], [655, 518], [686, 517], [718, 515], [750, 513], [782, 510], [813, 506], [845, 501], [877, 497]];
const NOTA = '<path d="M-6 14a9 7 0 1 1 6 -6V-26l20 -6V4a9 7 0 1 1 -6 -6V-20L6 -17V8" />';
const poeira = (x, y) => serie(6, (i) => `<circle class="fumaca" ${atraso(i * 0.16)} cx="${x + (i % 3) * 16}" cy="${y - (i % 2) * 10}" r="${13 + (i % 3) * 4}"/>`);

// zona: onde se toca (x, y, largura, altura). fala: o balão. som: gravação em public/sons, só quando é tocado.
export const LUGARES = {
  praca: [
    { nome: 'Fonte', zona: [560, 775, 160, 95], som: 'agua', cena: () => serie(9, (i) => `<path class="jato" ${atraso(0.05 * i)} d="M640 800Q${640 + (i - 4) * 17} ${690 - (4 - Math.abs(i - 4)) * 16} ${640 + (i - 4) * 30} 838"/>`) + serie(10, (i) => `<circle class="borrifo" style="--dx:${(i - 4.5) * 26}px;animation-delay:${(0.2 + (i % 5) * 0.14).toFixed(2)}s" cx="640" cy="790" r="6"/>`) },
    { nome: 'Igreja', zona: [810, 165, 100, 230], som: 'sino', cena: () => `<g class="badaladas">${serie(3, (i) => `<path ${atraso(i * 0.35)} d="M${826 - i * 16} ${222 - i * 10}q${-12 - i * 4} ${28 + i * 10} 0 ${56 + i * 20}M${894 + i * 16} ${222 - i * 10}q${12 + i * 4} ${28 + i * 10} 0 ${56 + i * 20}"/>`)}</g>`, fala: ['Blem, blem!', 860, 160] },
    { nome: 'Ipê', zona: [185, 460, 110, 130], cena: () => petalas(238, 510) },
    { nome: 'Ipê de baixo', zona: [910, 545, 105, 120], cena: () => petalas(960, 595) },
    { nome: 'Coreto', zona: [420, 320, 470, 190], cena: () => `<g class="lampadas">${LAMPADAS.map(([x, y], i) => `<circle class="${i % 2 ? 'impar' : ''}" cx="${x}" cy="${y}" r="11"/>`).join('')}</g>${serie(5, (i) => `<g transform="translate(${500 + i * 76} 470)"><g class="nota" ${atraso(i * 0.3)}>${NOTA}</g></g>`)}` },
    { nome: 'Casa amarela', zona: [200, 272, 200, 150], cena: (usados) => `<svg x="200" y="175" width="200" height="99" viewBox="200 175 200 99"><g transform="translate(300 282) scale(1.500)"><g class="espia">${visita(usados)}</g></g></svg>`, fala: ['Oi, vizinho!', 300, 180] },
  ],
  militar: [
    { nome: 'Bandeira', zona: [630, 215, 120, 290], som: 'tambor', sentido: true, cena: () => serie(3, (i) => `<path class="vento" ${atraso(i * 0.3)} d="M${752 + i * 10} ${244 + i * 24}q20 -12 40 0t40 0"/>`), fala: ['Sentido!', 690, 205] },
    { nome: 'Jipe', zona: [735, 490, 255, 215], cena: () => `<path class="farol" d="M764 610L600 590 600 700Z"/><path class="farol" d="M812 634L650 660 670 770Z"/>${poeira(950, 640)}`, fala: ['Bi-bi!', 870, 480] },
    { nome: 'Barraca', zona: [400, 232, 230, 190], cena: () => serie(3, (i) => `<text class="ronco" ${atraso(i * 0.55)} x="515" y="270">${i === 2 ? 'Z' : 'z'}</text>`) },
    { nome: 'Pista de pneus', zona: [310, 570, 220, 160], cena: (usados) => `<g transform="translate(343 648) scale(1.250)"><g class="nos-pneus">${visita(usados)}</g></g>`, fala: ['Um, dois! Um, dois!', 400, 560] },
    { nome: 'Guarita', zona: [765, 255, 155, 210], cena: (usados) => `<svg x="793" y="335" width="42" height="90" viewBox="793 335 42 90"><g transform="translate(814 424)"><g class="espia">${visita(usados)}</g></g></svg>`, fala: ['Quem vem lá?', 845, 245] },
  ],
};
