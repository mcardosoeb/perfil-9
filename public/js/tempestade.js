// Tempestade do modo extremo: chuva, raios e trovões por cima do tabuleiro.
// Fica fora dos desenhos do mapa, e só transform e opacity se mexem, para não pesar na TV.
const NS = 'http://www.w3.org/2000/svg';
const { random, cos, sin, abs, PI } = Math;
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const fixo = (n) => n.toFixed(1);

// Cristas de onda no rio agitado. O sorteio é sempre o mesmo, para a cena não mudar quando a tela muda de tamanho.
export function mares({ mx, my, A, B, cy, meio, lago }) {
  let s = 911, d = '';
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 170; i++) {
    const t = 13 + r() * 17, x = mx + (r() * 2 - 1) * A, y = my + (r() * 2 - 1) * B;
    if (x > lago['lago-e'] && x < lago['lago-d'] && abs(y - cy) < meio) continue; // ali ficam os avisos, com a janela lateral escondida
    d += `M${fixo(x)} ${fixo(y)}q${fixo(t * 0.42)} ${fixo(-t * 0.62)} ${fixo(t)} 0q${fixo(-t * 0.5)} ${fixo(-t * 0.3)} ${fixo(-t)} 0Z`;
  }
  return d;
}

// Nuvens carregadas sobre as cascatas.
export function nuvens({ mx, A }) {
  const fila = (n, y, raio, classe) => `<g class="${classe}">${Array.from({ length: n }, (_, i) => {
    const f = (i / (n - 1)) * 2 - 1, k = 1 + 0.28 * sin(i * 2.4);
    return `<ellipse cx="${fixo(mx + f * A * 0.66)}" cy="${fixo(y + 5 * cos(i * 1.7))}" rx="${fixo(raio * 1.7 * k)}" ry="${fixo(raio * k)}"/>`;
  }).join('')}</g>`;
  return `<g class="nuvens" aria-hidden="true">${fila(13, 6, 26, 'escura')}${fila(11, -8, 25, 'clara-nuvem')}</g>`;
}

// Risco quebrado entre dois pontos, como o raio de verdade: cada trecho desvia para um lado.
function quebrar([x0, y0], [x1, y1], desvio) {
  let pts = [[x0, y0], [x1, y1]];
  for (let d = desvio; d > 3; d *= 0.54) pts = pts.flatMap((p, i) => (i ? [[(pts[i - 1][0] + p[0]) / 2 + (random() - 0.5) * d, (pts[i - 1][1] + p[1]) / 2 + (random() - 0.5) * d * 0.5], p] : [p]));
  return pts;
}
const riscar = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${fixo(x)} ${fixo(y)}`).join('');

export function criarTempestade(depoisDe, aoTrovejar) {
  let camada = null, ceu, via, L = 0, H = 0, proximo = 0;

  function montar() {
    camada = document.createElement('div');
    camada.className = 'tempestade';
    camada.setAttribute('aria-hidden', 'true');
    camada.innerHTML = '<i class="chuvarada longe"></i><i class="chuvarada"></i><i class="relampago"></i>';
    ceu = document.createElementNS(NS, 'svg');
    ceu.setAttribute('viewBox', `0 0 ${L} ${H}`);
    camada.append(ceu);
    depoisDe.after(camada);
  }

  function cair(x, y, perto) {
    if (!camada || calmo.matches || document.hidden) return;
    const tronco = quebrar([x + (random() - 0.5) * 220, -12], [x, y], Math.min(120, 30 + y * 0.3)), n = tronco.length;
    const galhos = [0.25, 0.45, 0.62].map((f) => {
      const [gx, gy] = tronco[Math.floor(n * (f + random() * 0.1))], t = (y - gy) * (0.35 + random() * 0.3), lado = random() < 0.5 ? -1 : 1;
      return riscar(quebrar([gx, gy], [gx + lado * t * (0.5 + random() * 0.6), gy + t], t * 0.35));
    }).join('');
    const d = riscar(tronco), g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'raio');
    g.innerHTML = `<path class="halo" d="${d}"/><path class="galhos" d="${galhos}"/><path class="miolo" d="${d}"/><g transform="translate(${fixo(x)} ${fixo(y)})"><ellipse class="impacto" rx="20" ry="8"/></g>`;
    ceu.append(g);
    setTimeout(() => g.remove(), 1000);
    const luz = camada.querySelector('.relampago');
    luz.classList.remove('acende');
    luz.getBoundingClientRect(); // recomeça a animação
    luz.classList.add('acende');
    aoTrovejar?.(perto);
  }

  // De tempos em tempos, na água de fora ou na mata; nunca por trás do quadro.
  function sortear() {
    const g = random() * 2 * PI, fora = 0.96 + random() * 0.14;
    const x = Math.min(L - 30, Math.max(30, via.mx + via.A * fora * cos(g)));
    const y = Math.min(H - 40, via.my + via.B * fora * sin(g));
    cair(x, abs(x - via.cx) < via.meio + 40 ? Math.max(70, via.my - via.B * 0.94) : Math.max(70, y), false);
  }
  const agendar = (espera) => { proximo = setTimeout(() => { sortear(); agendar(9000 + random() * 13_000); }, espera); };

  return {
    medir(largura, altura, v) {
      [L, H, via] = [largura, altura, v];
      ceu?.setAttribute('viewBox', `0 0 ${L} ${H}`);
    },
    comecar() {
      if (camada) return;
      montar();
      agendar(1200);
    },
    passar() {
      clearTimeout(proximo);
      const velha = camada;
      camada = null;
      if (!velha) return;
      velha.classList.add('passou');
      setTimeout(() => velha.remove(), 3000);
    },
    raio: (x, y) => cair(x, y, true),
  };
}
