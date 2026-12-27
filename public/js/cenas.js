// Cenas curtas por cima do tabuleiro: fogos, correnteza, redemoinho, nuvem, moeda e balões. Cada uma se desmonta sozinha.
const NS = 'http://www.w3.org/2000/svg';
const CORES = ['#f5b81f', '#fff4c9', '#f08a62', '#7cd4e0', '#9fd16a', '#f08fb4'];

export function por(pai, classe, html, dura, naFrente = true) {
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('class', classe);
  g.innerHTML = html;
  naFrente ? pai.append(g) : pai.prepend(g);
  if (dura) setTimeout(() => g.remove(), dura);
  return g;
}

export function estouro(camada, x, y, raio) {
  const cor = CORES[Math.floor(Math.random() * CORES.length)], outra = CORES[Math.floor(Math.random() * CORES.length)];
  const raios = (n, de, ate, c, l) => `<path stroke="${c}" stroke-width="${(raio * l).toFixed(1)}" d="${Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) / n) * 2 * Math.PI, ponto = (r) => `${(Math.cos(a) * raio * r).toFixed(1)} ${(Math.sin(a) * raio * r).toFixed(1)}`;
    return `M${ponto(de)}L${ponto(ate)}M${ponto(ate + 0.13)}h.1`;
  }).join('')}"/>`;
  por(camada, 'estouro', `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="clarao" r="${(raio * 0.5).toFixed(1)}" fill="${cor}"/><g class="raios">${raios(18, 0.5, 0.88, cor, 0.055)}${raios(11, 0.18, 0.4, outra, 0.05)}</g></g>`, 1700);
}

const VORAGEM = Array.from({ length: 60 }, (_, i) => {
  const a = i * 0.32, r = 46 - i * 0.72;
  return `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
}).join('');
export const voragem = '<g transform="scale(1 .45)"><circle r="50" class="voragem-fundo"/><g class="voragem-giro"><path d="' + VORAGEM + '"/></g></g>';
export const marola = '<ellipse class="marola-agua" cy="1" rx="27" ry="10"/><path class="marola-espuma" d="M-27 0q5 -6 10 0t10 0 10 0 10 0 10 0 4 -2 4 0"/>';
export const nuvem = '<g transform="translate(0 -78)"><g class="chuva"><path d="M-14 8v9M-4 10v9M6 8v9M16 10v9"/></g><path class="nuvem-corpo" d="M-22 8a9 9 0 0 1 1 -18 13 13 0 0 1 24 -5 11 11 0 0 1 18 9 7.500 7.500 0 0 1 0 14Z"/></g>';
export const moeda = '<g class="moeda-cai"><g class="moeda-gira"><circle cy="-76" r="13" fill="#f5b81f" stroke="#a87407" stroke-width="2.500"/><path d="M0 -85l2.700 5.700 6.200.8-4.600 4.200 1.200 6.200-5.500-3.100-5.500 3.100 1.200-6.200-4.600-4.200 6.200-.8Z" fill="#fff4c9"/></g></g>';
export const balao = (x, y, texto) => {
  const w = texto.length * 8.4 + 20;
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><g class="balao-pula"><path d="M-5 -2L0 7 5 -2Z"/><rect x="${-w / 2}" y="-26" width="${w}" height="26" rx="13"/><text y="-8">${texto}</text></g></g>`;
};
export const poeira = '<circle cx="-9" cy="1" r="5"/><circle cx="8" cy="2" r="6"/><circle cx="0" cy="4" r="4"/>';
