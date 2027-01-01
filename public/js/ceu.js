// O que passa por cima do tabuleiro nos modos temáticos (Rio de Janeiro e Exército): tiros, helicóptero, paraquedistas.
// Cada modo diz o que passa de tempos em tempos (`passam`) e o que cai em quem perde a vez (`emCima`).
const NS = 'http://www.w3.org/2000/svg';
const { random, PI, atan2, hypot } = Math;
const calmo = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: false }; // os testes rodam sem navegador
export const fixo = (n) => n.toFixed(1);
export const repetir = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
export const revezar = (lista) => { let i = Math.floor(random() * lista.length); return () => lista[i++ % lista.length]; };
// Uma frase por tipo de ordem do dia. A escolha sai do número e da rodada, para ser a mesma em todos os aparelhos.
export const ordemDe = (ordens) => ({ tipo, numero }, rodada) => ordens[tipo][(numero + rodada) % ordens[tipo].length];

export const sol = (x, y, r) => `<g transform="translate(${x} ${y})"><g stroke="#ffd34d" stroke-width="3" stroke-linecap="round">${repetir(12, (i) => `<path transform="rotate(${i * 30})" d="M0 ${-r - 5}v-6"/>`)}</g><circle r="${r}" fill="#ffd34d"/></g>`;
export const risco = (x, y, dx, dy, i) => `<g transform="translate(${x} ${y}) rotate(${fixo((atan2(dy, dx) * 180) / PI)})"><path class="tracante" style="--vai:${hypot(dx, dy).toFixed()}px;--i:${i}" d="M0 0h13"/></g>`;
const HELICOPTERO = (cor) => `<g class="helice"><path stroke="#1d2226" stroke-width="3" stroke-linecap="round" d="M-46 -19H46"/></g><path stroke="#1d2226" stroke-width="3" d="M0 -19v7"/><path fill="${cor}" d="M-26 -2Q-26 -13 -6 -13H10Q28 -12 29 2 28 9 12 9H-10Q-24 9 -26 -2Z"/><path fill="#9fc7d1" d="M12 -9Q25 -8 26 2H12Z"/><path fill="${cor}" d="M-22 -8L-66 -11V-5L-20 3Z"/><path fill="${cor}" d="M-68 -23L-58 -8H-68Z"/><path stroke="#1d2226" stroke-width="2.500" d="M-16 15H22M-8 9v6M14 9v6"/><path fill="#f5b81f" d="M-14 -3H6v4h-20Z"/>`;
export const helicoptero = (cor) => ({ L, via }) => [`<g transform="translate(-90 ${fixo(Math.max(40, via.my - via.B - 20))})"><g class="helicoptero" style="--vai:${L + 200}px">${HELICOPTERO(cor)}</g></g>`, 9200, 'helicoptero'];

export function criarCeu(depoisDe, aoPassar) {
  let camada = null, medidas = null, modo = null, proximo = 0, n = 0;
  const por = ([html, dura, barulho]) => {
    const g = document.createElementNS(NS, 'g');
    g.innerHTML = html;
    camada.firstChild.append(g);
    setTimeout(() => g.remove(), dura);
    aoPassar?.(barulho);
  };
  function montar() {
    camada = document.createElement('div');
    camada.className = 'ceu';
    camada.setAttribute('aria-hidden', 'true');
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${medidas.L} ${medidas.H}`);
    camada.append(svg);
    depoisDe.after(camada);
  }
  function agendar(espera) {
    const folga = medidas.extremo ? 9000 : 20_000;
    proximo = setTimeout(() => {
      if (camada && !calmo.matches && !document.hidden) por(modo.passam[n++ % modo.passam.length](medidas));
      agendar(folga + random() * folga);
    }, espera);
  }
  function parar() { clearTimeout(proximo); camada?.remove(); camada = null; }
  return {
    medir(L, H, via, extremo) {
      medidas = { L, H, via, extremo };
      camada?.firstChild.setAttribute('viewBox', `0 0 ${L} ${H}`);
    },
    comecar(qual) {
      if (camada && modo === qual) return;
      parar();
      [modo, n] = [qual, 0];
      montar();
      agendar(5000);
    },
    parar,
    emCima(x, y) { if (camada && !calmo.matches) por(modo.emCima(x, y, medidas)); },
  };
}
