// Cenas curtas por cima da tela, com jeito de teatro e de cinema: claquete, cortina, acerto, erro e fogos.
// Cada uma se desmonta sozinha, não segura o toque e só mexe transform e opacity, por causa da TV.
import { estouro } from '../js/cenas.js';
import { calmo, esc, peca, tema } from './comum.js';

const CORES = ['#ffc928', '#fff6ea', '#e0592f', '#7cc77a', '#5aa7c9', '#f5a13c'];
const CX = 640, CY = 510, R = 330; // o meio do tabuleiro, nas medidas dele
const serie = (n, fazer) => Array.from({ length: n }, (_, i) => fazer(i)).join('');
const disco = (fundo, dentro) => `<defs><clipPath id="disco-da-cena"><circle r="${R}"/></clipPath></defs><circle r="${R + 14}" cy="8" opacity=".3"/><circle r="${R + 10}" fill="#fff"/><g clip-path="url(#disco-da-cena)"><rect x="${-R}" y="${-R}" width="${R * 2}" height="${R * 2}" fill="${fundo}"/>${dentro}</g>`;
const ator = (cor, humor, y = 190) => `<g transform="translate(0 ${y})"><g class="ator peca ${humor}"><g transform="scale(4.300)">${peca(cor)}</g></g></g>`;
const panos = (classe, cor) => `<g class="panos ${classe}">${[-1, 1].map((lado) => `<g class="pano ${lado < 0 ? 'e' : 'd'}"><rect x="${lado < 0 ? -R - 20 : 0}" y="${-R}" width="${R + 20}" height="${R * 2}" fill="${cor}"/><path d="${serie(5, (i) => `M${lado * (34 + i * 66)} ${-R}V${R}`)}" stroke="#0003" stroke-width="18"/></g>`).join('')}</g>`;
const confete = (n = 26) => `<g class="confetes">${serie(n, (i) => {
  const a = (i / n) * 360, longe = R + 60 + (i % 4) * 46;
  return `<g transform="rotate(${a.toFixed(0)})"><rect class="confete" style="--ate:${longe}px;animation-delay:${(0.45 + (i % 5) * 0.05).toFixed(2)}s" x="-10" y="-15" width="20" height="30" rx="4" fill="${CORES[i % CORES.length]}"/></g>`;
})}</g>`;
const gotas = (cor, y, espera, n = 14) => serie(n, (i) => {
  const lado = (i / (n - 1)) * 2 - 1;
  return `<circle class="gota" style="--dx:${Math.round(lado * 330)}px;--dy:${Math.round(-250 + Math.abs(lado) * 190 - (i % 3) * 46)}px;animation-delay:${(espera + (i % 4) * 0.04).toFixed(2)}s" cx="${Math.round(lado * 90)}" cy="${y}" r="${14 + (i % 3) * 8}" fill="${cor}"/>`;
});
const tomate = ([x, y, lado], i) => `<g transform="translate(${x} ${y})"><g class="voa-tomate" style="--dx:${lado * 620}px;--giro:${lado * 300}deg;animation-delay:${(0.35 + i * 0.22).toFixed(2)}s"><circle r="44" fill="#d8402f"/><path d="M0 -38l-9 -16 9 5 9 -5z M-22 -36q22 14 44 0l-22 -8z" fill="#3c7a34"/></g>
  <g class="mancha" style="animation-delay:${(0.72 + i * 0.22).toFixed(2)}s"><path d="M-58 2Q-74 -14 -56 -26 -50 -56 -24 -48 -4 -70 18 -50 48 -56 52 -24 74 -12 58 10 60 20 52 26V66q-7 14 -14 0V38q-8 6 -14 6V96q-8 16 -16 0V46q-10 2 -18 -2V72q-7 13 -14 0V36Q-60 28 -58 2Z" fill="#c8321f"/><path d="M-36 -2Q-34 -34 0 -34 36 -34 36 -2 34 24 0 24 -34 24 -36 -2Z" fill="#ea5a3e"/><g fill="#ffd9a0"><ellipse cx="-16" cy="-12" rx="4" ry="7"/><ellipse cx="6" cy="-20" rx="4" ry="7"/><ellipse cx="20" cy="2" rx="4" ry="7"/><ellipse cx="-6" cy="8" rx="4" ry="7"/></g><circle cx="-78" cy="18" r="9" fill="#c8321f"/><circle cx="80" cy="-30" r="8" fill="#c8321f"/></g></g>`;

const ESTRELA = 'M0 -26L8 -8 27 -7 12 5 17 24 0 13 -17 24 -12 5 -27 -7 -8 -8Z';
const CENAS = {
  // Praça: a cortina abre, a luz acende, e o bicho salta no palco.
  praca: {
    certo: (cor) => `${disco('#7c2417', `<path d="${serie(9, (i) => `M${-300 + i * 75} ${-R}V200`)}" stroke="#0003" stroke-width="22"/><path class="luz" d="M-40 ${-R}H40L230 250H-230Z" fill="#ffe9a8"/><rect x="${-R}" y="180" width="${R * 2}" height="170" fill="#c98f52"/><path d="M${-R} 212H${R}M${-R} 256H${R}M${-R} 300H${R}" stroke="#a06c38" stroke-width="5"/><ellipse class="luz" cy="222" rx="200" ry="38" fill="#fff3c4"/>${ator(cor, 'salta danca', 214)}${panos('abre', '#b5442a')}`)}${confete()}`,
    errado: (cor) => `${disco('#35503f', `<rect x="${-R}" y="180" width="${R * 2}" height="170" fill="#8f6a44"/><path d="M${-R} 212H${R}M${-R} 256H${R}M${-R} 300H${R}" stroke="#6f4f30" stroke-width="5"/>${ator(cor, 'chora encolhe', 220)}${[[-170, -90, -1], [180, -50, 1], [8, 0, -1], [110, -200, 1]].map(tomate).join('')}${panos('fecha', '#b5442a')}`)}`,
  },
  // Quartel: o bicho desce de paraquedas; no erro, escorrega na lama.
  militar: {
    certo: (cor) => `${disco('#f6c35a', `<circle cy="-60" r="150" fill="#ffe08a"/><path d="M${-R} 170Q-150 90 0 160T${R} 120V${R}H${-R}Z" fill="#6f8040"/><path d="M${-R} 236Q0 190 ${R} 236V${R}H${-R}Z" fill="#55662b"/>
      <g class="desce"><g class="velame"><path d="M-170 -96L-34 110M-60 -84L-16 110M60 -84L16 110M170 -96L34 110" stroke="#fff6ea" stroke-width="5"/><path d="M-190 -80Q-190 -270 0 -270 190 -270 190 -80 160 -118 126 -84 96 -118 62 -84 30 -118 0 -84 -30 -118 -62 -84 -96 -118 -126 -84 -160 -118 -190 -80Z" fill="#7a8a3c"/><path d="M-62 -84Q-70 -230 0 -270 70 -230 62 -84 30 -118 0 -84 -30 -118 -62 -84Z" fill="#fff0cf"/></g><g transform="translate(0 250)"><g class="peca danca"><g transform="scale(3.300)">${peca(cor)}</g></g></g></g>`)}${serie(7, (i) => `<g transform="rotate(${-72 + i * 24}) translate(0 ${-R - 46}) scale(1.500)"><path class="estrela" style="animation-delay:${(1 + i * 0.08).toFixed(2)}s" d="${ESTRELA}" fill="#ffc928" stroke="#7a4b12" stroke-width="3"/></g>`)}${confete(18)}`,
    errado: (cor) => `${disco('#8fa257', `<path d="M${-R} 20Q-120 -50 60 0T${R} -20V${R}H${-R}Z" fill="#6f8040"/><ellipse cy="226" rx="290" ry="88" fill="#6b4a2b"/><ellipse cy="214" rx="240" ry="58" fill="#82603b"/><g class="escorrega">${ator(cor, 'chora', 226)}</g><g class="respinga">${[[-62, -20, 26], [46, 40, 32], [-30, 96, 22], [70, -66, 18]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#6b4a2b"/>`).join('')}</g><path d="M-290 232Q-200 190 -120 226T40 224 190 214 290 232Q270 320 0 322T-290 232Z" fill="#6b4a2b"/>`)}${gotas('#6b4a2b', 190, 0.78)}`,
  },
};

export function criarEfeitos(caixa) {
  const raiz = document.createElement('div');
  raiz.className = 'efeitos';
  raiz.setAttribute('aria-hidden', 'true'); // o texto da rodada já está na tela
  caixa.append(raiz);
  let cena = null, fim = 0, festa = 0;
  const alarmes = new Set();
  const depois = (ms, f) => { const t = setTimeout(() => { alarmes.delete(t); f(); }, ms); alarmes.add(t); };
  // Aparelho lento, como o navegador de muita TV: metade dos confetes e nada que fique se mexendo (classe leve).
  function medir() {
    let n = 0, comeco = 0;
    const conta = (agora) => { comeco ||= agora; if (++n < 14) requestAnimationFrame(conta); else if (!document.hidden && (agora - comeco) / 13 > 45) document.documentElement.classList.add('leve'); };
    requestAnimationFrame(conta);
  }
  function tirar() { clearTimeout(fim); cena?.remove(); cena = null; }
  function por(classe, html, dura) {
    tirar();
    if (calmo()) return;
    cena = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    cena.setAttribute('class', `cena-solta ${classe}`);
    cena.setAttribute('viewBox', '0 0 1240 1080');
    cena.innerHTML = `<g transform="translate(${CX} ${CY})"><g class="entra">${html}</g></g>`;
    cena.style.setProperty('--dura', `${dura - 300}ms`);
    raiz.append(cena);
    fim = setTimeout(tirar, dura);
    medir();
  }
  return {
    tirar,
    // A claquete bate: "Ação!" quando o relógio começa, e "Tomada 2" quando a palavra passa adiante.
    claquete(titulo, texto) {
      const listras = serie(6, (i) => `<path d="M${-330 + i * 120} -34h60l-44 68h-60z" fill="#fff6ea"/>`);
      por('claquete', `<g transform="rotate(-5)"><rect x="-320" y="-120" width="640" height="330" rx="26" fill="#1c1418" stroke="#fff6ea" stroke-width="10"/><text class="grande" y="70">${esc(titulo)}</text><text class="pequeno" y="160">${esc(texto)}</text>
        <svg x="-320" y="-188" width="640" height="68" viewBox="-320 -34 640 68"><rect x="-320" y="-34" width="640" height="68" fill="#1c1418"/>${listras}</svg>
        <g transform="translate(-308 -190)"><g class="bate"><svg x="-12" y="-68" width="640" height="68" viewBox="-320 -34 640 68"><rect x="-320" y="-34" width="640" height="68" fill="#1c1418"/><g transform="scale(-1 1)">${listras}</g></svg></g></g><circle cx="-304" cy="-190" r="13" fill="#ffc928"/></g>`, 1500);
    },
    acerto(cor, titulo, texto) { por('certo', `${CENAS[tema].certo(cor)}<g class="letreiro"><text class="grande" y="360">${esc(titulo)}</text><text class="pequeno" y="432">${esc(texto)}</text></g>`, 3000); },
    erro(cor, titulo, texto) { por('errado', `${CENAS[tema].errado(cor)}<g class="letreiro"><text class="grande" y="360">${esc(titulo)}</text><text class="pequeno" y="432">${esc(texto)}</text></g>`, 2900); },
    // Fecha e abre sozinha; a promessa termina com ela fechada, para a tela trocar por trás.
    cortina() {
      if (calmo()) return Promise.resolve();
      const c = document.createElement('div');
      c.className = 'cortina';
      c.innerHTML = '<i></i><i></i>';
      raiz.append(c);
      depois(1900, () => c.remove());
      return new Promise((certo) => { depois(520, certo); });
    },
    // Os 10 segundos finais: a borda da tela pulsa em vermelho.
    suspense(sim) { raiz.classList.toggle('suspense', sim); },
    // Por trás do que houver em `onde`; sem ele, por cima de tudo.
    fogos(onde, largura, altura, aoEstourar) {
      clearInterval(festa);
      if (calmo()) return;
      const camada = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      camada.setAttribute('class', 'fogos');
      camada.setAttribute('viewBox', `0 0 ${largura} ${altura}`);
      (onde ?? raiz).prepend(camada);
      let n = 0;
      festa = setInterval(() => {
        if (!camada.isConnected) { clearInterval(festa); return; }
        if (document.hidden) return;
        estouro(camada, largura * (0.06 + Math.random() * 0.88), altura * (0.08 + Math.random() * 0.5), altura * (0.09 + Math.random() * 0.1), CORES);
        aoEstourar?.(n);
        if (++n > 26) { clearInterval(festa); depois(1800, () => camada.remove()); }
      }, 380);
    },
    pararFogos() { clearInterval(festa); raiz.querySelector('.fogos')?.remove(); },
    fechar() { tirar(); clearInterval(festa); for (const t of alarmes) clearTimeout(t); raiz.remove(); },
  };
}
