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

export function estouro(camada, x, y, raio, cores = CORES) {
  const cor = cores[Math.floor(Math.random() * cores.length)], outra = cores[Math.floor(Math.random() * cores.length)];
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

// Cena grande no meio do rio, por cima do quadro, enquanto os bichos andam em volta. Só mexe transform e opacity, por causa da TV.
// Acertou: o bicho salta da água. Errou: a onda passa por cima, e ele fica encharcado, com um peixe na cabeça.
const gota = (x, y, dx, dy, r, espera) => `<g transform="translate(${x} ${y})"><path class="respingo" style="--dx:${dx}px;--dy:${dy}px;animation-delay:${espera}s" d="M0 ${-r * 1.7}Q${r * 1.3} ${r * 0.2} 0 ${r}Q${-r * 1.3} ${r * 0.2} 0 ${-r * 1.7}Z"/></g>`;
const respingos = (y, espera, n = 12) => Array.from({ length: n }, (_, i) => {
  const lado = (i / (n - 1)) * 2 - 1;
  return gota(200 + lado * 60, y, Math.round(lado * 130), Math.round(-150 + Math.abs(lado) * 90 - (i % 3) * 22), 7 + (i % 3) * 3, espera + (i % 4) * 0.03);
}).join('');
const papel = () => Array.from({ length: 18 }, (_, i) => {
  const a = (i / 18) * 2 * Math.PI, r = 205 + (i % 3) * 26;
  return `<g transform="translate(200 200) rotate(${(a * 180) / Math.PI})"><rect class="papel" style="--ate:${r}px;animation-delay:${0.55 + (i % 4) * 0.04}s" x="-6" y="-9" width="12" height="18" rx="3" fill="${CORES[i % CORES.length]}"/></g>`;
}).join('');
const SOL = Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30})" d="M0 0L-34 -300H34Z"/>`).join('');
const onda = (y, sobe) => `M-60 ${y}${`q25 ${-sobe} 50 0t50 0`.repeat(6)}V420H-60Z`;
const PEIXE = '<g class="peixe-pula"><path d="M20 0L38 -12 34 0 38 12Z" fill="#e0692f"/><path d="M-26 0Q-8 -19 22 0 -8 19 -26 0Z" fill="#f08a3c"/><path d="M-6 -9Q4 -20 10 -7Z" fill="#e0692f"/><circle cx="-14" cy="-3" r="3.400" fill="#fff"/><circle cx="-14.500" cy="-3" r="1.700" fill="#1a1c2c"/></g>';
// No modo Rio de Janeiro, o morro aparece atrás de quem acerta, e quem erra leva um guarda-sol na cabeça em vez do peixe.
const MORROS = '<path fill="#2f7d57" d="M-10 300Q40 190 92 190 130 190 150 290ZM250 300Q262 130 310 96 352 70 380 130 400 190 410 300Z"/>';
const GUARDASOL = '<g class="peixe-pula"><path stroke="#f4f3ec" stroke-width="4" d="M0 8V-30"/><path fill="#e8453c" d="M-44 -18Q-38 -52 0 -54 38 -52 44 -18Z"/><path fill="#fff" d="M-22 -18Q-18 -50 0 -54 18 -50 22 -18Z"/><path fill="#f5b81f" d="M-8 -18Q-6 -48 0 -54 6 -48 8 -18Z"/></g>';
let cena = null, fimDaCena = 0;
export function tirarCena() { clearTimeout(fimDaCena); cena?.remove(); cena = null; }
export function cenaDoPalpite(pai, { certo, bicho, titulo, texto, peixe = [2, -164], rio = false }) {
  tirarCena();
  cena = document.createElement('div');
  cena.className = `cena ${certo ? 'certo' : 'errado'}${titulo.length > 12 ? ' comprido' : ''}`;
  cena.setAttribute('role', 'status');
  const noMeio = `<g transform="translate(200 ${certo ? 300 : 306})"><g class="cena-bicho ${certo ? 'danca' : 'chora'}"><g transform="scale(3.100)">${bicho}</g>${certo ? '' : `<g transform="translate(${peixe[0]} ${peixe[1]}) scale(1.300)">${rio ? GUARDASOL : PEIXE}</g>`}</g></g>`;
  cena.innerHTML = `<div class="cena-roda"><div class="cena-disco"><svg viewBox="0 0 400 400" aria-hidden="true">${certo
    ? `<g transform="translate(200 215)"><g class="cena-sol">${SOL}</g></g>${rio ? MORROS : ''}<path class="cena-fundo" d="${onda(292, 16)}"/>${noMeio}<path class="cena-agua" d="${onda(318, 18)}"/>`
    : `<path class="cena-fundo" d="${onda(268, 16)}"/>${noMeio}<path class="cena-agua" d="${onda(318, 18)}"/><g class="onda-grande"><path class="onda-corpo" d="M-300 420Q-130 350 -40 200 40 40 190 36 290 40 292 118 262 84 214 104 168 130 190 200 230 290 480 320V420Z"/><path class="onda-crista" d="M-150 340Q-85 275 -40 200 40 40 190 36 290 40 292 118 262 84 214 104"/></g>`}</svg></div>
    <svg class="cena-solta" viewBox="0 0 400 400" aria-hidden="true">${certo ? papel() + respingos(300, 0.12) : respingos(250, 0.75, 14)}</svg></div><p><b>${titulo}</b><span>${texto}</span></p>`;
  pai.append(cena);
  fimDaCena = setTimeout(tirarCena, certo ? 3000 : 2700);
}
