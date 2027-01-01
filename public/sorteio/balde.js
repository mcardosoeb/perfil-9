// O balde com os papeizinhos e o papel que abre. É o mesmo na TV e no modo de um celular só.
import { acabou, calmo, esc, noBalde, nomeDe, saiuAgora, SUSPENSE } from './comum.js';

// Papel, sombra média e sombra forte de cada cor.
const CORES = [['#ffffff', '#e6e3dc', '#c9c4b9'], ['#ffd3df', '#f6b3c5', '#dd8fa5'], ['#cfeaff', '#a9d3f0', '#7fb2d6'], ['#d9f5cf', '#b5e2a6', '#8cc47b'], ['#ffe3bd', '#f8c88e', '#dfa665']];
const corDe = (n) => CORES[n % CORES.length];
// Bolinhas de papel amassado: contorno e faces [pontos, tom].
const FORMAS = [
  ['20,30 44,8 78,12 104,32 112,66 92,96 56,104 24,92 8,60', [['20,30 44,8 52,40', 0], ['44,8 78,12 52,40', 1], ['78,12 104,32 88,54 52,40', 0], ['104,32 112,66 88,54', 2], ['52,40 88,54 70,78 34,66', 0], ['88,54 112,66 92,96 70,78', 1], ['70,78 92,96 56,104', 2], ['34,66 70,78 56,104 24,92', 1], ['8,60 34,66 24,92', 2], ['20,30 52,40 34,66 8,60', 1]]],
  ['30,16 66,6 98,22 114,52 104,84 72,106 36,98 10,76 12,40', [['30,16 66,6 60,34', 0], ['66,6 98,22 60,34', 1], ['98,22 114,52 80,60 60,34', 0], ['114,52 104,84 80,60', 2], ['12,40 30,16 60,34 40,58', 1], ['60,34 80,60 40,58', 0], ['40,58 80,60 62,84', 1], ['80,60 104,84 72,106 62,84', 2], ['62,84 72,106 36,98', 1], ['10,76 40,58 62,84 36,98', 0], ['12,40 40,58 10,76', 2]]],
  ['14,44 36,14 70,10 102,20 110,56 100,88 64,102 30,100 10,74', [['14,44 36,14 46,44', 1], ['36,14 70,10 76,36 46,44', 0], ['70,10 102,20 76,36', 2], ['102,20 110,56 84,64 76,36', 1], ['46,44 76,36 84,64 56,74', 0], ['110,56 100,88 84,64', 2], ['84,64 100,88 64,102 56,74', 1], ['56,74 64,102 30,100', 2], ['10,74 56,74 30,100', 1], ['14,44 46,44 56,74 10,74', 0]]],
];
export function bolinha(n) {
  const [contorno, faces] = FORMAS[n % FORMAS.length], cor = corDe(n);
  return `<svg viewBox="0 0 120 112" aria-hidden="true">${faces.map(([p, t]) => `<path d="M${p}z" fill="${cor[t]}" stroke="${cor[t]}"/>`).join('')}<path d="M${contorno}z" fill="none" stroke="#2b2118" stroke-width="3" stroke-linejoin="round"/></svg>`;
}
const DOBRAS = '<svg class="dobras" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0L38 30 22 62 0 48ZM38 30L70 12 100 0 78 44ZM22 62L55 70 40 100 0 100ZM55 70L78 44 100 60 100 100 70 88Z" fill="#2b2118" opacity=".14"/><path d="M38 30L78 44 55 70 22 62Z" fill="#2b2118" opacity=".06"/><path d="M0 0L38 30 22 62 55 70 78 44 38 30M78 44L100 0M55 70L40 100M22 62L0 100M78 44L100 60M55 70L70 88 100 100" fill="none" stroke="#2b2118" stroke-width=".5" opacity=".4"/></svg>';

const TRAS = '<svg class="tras" viewBox="0 0 700 560" aria-hidden="true"><defs><linearGradient id="dentro" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3d5059"/><stop offset="1" stop-color="#5d747f"/></linearGradient></defs><ellipse cx="350" cy="90" rx="316" ry="56" fill="#d9e6ec" stroke="#2b2118" stroke-width="6"/><ellipse cx="350" cy="92" rx="294" ry="44" fill="url(#dentro)"/></svg>';
const FRENTE = `<svg class="frente" viewBox="0 0 700 560" aria-hidden="true"><defs>
  <linearGradient id="lata" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#6f8a97"/><stop offset=".16" stop-color="#b9cdd6"/><stop offset=".3" stop-color="#eef6f9"/><stop offset=".46" stop-color="#b3c8d2"/><stop offset=".78" stop-color="#84a0ad"/><stop offset="1" stop-color="#5c7783"/></linearGradient></defs>
  <path d="M40 100C44 128 180 148 350 148S656 128 660 100L566 508C560 536 466 552 350 552S140 536 134 508Z" fill="url(#lata)" stroke="#2b2118" stroke-width="6" stroke-linejoin="round"/>
  <path d="M34 90C34 120 176 146 350 146S666 120 666 90L662 112C650 142 520 164 350 164S50 142 38 112Z" fill="#dfeaef" stroke="#2b2118" stroke-width="5" stroke-linejoin="round"/>
  <g fill="none"><path d="M66 212C130 246 240 258 350 258S570 246 634 212M118 440C180 470 262 480 350 480S520 470 582 440" stroke="#5c7783" stroke-width="7"/><path d="M69 222C132 256 242 268 350 268S568 256 631 222M121 450C182 480 264 490 350 490S518 480 579 450" stroke="#f4fafc" stroke-width="5" opacity=".75"/></g>
  <text x="350" y="400" text-anchor="middle" font-family="Caveat Brush" font-size="150" fill="#b3261e">Sorteio</text>
  <g stroke="#2b2118"><path d="M62 150C70 330 180 318 350 318" fill="none" stroke="none"/><circle cx="74" cy="176" r="17" fill="#dfeaef" stroke-width="5"/><circle cx="626" cy="176" r="17" fill="#dfeaef" stroke-width="5"/></g></svg>`;

// Lugares no monte, [x, y] a partir do meio da boca do balde. Enche de baixo para cima: com poucos nomes, sobram só os do fundo.
const LUGARES = [[0, 30], [-112, 24], [114, 26], [-208, 8], [210, 10], [-56, -30], [60, -28], [-160, -36], [164, -38], [-4, -62], [-108, -84], [106, -86], [-232, -30], [234, -30], [-52, -124], [54, -122], [0, -160]];

export function criarBalde(raiz, { largura = 1920, aoAbrir = () => {}, som } = {}) {
  raiz.innerHTML = `<div class="palco"><div class="mesa"></div><div class="sombra"></div><div class="balde"><div class="lata">${TRAS}<div class="monte"></div>${FRENTE}</div></div><div class="papel-aberto" aria-live="polite"></div></div>`;
  const palco = raiz.firstChild, balde = palco.querySelector('.balde'), monte = palco.querySelector('.monte'), aberto = palco.querySelector('.papel-aberto');
  let e = null, abrindo = null, tempos = [], ajuste = 0;

  const medidor = new ResizeObserver(() => {
    palco.style.transform = `translate(-50%, -50%) scale(${Math.min(raiz.clientWidth / largura, raiz.clientHeight / 1080)})`;
  });
  medidor.observe(raiz);

  function encher(n) {
    const cabem = Math.min(n, LUGARES.length);
    while (monte.children.length > cabem) monte.lastChild.remove();
    for (let i = monte.children.length; i < cabem; i++) {
      const [x, y] = LUGARES[i];
      monte.insertAdjacentHTML('beforeend', `<div class="p m${i % 4}" style="left:${350 + x}px;top:${90 + y}px;z-index:${Math.round(200 + y)};--giro:${(i * 67) % 360}deg;--atraso:${-((i * 7) % 20) / 10}s"><div>${bolinha(i * 7 + (i >> 2))}</div></div>`);
    }
  }
  // O maior tamanho em que o nome cabe no papel, em uma ou duas linhas e sem partir palavra.
  function caber(h) {
    for (let t = 260; t >= 60; t -= 10) {
      h.style.fontSize = `${t}px`;
      if (h.scrollWidth <= h.clientWidth && h.offsetHeight <= 430) return;
    }
    h.style.overflowWrap = 'anywhere';
  }
  function papel(id, ordem, animar) {
    const cor = corDe(ordem);
    aberto.innerHTML = `<div class="voo${animar ? ' voa' : ''}"><div class="bola">${bolinha(ordem)}</div><div class="folha" style="background:${cor[0]}"><h1>${esc(nomeDe(e, id))}</h1>${DOBRAS}</div></div>`;
    const h = aberto.querySelector('h1'), esta = ++ajuste;
    caber(h);
    document.fonts?.ready.then(() => { if (esta === ajuste) caber(h); });
  }
  const parar = () => { tempos.forEach(clearTimeout); tempos = []; abrindo = null; balde.classList.remove('sacode'); };
  const depois = (ms, fazer) => tempos.push(setTimeout(fazer, ms));

  function parado() {
    parar();
    encher(noBalde(e).length);
    const ultimo = e.saiu[e.saiu.length - 1];
    palco.classList.toggle('com-papel', Boolean(ultimo));
    if (ultimo) papel(ultimo, e.saiu.length, false); else { ajuste++; aberto.innerHTML = ''; }
  }
  function sortear() {
    parar();
    const id = e.saiu[e.saiu.length - 1], ordem = e.saiu.length, este = {};
    abrindo = este;
    encher(noBalde(e).length + 1);
    // O papel anterior vai embora, o balde sacode, uma bolinha salta e se desamassa.
    aberto.firstChild?.classList.add('vai');
    palco.classList.remove('com-papel');
    balde.classList.add('sacode');
    som?.manter('amassa', 1500, 0.55);
    depois(1700, () => { balde.classList.remove('sacode'); encher(noBalde(e).length); palco.classList.add('com-papel'); papel(id, ordem, true); });
    depois(2450, () => som?.tocar('amassa', { volume: 1 }));
    depois(SUSPENSE, () => { abrindo = null; som?.tocar(acabou(e) ? 'palmas' : 'sineta', { volume: 0.7 }); aoAbrir(e, true); });
  }
  return {
    get abrindo() { return Boolean(abrindo); },
    mostrar(novo) {
      const antes = e;
      e = novo;
      if (saiuAgora(antes, e) && !calmo()) return sortear();
      // Nome novo entrando no balde enquanto um papel abre: não interrompe.
      if (abrindo && antes.saiu.join() === e.saiu.join()) return;
      if (antes && !abrindo && antes.saiu.join() === e.saiu.join()) encher(noBalde(e).length); else parado();
      aoAbrir(e, false);
    },
    fechar() { parar(); ajuste++; medidor.disconnect(); },
  };
}
