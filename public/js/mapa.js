// O tabuleiro: o redemoinho do Rio Paraná. O caminho entra pela margem e gira até a base, numa ilha no centro.
import { animal, CACHORROS, DE_PERFIL } from './animais.js';
import { criarTempestade, mares, nuvens } from './tempestade.js';
import { ALTURAS_RIO, CALCADAO, criarTiroteio, ILHA_RIO, LARGURAS_RIO, MARCOS_RIO, MATA_RIO, oiDoRio, PAREDAO_RIO, PECAS_RIO, REACOES_RIO, TROPA_RIO } from './rio.js';
import { balao, estouro, marola, moeda, nuvem, poeira, por, voragem } from './cenas.js';

const LARGURA = 1000, ALTURA_MINIMA = 560;
function sorteador(semente) { return () => (semente = (semente * 16807) % 2147483647) / 2147483647; }

// Contornos entre a elipse e o retângulo: a margem é mais redonda, para sobrar canto; a trilha, mais quadrada.
const FORMA = 2.7, FORMA_MARGEM = 2.5;
const contorno = (g, n = FORMA) => 1 / (Math.abs(Math.cos(g)) ** n + Math.abs(Math.sin(g)) ** n) ** (1 / n);
const riscar = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
const PAREDE = 46, AGUA = 25; // altura do paredão e água livre até a margem
// Modo extremo: o mesmo rio, com uma volta a mais no redemoinho e tempestade.
const EXTREMO = 150;

// meio: metade do espaço do centro, de onde sai o quanto cada volta pode ocupar. ilha: metade do lado da ilha, que pode ser menor.
function tracar(L, H, casas, meio, ilha = meio) {
  const voltas = casas === EXTREMO ? 2.9 : 1.9, larga = voltas + 0.75, alta = voltas + 0.4; // quantas passadas cabem de cada lado
  const mx = L / 2, my = (H + PAREDE) / 2 - 2; // meio do rio
  const passada = Math.min(88, (L / 2 - 26 - AGUA + 11 - meio) / larga, ((H - PAREDE) / 2 - 22 - AGUA + 11 - meio * 0.94) / alta);
  const faixa = passada - 11, precisa = passada * larga + AGUA - 11 + meio;
  const A = Math.max(precisa, L / 2 - 62), B = Math.max(passada * alta + AGUA - 11 + meio * 0.94, (H - PAREDE) / 2 - 36);
  // A espiral encolhe enquanto gira; estes desvios a deixam centrada dentro da margem.
  const cx = mx + passada * 0.25, cy = my + passada * 0.25, a = A - AGUA - faixa / 2 + passada * 0.25, b = B - AGUA - faixa / 2 + passada * 0.5;
  const espiral = (volta, fora = 0) => {
    const g = Math.PI + volta * 2 * Math.PI, r = contorno(g), menos = volta * passada - fora;
    return [cx + (a - menos) * r * Math.cos(g), cy + (b - menos) * r * Math.sin(g)];
  };
  const N = 900, pts = Array.from({ length: N + 1 }, (_, i) => espiral((voltas * i) / N));
  const soma = [0];
  for (let i = 1; i <= N; i++) soma.push(soma[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const passo = soma[N] / (casas + 1);
  function em(d, lado = 0) {
    d = Math.min(Math.max(d, 0), soma[N]);
    let i = 0, j = N;
    while (j - i > 1) { const m = (i + j) >> 1; soma[m] <= d ? (i = m) : (j = m); }
    const t = (d - soma[i]) / (soma[j] - soma[i]), [p, q] = [pts[i], pts[j]], ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
    return [p[0] + (q[0] - p[0]) * t - Math.sin(ang) * lado, p[1] + (q[1] - p[1]) * t + Math.cos(ang) * lado];
  }
  // Água livre entre a última volta e a ilha, na altura e na largura da ilha: esquerda, direita, cima e baixo.
  const lago = { 'lago-e': 0, 'lago-d': L, 'lago-c': 0, 'lago-b': H };
  for (let v = voltas - 1; v <= voltas; v += 0.01) {
    const [x, y] = espiral(v, -faixa / 2 - 4);
    if (Math.abs(y - cy) < ilha * 0.45) x < cx ? (lago['lago-e'] = Math.max(lago['lago-e'], x)) : (lago['lago-d'] = Math.min(lago['lago-d'], x));
    if (Math.abs(x - cx) < ilha * 0.45) y < cy ? (lago['lago-c'] = Math.max(lago['lago-c'], y)) : (lago['lago-b'] = Math.min(lago['lago-b'], y));
  }
  return { voltas, lago, mx, my, A, B, cx, cy, meio: ilha, faixa, passada, passo, espiral, em, casa: (n) => em((n + 0.5) * passo) };
}

// Peças do cenário, com a base em 0,0. O tamanho vem de quem coloca.
const PECAS = {
  araucaria: '<ellipse class="chao" cx="5" cy="1" rx="20" ry="6"/><path fill="#6d4a30" d="M-3 1L-2 -50H2L4 1Z"/><g fill="url(#pinho)"><path d="M0 -44Q-26 -40 -30 -58 -20 -52 0 -52 20 -52 30 -58 26 -40 0 -44Z"/><path d="M0 -54Q-20 -51 -23 -66 -14 -61 0 -61 14 -61 23 -66 20 -51 0 -54Z"/></g><g fill="#2c6b44"><circle cx="-29" cy="-58" r="6"/><circle cx="29" cy="-58" r="6"/><circle cx="-22" cy="-67" r="5"/><circle cx="22" cy="-67" r="5"/><ellipse cy="-66" rx="9" ry="5"/></g>',
  arvore: '<ellipse class="chao" cx="5" cy="1" rx="22" ry="7"/><path fill="#7d5636" d="M-4 1L-3 -20H3L5 1Z"/><circle cx="0" cy="-34" r="20" fill="url(#copa)"/><circle cx="-13" cy="-25" r="12" fill="url(#copa)"/><circle cx="13" cy="-26" r="13" fill="url(#copa)"/><circle cx="-6" cy="-41" r="7" fill="#fff" opacity=".13"/>',
  palmeira: '<ellipse class="chao" cx="7" cy="1" rx="20" ry="6"/><path fill="none" stroke="#9a714a" stroke-width="6" stroke-linecap="round" d="M0 0Q-5 -22 4 -44"/><g fill="url(#pinho)"><path d="M4 -46Q-14 -62 -26 -42 -12 -50 4 -46Z"/><path d="M4 -46Q22 -64 34 -44 19 -51 4 -46Z"/><path d="M4 -46Q-10 -44 -16 -24 -5 -36 4 -46Z"/><path d="M4 -46Q19 -44 24 -25 14 -37 4 -46Z"/><path d="M4 -46Q0 -66 16 -70 12 -56 4 -46Z"/></g>',
  pedra: '<ellipse class="chao" cx="4" cy="1" rx="19" ry="5"/><path fill="url(#rocha)" d="M-17 0Q-19 -13 -7 -17 4 -22 12 -13 19 -8 16 0Z"/><path fill="#fff" opacity=".18" d="M-10 -11Q-4 -17 5 -15 -2 -12 -6 -7Z"/>',
  moita: '<ellipse class="chao" cx="3" cy="1" rx="21" ry="5"/><path fill="url(#copa)" d="M-20 0Q-24 -12 -13 -14 -9 -24 2 -20 12 -24 16 -13 24 -10 19 0Z"/>',
  barraca: '<ellipse class="chao" cx="4" cy="2" rx="42" ry="8"/><path fill="#6d7f3f" d="M-36 0L-24 -30H20L36 0Z"/><path fill="#55652f" d="M-36 0L-24 -30 -10 0Z"/><path fill="#3a4620" d="M-29 0L-24 -19 -17 0Z"/><g fill="#8b9b52"><path d="M-8 -26q8 -4 13 2t-6 7-11-3ZM12 -13q8 -3 11 3t-8 5-9-4Z"/></g><g fill="#4a5829"><path d="M-3 -10q7 -4 10 1t-6 5-7-3ZM11 -26q6 -2 8 2t-6 3-5-3Z"/></g><circle cx="7" cy="-15" r="5.5" fill="#fff"/><path fill="#c0322a" d="M5.5 -19h3v2.500H11v3H8.500V-11h-3v-2.500H3v-3h2.500Z"/>',
  jipe: '<ellipse class="chao" cx="2" cy="2" rx="38" ry="7"/><path fill="#5f7136" d="M-33 -6V-20H-10L-4 -33H16V-20H30Q34 -19 34 -14V-6Z"/><path fill="#a9d3d8" d="M-1 -30L-6 -20H6V-30Z"/><path fill="#495829" d="M-33 -12H34V-6H-33Z"/><path fill="none" stroke="#495829" stroke-width="2.5" d="M16 -33V-20M-30 -20V-29H-12"/><g fill="#22261b"><circle cx="-20" cy="-4" r="8.5"/><circle cx="21" cy="-4" r="8.5"/></g><g fill="#a5ad8e"><circle cx="-20" cy="-4" r="3.5"/><circle cx="21" cy="-4" r="3.5"/></g><path fill="#fff" d="M11 -18l1.5 3.2 3.5.4-2.6 2.3.7 3.5-3.1-1.7-3.1 1.7.7-3.5-2.6-2.3 3.5-.4Z"/><circle cx="32" cy="-15" r="2.2" fill="#ffe28a"/>',
  torre: '<ellipse class="chao" cx="5" cy="1" rx="24" ry="6"/><path fill="none" stroke="#7b5a38" stroke-width="3.5" d="M-15 0L-10 -42M15 0L10 -42M-14 -8L11 -34M14 -8L-11 -34M-13 -21H13"/><path fill="#8d6a43" d="M-17 -46H17V-40H-17Z"/><path fill="#a98253" d="M-15 -56H15V-46H-15Z"/><path stroke="#7b5a38" stroke-width="2.5" d="M-14 -56V-68M14 -56V-68"/><path fill="#5f7136" d="M-21 -66L0 -80 21 -66Z"/><path fill="#495829" d="M0 -80L21 -66H6Z"/>',
  mastro: '<ellipse class="chao" cx="3" cy="1" rx="13" ry="4"/><path fill="#c9ccc0" d="M-1.5 0V-72H1.500V0Z"/><circle cy="-73" r="2.8" fill="#f5b81f"/><path fill="#1f8a45" d="M2 -70Q15 -74 24 -69T44 -69V-43Q33 -40 24 -44T2 -44Z"/><path fill="#f7cf2e" d="M23 -67L40 -57 23 -47 6 -57Z"/><circle cx="23" cy="-57" r="6.5" fill="#21468b"/><path fill="none" stroke="#fff" stroke-width="1.5" d="M17 -58Q23 -60 29 -55"/><path fill="#8d8f80" d="M-7 0h14v-5h-14Z"/>',
  sacos: '<ellipse class="chao" cx="2" cy="2" rx="30" ry="5"/><g fill="#c7ab74" stroke="#8f7645" stroke-width="1.3"><rect x="-28" y="-9" width="19" height="10" rx="5"/><rect x="-9" y="-9" width="19" height="10" rx="5"/><rect x="10" y="-9" width="19" height="10" rx="5"/><rect x="-19" y="-18" width="19" height="10" rx="5"/><rect x="0" y="-18" width="19" height="10" rx="5"/></g>',
};
const ALTURAS = { araucaria: 66, arvore: 46, palmeira: 58, pedra: 14, moita: 18, barraca: 28, jipe: 30, torre: 74, mastro: 70, sacos: 14 };
const LARGURAS = { araucaria: 20, barraca: 34, jipe: 33, sacos: 27, torre: 16, mastro: 22 };
const MATA = ['arvore', 'araucaria', 'moita', 'arvore', 'palmeira', 'araucaria', 'pedra', 'arvore', 'moita'];
const VERGA = ['araucaria', 'arvore', 'palmeira', 'moita']; // o que o vento da tempestade entorta
const TONS = `<defs>
  <radialGradient id="copa" cx=".35" cy=".25" r=".85"><stop offset="0" stop-color="#93bb55"/><stop offset=".55" stop-color="#5a8a3e"/><stop offset="1" stop-color="#335f34"/></radialGradient>
  <linearGradient id="pinho" x1="0" x2="1"><stop offset="0" stop-color="#5c9a55"/><stop offset="1" stop-color="#245b40"/></linearGradient>
  <linearGradient id="rocha" x1="0" x2=".5" y2="1"><stop offset="0" stop-color="#a37a62"/><stop offset="1" stop-color="#5e4238"/></linearGradient>
  <linearGradient id="queda" x1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ed2dc"/><stop offset=".35" stop-color="#e2f6f8"/><stop offset="1" stop-color="#fff"/></linearGradient>
  <radialGradient id="clareira"><stop offset="0" class="clara"/><stop offset="1" class="clara" stop-opacity="0"/></radialGradient>
  <linearGradient id="poente" x1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ceu-alto)"/><stop offset=".6" stop-color="var(--ceu-baixo)"/></linearGradient>
  <clipPath id="cartao"><rect x="-88" y="-106" width="176" height="106" rx="11"/></clipPath>
  <radialGradient id="fundo-rio"><stop offset="0" stop-color="var(--fundo-rio)"/><stop offset=".45" stop-color="var(--fundo-rio)" stop-opacity=".75"/><stop offset="1" stop-color="var(--fundo-rio)" stop-opacity="0"/></radialGradient></defs>`;

// Lugares de Guaíra e região, desenhados a partir de como são de verdade. Base no meio de baixo; larg x alt.
const repetir = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const MARCOS = [
  // Barragem de concreto com os condutos brancos em fila e o vertedouro ao lado.
  { nome: 'Itaipu', larg: 176, alt: 106, canto: [1, 0], arte: `<path fill="#4b86a0" d="M-88 -66H88V-40H-88Z"/><path fill="#b9b6ab" d="M-88 -76H88V-10H-34L-40 -4H-88Z"/><path fill="#d9d6ca" d="M-88 -80H88V-72H-88Z"/>
    <g fill="#98958a">${repetir(12, (i) => `<path d="M${-28 + i * 9.7} -72h4.500v60h-4.500Z"/>`)}</g><g fill="#f4f3ec" stroke="#8b887d" stroke-width=".8">${repetir(11, (i) => `<path d="M${-23.5 + i * 9.7} -60h5.200l1.5 48h-8.200Z"/>`)}</g>
    <path fill="#efede4" d="M-32 -16H88V0H-32Z"/><path fill="#8d8a7f" d="M-32 -4H88V0H-32Z"/><path fill="#4aa3b5" d="M-88 -6H-32V0H-88Z"/><g fill="#5c7f8c">${repetir(15, (i) => `<path d="M${-28 + i * 7.7} -12h4v5h-4Z"/>`)}</g>
    <g fill="#fff">${repetir(3, (i) => `<path d="M${-84 + i * 16} -70h12l-1 66h-14Z"/>`)}<circle cx="-82" cy="-3" r="7"/><circle cx="-70" cy="-1" r="8"/><circle cx="-57" cy="-3" r="8"/><circle cx="-45" cy="-1" r="7"/></g><g stroke="#a9d5de" stroke-width="1.5">${repetir(6, (i) => `<path d="M${-80 + i * 8} -62v50"/>`)}</g>
    <g fill="none" stroke="#c2452f" stroke-width="2.5">${repetir(3, (i) => `<path d="M${-10 + i * 36} -80v-8h10"/>`)}</g>` },
  // Dois degraus de água em ferradura, a mata no alto, a passarela e o arco-íris.
  { nome: 'Cataratas do Iguaçu', larg: 176, alt: 106, canto: [0, 0], arte: `<path fill="#3c7443" d="M-88 -58Q-80 -84 -60 -78 -44 -92 -22 -80 0 -92 22 -80 44 -92 62 -78 82 -84 88 -58Z"/><path fill="url(#rocha)" d="M-88 -62Q-40 -70 0 -56 40 -70 88 -62V0H-88Z"/>
    <g fill="#fff">${[[-84, 20, -62], [-58, 24, -64], [-28, 20, -60], [-5, 13, -56], [11, 20, -60], [36, 24, -64], [66, 20, -62]].map(([x, w, y]) => `<path d="M${x} ${y}h${w}l1 27h-${w + 2}Z"/>`).join('')}</g><path fill="#4d8a4a" d="M-88 -36Q-44 -42 0 -30 44 -42 88 -36V-30Q44 -34 0 -23 -44 -34 -88 -30Z"/>
    <g fill="#eefafc">${[[-78, 26, -30], [-44, 28, -28], [-9, 18, -23], [17, 28, -28], [53, 26, -30]].map(([x, w, y]) => `<path d="M${x} ${y}h${w}l2 24h-${w + 4}Z"/>`).join('')}</g><g stroke="#9fd3de" stroke-width="1.4">${repetir(20, (i) => `<path d="M${-80 + i * 8.3} ${-56 + (i % 3) * 2}v14m1 12v14"/>`)}</g>
    <path fill="#63b3c2" d="M-88 -5Q0 -14 88 -5V0H-88Z"/><g fill="#fff" opacity=".9">${repetir(13, (i) => `<circle cx="${-80 + i * 13.3}" cy="${-5 - (i % 2) * 3}" r="${7 + (i % 3)}"/>`)}</g>
    <g class="arco-iris" fill="none" stroke-width="3" opacity=".75"><path stroke="#f0645a" d="M-46 -6A48 48 0 0 1 50 -6"/><path stroke="#ffd34d" d="M-43 -6A45 45 0 0 1 47 -6"/><path stroke="#5ec27a" d="M-40 -6A42 42 0 0 1 44 -6"/><path stroke="#4a86d8" d="M-37 -6A39 39 0 0 1 41 -6"/></g>
    <path fill="none" stroke="#7a5236" stroke-width="3" d="M88 -13H50M54 -13v11M66 -13v11M78 -13v11"/><path fill="none" stroke="#7a5236" stroke-width="1.5" d="M88 -21H50v8M60 -21v8M70 -21v8M80 -21v8"/>` },
  // Os saltos entre ilhotas de pedra, com a ponte pênsil de tábuas por cima.
  { nome: 'Sete Quedas', larg: 176, alt: 106, canto: [0, 1], arte: `<path fill="#5fb0c0" d="M-88 -58Q0 -70 88 -58V-40H-88Z"/><path fill="#5a3b33" d="M-88 -50L-70 -56 -52 -48 -30 -55 -6 -47 18 -55 42 -48 66 -56 88 -50V0H-88Z"/>
    <g fill="#fff">${[[-84, 13, 0], [-61, 15, 6], [-36, 13, 2], [-13, 18, 8], [15, 13, 2], [38, 15, 6], [64, 14, 0]].map(([x, w, d]) => `<path d="M${x} ${-50 + d}q${w / 2} -4 ${w} 0l2 ${40 - d}h-${w + 4}Z"/>`).join('')}</g><g stroke="#8fcbd8" stroke-width="1.5">${[-80, -75, -56, -51, -32, -27, -7, -2, 19, 24, 43, 48, 69, 74].map((x) => `<path d="M${x} -40v28"/>`).join('')}</g>
    <g fill="url(#rocha)"><path d="M-72 0L-68 -34 -62 -38 -58 0ZM-46 0L-44 -30 -38 -35 -34 0ZM-24 0L-21 -36 -15 -32 -12 0ZM6 0L8 -34 13 -37 18 0ZM29 0L31 -30 37 -35 40 0ZM54 0L57 -36 62 -32 66 0Z"/></g><path fill="#4aa3b5" d="M-88 -9Q-40 -14 0 -8 40 -14 88 -9V0H-88Z"/><g fill="#fff" opacity=".9">${repetir(14, (i) => `<circle cx="${-82 + i * 12.6}" cy="${-8 + (i % 2) * 3}" r="${6 + (i % 3)}"/>`)}</g>
    <g fill="none" stroke="#6b4228"><path stroke-width="3" d="M-82 -66Q0 -44 82 -66"/><path stroke-width="1.5" d="M-82 -78Q0 -56 82 -78${repetir(15, (i) => { const t = -0.93 + i * 0.133; return `M${(82 * t).toFixed(1)} ${(-55 - 11 * t * t).toFixed(1)}v-12`; })}"/><path stroke-width="5" d="M-83 -52V-82M83 -52V-82"/></g>` },
  // Baixa e muito comprida, com muitos pilares e a subida no meio, o "tobogã".
  { nome: 'Ponte Ayrton Senna', larg: 176, alt: 106, canto: [1, 1], arte: `<path fill="#4aa3b5" d="M-92 -30Q-40 -36 0 -32 50 -36 92 -30V0H-92Z"/><path fill="#5e9a55" d="M-92 -42Q-80 -50 -66 -42L-58 -31H-92ZM92 -42Q80 -50 68 -42L60 -31H92Z"/><path fill="none" stroke="#fff" stroke-width="1.5" opacity=".6" d="M-70 -14q6 -4 12 0t12 0M-20 -7q6 -4 12 0t12 0M30 -16q6 -4 12 0t12 0M56 -5q6 -4 12 0t12 0"/>
    <g stroke="#a9a598" stroke-width="4">${repetir(17, (i) => { const x = -84 + i * 10.5, y = -40 - 22 * Math.exp(-((x / 30) ** 2)); return `<path d="M${x} ${y.toFixed(1)}V${-20 + Math.abs(x) / 14}"/>`; })}</g>
    <path fill="none" stroke="#7f7b70" stroke-width="10" d="M-92 -39H-58C-34 -39 -26 -61 0 -61S34 -39 58 -39H92"/><path fill="none" stroke="#e9e6da" stroke-width="7" d="M-92 -42H-58C-34 -42 -26 -64 0 -64S34 -42 58 -42H92"/><path fill="none" stroke="#d99a1c" stroke-width="1.3" stroke-dasharray="5 4" d="M-92 -42H-58C-34 -42 -26 -64 0 -64S34 -42 58 -42H92"/>
    <g transform="translate(62 -45)"><g class="carro volta"><path fill="#c2452f" d="M-17 -12H1V0H-17Z"/><path fill="#f1efe6" d="M2 -9H8L11 -4V0H2Z"/><circle cx="-12" cy="0" r="2.5" fill="#22261b"/><circle cx="6" cy="0" r="2.5" fill="#22261b"/></g></g><g transform="translate(-52 -45)"><g class="carro"><path fill="#f5b81f" d="M-9 -4L-5 -9H4L8 -4V0H-9Z"/><circle cx="-5" cy="0" r="2.2" fill="#22261b"/><circle cx="4" cy="0" r="2.2" fill="#22261b"/></g></g>` },
  { nome: 'Três Fronteiras', larg: 62, alt: 78, lado: [1, .65], arte: `<ellipse class="chao" cx="3" cy="0" rx="27" ry="6"/><path fill="#d8d3c2" d="M-22 -7H22V1H-22ZM-15 -13H15V-7H-15Z"/><path fill="#1f8a45" d="M-10 -13L-6 -68H6L10 -13Z"/><path fill="#f7cf2e" d="M-8.8 -30L-7.4 -50H7.400L8.8 -30Z"/><path fill="#176d36" d="M-6 -68L0 -78 6 -68Z"/><path fill="#000" opacity=".14" d="M2 -68H6L10 -13H3Z"/>` },
  { nome: 'Igrejinha de Pedra', larg: 66, alt: 76, lado: [0, .65], arte: `<ellipse class="chao" cx="3" cy="0" rx="32" ry="6"/><path fill="#9b8a76" d="M-28 0V-32L0 -54 28 -32V0Z"/><g fill="#7f6f5e">${[[-24, -8], [-12, -16], [14, -10], [-22, -24], [16, -26], [-8, -38], [20, -16], [4, -44], [-20, -32]].map(([x, y]) => `<path d="M${x} ${y}h8v5h-8Z"/>`).join('')}</g><g fill="#b9a893">${[[-16, -7], [18, -4], [-14, -27], [8, -36], [12, -20]].map(([x, y]) => `<path d="M${x} ${y}h7v4h-7Z"/>`).join('')}</g><path fill="#8a3f2c" d="M-33 -29L0 -57 33 -29 30 -25 0 -50 -30 -25Z"/><path fill="#4a2f20" d="M-7 0V-14A7 7 0 0 1 7 -14V0Z"/><circle cy="-31" r="5" fill="#f5cf6a"/><path stroke="#f3efe2" stroke-width="3" d="M0 -57V-76M-6 -69H6"/>` },
];
// O que aparece quando alguém toca no lugar.
const jatos = (xs, y, w, h) => xs.map((x, i) => `<path class="jato" style="--i:${i}" d="M${x} ${y}h${w}l3 ${h}h-${w + 6}Z"/>`).join('');
const nevoa = (y, n = 7) => `<g class="nevoa">${repetir(n, (i) => `<circle style="--i:${i}" cx="${-75 + (i * 150) / (n - 1)}" cy="${y}" r="17"/>`)}</g>`;
const arco = (r, cor) => `<path pathLength="1" stroke="${cor}" d="M${-r} 0A${r} ${r} 0 0 1 ${r} 0"/>`;
const bandeira = (x, cores, i) => `<g transform="translate(${x} -78)"><g class="bandeira" style="--i:${i}"><path stroke="#e9e6da" stroke-width="2" d="M0 0V-34"/>${cores.map((c, k) => `<path fill="${c}" d="M1 ${-34 + k * 6}h24v6H1Z"/>`).join('')}</g></g>`;
const REACOES = {
  Itaipu: `${jatos([-86, -70, -54], -72, 15, 68)}${nevoa(-4)}`,
  'Cataratas do Iguaçu': `<g class="arco" transform="translate(0 -4)">${[['#f0645a', 78], ['#f6a04d', 73], ['#ffd34d', 68], ['#5ec27a', 63], ['#4a86d8', 58], ['#8a5fc0', 53]].map(([c, r]) => arco(r, c)).join('')}</g>${nevoa(-8)}`,
  'Sete Quedas': `${jatos([-84, -61, -36, -13, 15, 38, 64], -46, 14, 40)}${nevoa(-6)}`,
  'Ponte Ayrton Senna': '',
  'Três Fronteiras': `${bandeira(-42, ['#1f8a45', '#f7cf2e', '#1f8a45'], 0)}${bandeira(-12, ['#75aadb', '#fff', '#75aadb'], 1)}${bandeira(18, ['#d52b1e', '#fff', '#0038a8'], 2)}`,
  'Igrejinha de Pedra': `<g class="sino"><path fill="#f5b81f" stroke="#a87407" stroke-width="1.5" d="M-11 -78q3 -3 3 -11a8 8 0 0 1 16 0q0 8 3 11Z"/><circle cy="-76" r="3" fill="#a87407"/></g><g class="badaladas"><path d="M-17 -96q-7 7 0 14M17 -96q7 7 0 14"/><path d="M-24 -101q-11 12 0 24M24 -101q11 12 0 24"/></g>`,
};
// Nome do lugar numa plaquinha, sempre do mesmo tamanho para dar para ler.
const placa = ({ nome, x, y }, L) => { const w = nome.length * 8.3 + 16; return `<g class="placa" transform="translate(${Math.min(Math.max(x, w / 2 + 3), L - w / 2 - 3).toFixed(1)} ${(y + 11).toFixed(1)})"><rect x="${-w / 2}" y="-10" width="${w}" height="20" rx="6"/><text y="5">${nome}</text></g>`; };

// Contorno da margem, com o recorte irregular das pedras.
function margem({ mx, my, A, B }, dy = 0) {
  return `${riscar(Array.from({ length: 120 }, (_, i) => {
    const g = (i / 120) * 2 * Math.PI, r = contorno(g, FORMA_MARGEM), onda = Math.sin(g * 9) * 4 + Math.sin(g * 23) * 2;
    return [mx + (A + onda) * r * Math.cos(g), my + (B + onda) * r * Math.sin(g) + dy];
  }))}Z`;
}
const PAREDAO = [[1, '#c98f6a'], [0.86, '#96614c'], [0.62, '#7d4e40'], [0.42, '#8b5846'], [0.2, '#613b34']];

// Laje de pedra: um trecho da faixa com os cantos levemente tortos.
function laje(via, n, r) {
  const { passo, faixa, em } = via, d0 = n * passo + 2.5, d1 = (n + 1) * passo - 2.5, torto = () => (r() - 0.5) * 5;
  const lado = (meia, de, ate) => Array.from({ length: 7 }, (_, i) => em(de + ((ate - de) * i) / 6, meia));
  return `${riscar([...lado(-faixa / 2 + torto(), d0, d1), ...lado(faixa / 2 + torto(), d1, d0)])}Z`;
}

function queda({ x, topo, fundo }, larga, r) {
  const a = x - larga / 2, alto = fundo - topo;
  let fios = '', espuma = '';
  for (let t = 0.12; t < 0.95; t += 0.15) fios += `M${(a + larga * t).toFixed(1)} ${(topo + 5).toFixed(1)}v${(alto * (0.6 + r() * 0.3)).toFixed(1)}`;
  for (let t = -0.06; t <= 1.07; t += 0.14) espuma += `<circle cx="${(a + larga * t).toFixed(1)}" cy="${(fundo + r() * 7).toFixed(1)}" r="${(7 + r() * 6).toFixed(1)}"/>`;
  return `<g class="salto"><path fill="url(#queda)" d="M${a.toFixed(1)} ${topo.toFixed(1)}q${larga / 2} -9 ${larga} 0l4 ${alto.toFixed(1)}h-${larga + 8}Z"/><path class="fios" d="${fios}"/><g class="espuma">${espuma}</g></g>`;
}

// O rio no meio da mata: cinco cascatas despejam no redemoinho, e em volta ficam os lugares da região.
const DO_PARANA = { pecas: PECAS, alturas: ALTURAS, larguras: LARGURAS, mata: MATA, marcos: MARCOS, reacoes: REACOES, paredao: PAREDAO, tropa: [['mastro', 0, 0], ['torre', 1, 0], ['barraca', 0, 1], ['jipe', 1, 1], ['sacos', 1, 1], ['sacos', 0, 0]], ilha: [['mastro', -0.45, -0.05], ['torre', 0.5, 0.1], ['barraca', -0.1, 0.62], ['araucaria', 0.05, -0.12], ['sacos', 0.62, 0.68]] };
// O que for null em PECAS_RIO (palmeira, árvore, moita) é a mesma peça dos dois cenários.
const DO_RIO = { pecas: { ...PECAS, ...Object.fromEntries(Object.entries(PECAS_RIO).filter(([, p]) => p)) }, alturas: { ...ALTURAS, ...ALTURAS_RIO }, larguras: { ...LARGURAS, ...LARGURAS_RIO }, mata: MATA_RIO, marcos: MARCOS_RIO, reacoes: REACOES_RIO, paredao: PAREDAO_RIO, tropa: TROPA_RIO, ilha: ILHA_RIO };
function cenario(L, H, via, comQuadro, extremo, rio) {
  const C = rio ? DO_RIO : DO_PARANA;
  const r = sorteador(4177), { mx, my, A, B, cx, cy, meio, espiral } = via;
  let gramado = '', capim = '', giros = '';
  for (let i = 0; i < 9; i++) gramado += `<ellipse cx="${(r() * L).toFixed()}" cy="${(r() * H).toFixed()}" rx="${(130 + r() * 150).toFixed()}" ry="${(70 + r() * 80).toFixed()}" fill="url(#clareira)"/>`;
  for (let i = 0; i < 150; i++) capim += `M${(r() * L).toFixed()} ${(r() * H).toFixed()}l-3 -7m3 7v-9m0 9l3 -7`;
  // Correnteza: riscos que acompanham a espiral entre uma volta e outra.
  for (const fora of [0.5, 0.42, 0.62]) for (let v = -0.02; v < via.voltas + 0.5;) {
    const ate = v + 0.02 + r() * 0.07;
    giros += riscar(Array.from({ length: 9 }, (_, i) => espiral(v + ((ate - v) * i) / 8, via.passada * fora)));
    v = ate + 0.015 + r() * 0.05;
  }
  const quedas = [-0.52, -0.27, 0, 0.27, 0.52].map((f) => {
    const x = mx + A * f, y = my - B * (1 - Math.abs(f) ** FORMA_MARGEM) ** (1 / FORMA_MARGEM);
    return { x, topo: y - PAREDE - 3, fundo: y + 9 };
  });
  const naAgua = (x, y, folga) => Math.abs((x - mx) / (A + folga)) ** FORMA_MARGEM + Math.abs((y - my) / (B + folga)) ** FORMA_MARGEM < 1;
  // Marcos nos cantos; os dois pequenos, nas laterais. O tamanho é o maior que cabe fora da água.
  const marcos = [], postas = [];
  for (const { nome, arte, larg, alt, canto, lado } of C.marcos) {
    for (let esc = 1.5; esc > 0.45; esc -= 0.04) {
      const w = larg * esc, h = alt * esc, x = canto ? (canto[0] ? L - w / 2 - 8 : w / 2 + 8) : lado[0] ? L - w / 2 - 4 : w / 2 + 4;
      const base = canto ? (canto[1] ? H - 26 : h + 9) : my + B * lado[1];
      const dentro = x > L / 2 ? x - w / 2 : x + w / 2;
      if ([base + 20, base - h].some((y) => [0, -PAREDE].some((d) => naAgua(dentro, y - d, 0))) || marcos.some((m) => Math.abs(m.x - x) < (m.w + w) / 2 + 6 && base + 24 > m.y - m.h && base - h < m.y + 24)) continue;
      marcos.push({ nome, arte, moldura: !!canto, x, y: base, esc, w, h });
      break;
    }
  }
  // Procura lugar livre na terra, perto de um canto (toques militares) ou em qualquer parte (mata).
  const tentar = (nome, vezes, esc, canto) => {
    const alto = C.alturas[nome] * esc, largo = (C.larguras[nome] ?? 13) * esc;
    for (let i = 0; i < vezes; i++) {
      const x = canto ? canto[0] * L + (1 - 2 * canto[0]) * r() * L * 0.45 : r() * L, y = canto ? canto[1] * H + (1 - 2 * canto[1]) * r() * H * 0.45 : r() * (H + 40);
      if (canto && (x < largo + 5 || x > L - largo - 5 || y < alto + 5 || y > H - 5)) continue; // militares sempre inteiros
      if ([-largo, 0, largo].some((dx) => naAgua(x + dx, y, 8) || naAgua(x + dx, y + PAREDE, 8) || naAgua(x + dx, y - alto, 0))) continue;
      if (marcos.some((m) => Math.abs(m.x - x) < m.w / 2 + largo && y > m.y - m.h - 2 && y - alto < m.y + 24)) continue;
      if (quedas.some((q) => Math.abs(q.x - x) < 34 + largo && y > q.topo - 8 && y - alto < q.fundo)) continue;
      if (postas.some((o) => Math.hypot(o.x - x, (o.y - y) * 1.6) < o.largo + largo + 3)) continue;
      postas.push({ nome, x, y, esc, largo });
      return true;
    }
    return false;
  };
  for (const [nome, ...canto] of C.tropa) {
    [1, 0.8, 0.64, 0.5].some((esc) => tentar(nome, 160, esc, canto));
  }
  for (let i = 0; i < 90; i++) tentar(C.mata[i % C.mata.length], 40, 0.55 + r() * 0.34);
  if (!comQuadro) for (const [nome, x, y] of C.ilha) postas.push({ nome, x: cx + x * meio, y: cy + y * meio, esc: meio / 118 });
  postas.sort((p, q) => p.y - q.y);
  const ilha = (dy, folga) => `x="${(cx - meio - folga).toFixed(1)}" y="${(cy - meio * 0.94 - folga + dy).toFixed(1)}" width="${((meio + folga) * 2).toFixed(1)}" height="${((meio * 0.94 + folga) * 2).toFixed(1)}" rx="${(meio * 0.3).toFixed()}"`;
  return `${TONS}${rio ? CALCADAO : ''}<rect class="grama" width="${L}" height="${H}"/>${gramado}<path class="capim" d="${capim}"/>
    <g class="paredao">${C.paredao.map(([f, cor]) => `<path fill="${cor}" d="${margem(via, -PAREDE * f)}"/>`).join('')}</g>
    <path class="praia" d="${margem(via, 5)}"/><path class="agua" d="${margem(via)}"/><path class="fundo-rio" d="${margem(via)}"/><clipPath id="recorte-rio"><path d="${margem(via)}"/></clipPath><path class="giros" clip-path="url(#recorte-rio)" d="${giros}"/>${extremo ? `<path class="mares" clip-path="url(#recorte-rio)" d="${mares(via)}"/>` : ''}
    ${quedas.map((q) => (rio ? [-20, 20].map((d) => `<g class="peca" transform="translate(${(q.x + d).toFixed(1)} ${(q.fundo - 15 - Math.abs(d + 20) * 0.08).toFixed(1)}) scale(.62)">${C.pecas.guardasol}</g>`).join('') : queda(q, Math.min(62, A * 0.17), r))).join('')}
    <rect class="ilha-pedra" ${ilha(8, 3)}/><rect class="ilha" ${ilha(0, 3)}/>
    ${postas.map((o) => `<g class="peca" transform="translate(${o.x.toFixed()} ${o.y.toFixed()}) scale(${o.esc.toFixed(2)})${extremo && !rio && VERGA.includes(o.nome) ? ' skewX(-11)' : ''}">${C.pecas[o.nome]}</g>`).join('')}
    ${marcos.map((m) => `<g class="lugar" data-lugar="${m.nome}" role="button" tabindex="0" aria-label="${m.nome}"><g class="peca" transform="translate(${m.x.toFixed(1)} ${m.y.toFixed(1)}) scale(${m.esc.toFixed(2)})">${m.moldura ? `<rect class="cartao" x="-91" y="-109" width="182" height="112" rx="14"/><g clip-path="url(#cartao)"><rect x="-88" y="-106" width="176" height="106" fill="url(#poente)"/>${m.arte}<g class="reacao">${C.reacoes[m.nome]}</g></g>` : `${m.arte}<g class="reacao">${C.reacoes[m.nome]}</g>`}</g>${placa(m, L)}</g>`).join('')}${extremo && !rio ? nuvens(via) : ''}`;
}

// O jeito de andar de cada um. v: casas por segundo.
const ANDAR = { vermelho: 'voa', roxo: 'pula', verde: 'nada' };
const PASSOS = { corre: { v: 7 }, voa: { v: 8 }, pula: { v: 4.6 }, nada: { v: 5.5 }, corrente: { v: 3 }, voragem: { v: 1.8 } };
const SONO = 25_000; // quanto tempo sem vez até dar sono
const { sin, abs, PI } = Math;

// aoTocarLugar(nome): alguém tocou num lugar do cenário.
// aoTrovejar(perto): caiu um raio no modo extremo. aoAtirar(qual): 'longe', 'perto' ou 'helicoptero', no modo Rio de Janeiro.
export function criarMapa(caixa, { aoTocarLugar, aoTrovejar, aoAtirar } = {}) {
  caixa.insertAdjacentHTML('afterbegin', '<svg class="mapa" role="group" aria-label="Tabuleiro"></svg><svg class="mapa vivo" aria-hidden="true"></svg>');
  // Duas camadas: o cenário, que é pesado e quase não muda, e os bichos por cima. Assim, quando um bicho
  // se mexe, o navegador não redesenha o cenário. Numa TV isso faz muita diferença.
  const svg = caixa.firstChild, vivo = svg.nextSibling, tempestade = criarTempestade(vivo, aoTrovejar), tiroteio = criarTiroteio(vivo, aoAtirar);
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const peoes = new Map(); // id -> { g, corpo, cor, p, lat, lon, esc, alvo, anda, ar, humores }
  let via, config, fila = [], quadro = 0, antes = 0, aoParar = null, festa = 0;

  // Entre duas casas o bicho vai em linha reta.
  function lugar(p) {
    const [x0, y0] = via.casa(Math.floor(p)), [x1, y1] = via.casa(Math.ceil(p)), t = p % 1;
    return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, dx: x1 - x0 };
  }

  function pintar() {
    if (!config) return;
    const { width, height } = caixa.getBoundingClientRect();
    if (!width || !height) return;
    // Espaço muito largo: o cenário alarga em vez de sobrar borda.
    const L = Math.round(Math.max(LARGURA, (ALTURA_MINIMA * width) / height));
    const H = Math.round(Math.min(1400, (L * height) / width));
    // Com o quadro de números no centro, a ilha cresce até caber um toque confortável.
    const escala = width / L, meio = config.quadro ? Math.min(Math.max(172, 138 / escala), L * 0.26, H * 0.24) : Math.min(L, H) * 0.14;
    // Com a janela lateral escondida, a ilha encolhe para sobrar água para os jogadores e os botões.
    const ilha = config.quadro && caixa.parentElement.classList.contains('solto') ? Math.min(meio, Math.max(140 / escala, meio * 0.7)) : meio;
    via = tracar(L, H, config.casas, meio, ilha);
    const medidas = { 'centro-x': via.cx, 'centro-y': via.cy, 'centro-lado': ilha * 2, ...via.lago };
    for (const [nome, v] of Object.entries(medidas)) caixa.parentElement.style.setProperty(`--${nome}`, `${(v * escala).toFixed(1)}px`);
    // Onde sobra mais água em volta do quadro: dos lados ou acima e abaixo.
    const { lago } = via, dosLados = Math.min(via.cx - lago['lago-e'], lago['lago-d'] - via.cx), emCima = Math.min(via.cy - lago['lago-c'], lago['lago-b'] - via.cy);
    caixa.parentElement.dataset.agua = dosLados >= emCima ? 'lados' : 'faixas';
    const r = sorteador(77), letra = Math.min(via.passo * 0.46, via.faixa * 0.42, 30);
    let sombras = '', lajes = '', marcas = '';
    for (let n = 0; n <= config.casas; n++) {
      const ponta = n === 0 || n === config.casas, d = laje(via, n, r), [x, y] = via.casa(n);
      sombras += d;
      lajes += `<path class="casa ${n === config.casas ? 'ponta base-final' : ponta ? 'ponta' : n % 10 ? `f${n % 3}` : n % 50 || !config.extremo ? 'dezena' : 'dezena cinquenta'}" d="${d}"/>`;
      marcas += `<text class="${ponta ? 'ponta-texto' : 'numero'}" x="${x.toFixed(1)}" y="${(y + letra * 0.36).toFixed(1)}" font-size="${(ponta ? Math.min(17, via.passo * 0.33) : n < 100 ? letra : letra * 0.84).toFixed(1)}">${ponta ? (n ? 'Base' : 'Início') : n}</text>`;
    }
    svg.setAttribute('viewBox', `0 0 ${L} ${H}`);
    svg.innerHTML = `${cenario(L, H, via, config.quadro, config.extremo, config.rio)}<path class="sombra-lajes" d="${sombras}"/>${lajes}${marcas}`;
    vivo.setAttribute('viewBox', `0 0 ${L} ${H}`);
    vivo.innerHTML = `<rect class="anoitece" width="${L}" height="${H}"/><g class="correntezas"></g><g class="peoes"></g><g class="festa"></g>`;
    tempestade.medir(L, H, via);
    tiroteio.medir(L, H, via, config.extremo);
    ordenar();
    for (const c of peoes.values()) posicionar(c);
  }

  // Quem está mais embaixo na tela fica na frente.
  function ordenar() {
    const camada = vivo.querySelector('.peoes');
    if (camada) camada.append(...[...peoes.values()].sort((a, b) => altura(a) - altura(b)).map((c) => c.g));
  }
  const altura = (c) => lugar(c.p).y + c.lat;

  function posicionar(c) {
    if (!via) return;
    const { x, y, dx } = lugar(c.p), t = c.p % 1, s = sin(t * PI);
    let pulo = c.ar * 44, giro = 0, sx = 1, sy = 1;
    if (c.anda === 'corre') { pulo = abs(sin(t * 2 * PI)) * 9; giro = sin(t * 2 * PI) * 8; sy = 1 + abs(sin(t * 2 * PI)) * 0.06; }
    if (c.anda === 'voa') { pulo += sin(c.tempo * 9) * 3; giro = 9 * c.rumo; }
    if (c.anda === 'pula') { pulo = s * 44; sy = 0.8 + s * 0.36; sx = 1.14 - s * 0.24; }
    if (c.anda === 'nada') { pulo = -3; giro = sin(c.p * 2 * PI) * 10; }
    if (c.anda === 'corrente') { pulo = 2 + sin(c.tempo * 7) * 5; giro = sin(c.tempo * 5) * 16; }
    if (c.anda === 'voragem') { giro = (c.tempo * 620) % 360; sx = sy = 0.86; }
    if (c.anda && dx) c.rumo = Math.sign(dx) * c.sentido;
    if (DE_PERFIL.includes(c.cor) && c.anda && c.rumo < 0) sx = -sx;
    c.g.setAttribute('transform', `translate(${(x + c.lon).toFixed(2)} ${(y + c.lat + 13 * c.esc).toFixed(2)}) scale(${c.esc.toFixed(3)})`);
    const eixo = c.anda === 'voragem' ? -28 : 0;
    const corpo = c.anda || c.ar ? `translate(0 ${(eixo - pulo).toFixed(1)}) rotate(${giro.toFixed(1)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(0 ${-eixo})` : '';
    if (corpo !== c.transforma) { c.corpo.setAttribute('transform', corpo); c.transforma = corpo; }
  }

  // Começo e fim de cada caminhada.
  function partir(c, passo) {
    const de = c.p;
    c.anda = passo.cena ?? ANDAR[c.cor] ?? 'corre';
    c.sentido = Math.sign(passo.ate - de) || 1;
    c.tempo = 0;
    c.pisada = Math.floor(de * 2);
    acordar(c);
    c.g.classList.add('andando', c.anda);
    vivo.querySelector('.peoes')?.append(c.g);
    if (['nada', 'corrente'].includes(c.anda)) c.enfeite = por(c.g, 'marola', marola);
    if (c.anda === 'voragem') c.enfeite = por(c.g, 'voragem-desenho', voragem, 0, false);
    if (c.anda === 'corrente') {
      const a = (de + 0.2) * via.passo, b = (passo.ate + 0.8) * via.passo;
      c.correnteza = por(vivo.querySelector('.correntezas'), 'correnteza', [-0.34, 0, 0.34].map((lado) => `<path d="${riscar(Array.from({ length: 40 }, (_, i) => via.em(a + ((b - a) * i) / 39, lado * via.faixa)))}"/>`).join(''));
    }
  }
  function chegar(c) {
    c.g.classList.remove('andando', c.anda);
    c.enfeite?.remove();
    c.correnteza?.remove();
    c.anda = c.enfeite = c.correnteza = null;
    cumprimentar(c);
  }

  // Quem para numa casa ocupada cumprimenta quem já estava lá.
  function cumprimentar(c) {
    if (calmo.matches || c.p === 0 || c.p === config.casas) return;
    const outros = [...peoes.values()].filter((o) => o !== c && o.p === c.p && !o.anda);
    if (!outros.length) return;
    const o = outros[0], [esq, dir] = c.alvo.lon <= o.alvo.lon ? [c, o] : [o, c], caes = [c, o].every((k) => CACHORROS.includes(k.cor));
    acordar(o);
    animar(esq, caes ? 'cheira-direita' : 'acena-direita', 2600);
    animar(dir, caes ? 'cheira-esquerda' : 'acena-esquerda', 2600);
    const { x, y } = lugar(c.p);
    por(vivo.querySelector('.festa'), 'balao', balao(x + (c.alvo.lon + o.alvo.lon) / 2, y - 62 * c.alvo.esc, caes ? 'snif, snif' : config.rio ? oiDoRio() : 'Oi!'), 2600);
  }

  // Liga uma animação do CSS por um tempo. Sem duração, ela fica até calar().
  function animar(c, nome, dura) {
    clearTimeout(c.humores[nome]);
    c.g.classList.add(nome);
    c.humores[nome] = dura ? setTimeout(() => c.g.classList.remove(nome), dura) : 0;
  }
  const calar = (c, ...nomes) => nomes.forEach((n) => { clearTimeout(c.humores[n]); c.g.classList.remove(n); });

  // Quem espera demais boceja, deita e dorme, até chegar a vez dele ou ele andar.
  function acordar(c) {
    clearTimeout(c.sono);
    c.sono = 0;
    c.zzz?.remove();
    c.zzz = null;
    if (c.g.classList.contains('dorme')) animar(c, 'acorda', 700);
    calar(c, 'boceja', 'dorme');
  }
  function darSono(c, i) {
    if (c.sono || calmo.matches) return;
    c.sono = setTimeout(() => {
      animar(c, 'boceja', 1900);
      c.sono = setTimeout(() => {
        animar(c, 'dorme');
        c.zzz = por(c.g, 'zzz', '<text x="14" y="-40">z</text><text x="14" y="-40">z</text><text x="14" y="-40">Z</text>');
      }, 1900);
    }, SONO + i * 6000);
  }

  // Reparte a pedra entre os bichos que vão parar na mesma casa.
  function arrumar() {
    const t = config?.extremo ? 0.8 : 1; // pedras menores, bichos menores
    const casas = new Map();
    for (const c of peoes.values()) casas.set(c.destino, [...(casas.get(c.destino) ?? []), c]);
    for (const grupo of casas.values()) {
      const n = grupo.length, colunas = n <= 3 ? n : Math.ceil(n / 2), linhas = Math.ceil(n / colunas);
      grupo.forEach((c, i) => {
        const linha = Math.floor(i / colunas), nesta = linha ? n - colunas : colunas;
        c.alvo = {
          lon: (i % colunas - (nesta - 1) / 2) * (n <= 3 ? 36 : 30) * t,
          lat: (linha - (linhas - 1) / 2) * 32 * t,
          esc: (n === 1 ? 0.95 : n <= 3 ? 0.72 : 0.58) * t,
        };
      });
    }
  }

  // Aparelho lento, como o navegador de muita TV: ficam só as animações curtas (classe leve).
  let quadros = 0, gasto = 0;
  function medir(dt) {
    quadros += 1;
    gasto += dt;
    if (quadros < 15) return;
    if (gasto / quadros > 0.045) caixa.parentElement.classList.add('leve');
    quadros = gasto = 0;
  }

  function andar(agora) {
    // Aparelho lento desenha menos quadros, mas o bicho chega na mesma hora.
    const dt = Math.min(0.25, (agora - antes) / 1000 || 0.016);
    medir(dt);
    antes = agora;
    let mexeu = false;
    const passoAtual = fila[0];
    if (passoAtual) {
      const c = peoes.get(passoAtual.id);
      if (!c.anda) partir(c, passoAtual);
      const falta = passoAtual.ate - c.p, v = PASSOS[c.anda].v * dt;
      if (Math.abs(falta) <= v) { c.p = passoAtual.ate; fila.shift(); chegar(c); } else c.p += Math.sign(falta) * v;
      if (c.anda === 'corre' && Math.floor(c.p * 2) !== c.pisada) {
        c.pisada = Math.floor(c.p * 2);
        const { x, y } = lugar(c.p);
        por(vivo.querySelector('.correntezas'), 'poeira', `<g transform="translate(${x.toFixed(1)} ${(y + 12).toFixed(1)}) scale(${c.esc.toFixed(2)})"><g>${poeira}</g></g>`, 500);
      }
      mexeu = true;
    }
    for (const c of peoes.values()) {
      c.tempo += dt;
      const ar = c.anda === 'voa' ? 1 : 0;
      if (c.ar !== ar) { c.ar = ar ? Math.min(1, c.ar + dt * 4) : Math.max(0, c.ar - dt * 3); mexeu = true; }
      for (const k of ['lat', 'lon', 'esc']) {
        const f = c.alvo[k] - c[k];
        if (Math.abs(f) > 0.01) { c[k] += f * Math.min(1, dt * 8); mexeu = true; } else c[k] = c.alvo[k];
      }
      posicionar(c);
    }
    if (!mexeu) ordenar();
    if (!fila.length && aoParar) { const f = aoParar; aoParar = null; f(); }
    quadro = mexeu ? requestAnimationFrame(andar) : 0;
  }

  function tocarLugar(ev) {
    const g = ev.target.closest('.lugar');
    if (!g || (ev.type === 'keydown' && ev.key !== 'Enter')) return;
    clearTimeout(g.volta);
    g.classList.remove('mexe');
    g.getBoundingClientRect(); // recomeça a animação
    g.classList.add('mexe');
    g.volta = setTimeout(() => g.classList.remove('mexe'), 4200);
    aoTocarLugar?.(g.dataset.lugar);
  }
  svg.addEventListener('click', tocarLugar);
  svg.addEventListener('keydown', tocarLugar);

  const olho = new ResizeObserver(() => pintar());
  olho.observe(caixa);

  return {
    // cena: { id, tipo } de quem é levado pela correnteza ou puxado pelo redemoinho.
    atualizar(e, movimentos, pronto, cena = null) {
      const comQuadro = !!caixa.querySelector('.quadro') && e.fase !== 'cadastro';
      const rio = e.config.rio === true;
      if (e.config.casas !== config?.casas || comQuadro !== config.quadro || rio !== config.rio) {
        config = { casas: e.config.casas, quadro: comQuadro, extremo: e.config.casas === EXTREMO, rio };
        caixa.parentElement.classList.toggle('extremo', config.extremo);
        caixa.parentElement.classList.toggle('carioca', rio);
        pintar();
      }
      if (config.extremo && !rio && e.fase !== 'fim') tempestade.comecar(); else if (!config.extremo || rio) tempestade.passar();
      if (rio && !['cadastro', 'fim'].includes(e.fase)) tiroteio.comecar(); else tiroteio.passar();
      for (const [id, c] of peoes) if (!e.jogadores.some((j) => j.id === id)) { acordar(c); c.g.remove(); peoes.delete(id); }
      let novos = false;
      for (const j of e.jogadores) {
        let c = peoes.get(j.id);
        if (!c) {
          const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          g.classList.add('peao');
          g.innerHTML = animal(j.cor);
          c = { g, p: movimentos?.find((m) => m.id === j.id)?.de ?? j.pos, lat: 0, lon: 0, esc: 1, cor: j.cor, corpo: g.querySelector('.corpo'), anda: null, ar: 0, tempo: 0, rumo: 1, sentido: 1, humores: {}, sono: 0 };
          peoes.set(j.id, c);
          vivo.querySelector('.peoes')?.append(g);
          novos = true;
        }
        c.destino = j.pos;
        c.g.classList.toggle('da-vez', ['pistas'].includes(e.fase) && e.jogadores[e.vez]?.id === j.id);
      }
      arrumar();
      if (novos) for (const c of peoes.values()) Object.assign(c, c.alvo);
      // Uma jogada nova chegou no meio de uma caminhada: ela recomeça de onde está.
      for (const c of peoes.values()) if (c.anda) { c.g.classList.remove('andando', c.anda); c.enfeite?.remove(); c.correnteza?.remove(); c.anda = c.enfeite = c.correnteza = null; }
      fila = [];
      if (movimentos) for (const m of movimentos) {
        fila.push({ id: m.id, ate: m.para });
      }
      for (const j of e.jogadores) if (!fila.some((f) => f.id === j.id) && peoes.get(j.id).p !== j.pos) fila.push({ id: j.id, ate: j.pos, cena: cena?.id === j.id ? cena.tipo : undefined });
      aoParar = pronto ?? null;
      // Partida nova: os peões já aparecem na largada, sem voltar pela trilha.
      if (calmo.matches || e.fase === 'cadastro') {
        for (const c of peoes.values()) Object.assign(c, c.alvo, { p: c.destino, ar: 0 });
        fila = [];
      }
      if (e.fase !== 'fim') { clearInterval(festa); vivo.classList.remove('de-festa'); for (const c of peoes.values()) calar(c, 'campeao'); }
      let espera = 0;
      e.jogadores.forEach((j, i) => {
        const c = peoes.get(j.id);
        if (e.fase === 'pistas' && i !== e.vez && i !== e.leitor) darSono(c, espera++); else acordar(c);
      });
      antes = performance.now();
      if (!quadro) quadro = requestAnimationFrame(andar);
    },
    // 'danca', 'chora' ou 'treme'. Quem perde a vez por ordem do dia ganha também a nuvem; quem ganha ficha, a moeda.
    humor(id, nome, dura = 3600) {
      const c = peoes.get(id);
      if (!c) return;
      acordar(c);
      animar(c, nome, dura);
    },
    enfeitar(id, nome) {
      const c = peoes.get(id);
      if (c && !calmo.matches) por(c.g, nome, { nuvem, moeda }[nome], nome === 'nuvem' ? 4200 : 1900);
    },
    // Raio em cima de alguém, só no modo extremo. No Rio, é bala perdida.
    raio(id) {
      const c = peoes.get(id);
      if (!c || !(config?.extremo || config?.rio)) return;
      const { x, y } = lugar(c.p);
      (config.rio ? tiroteio : tempestade).raio(x + c.lon, y + c.lat);
    },
    // Fogos sobre as cascatas, enquanto o campeão dança. aoEstourar toca o som.
    festejar(id, aoEstourar) {
      const c = peoes.get(id);
      tempestade.passar(); // a tempestade acaba quando alguém ganha
      if (c) animar(c, 'campeao');
      if (calmo.matches) return;
      let n = 0;
      vivo.classList.add('de-festa');
      clearInterval(festa);
      festa = setInterval(() => {
        const camada = vivo.querySelector('.festa');
        if (!camada || !via || document.hidden) return;
        estouro(camada, via.mx + (Math.random() - 0.5) * via.A * 1.7, PAREDE + Math.random() * via.B * (n % 3 ? 0.7 : 1.5), 60 + Math.random() * 70);
        aoEstourar?.(n);
        if (++n > 32) { clearInterval(festa); vivo.classList.remove('de-festa'); }
      }, 330);
    },
    fechar() { olho.disconnect(); tempestade.passar(); tiroteio.passar(); cancelAnimationFrame(quadro); clearInterval(festa); for (const c of peoes.values()) acordar(c); },
  };
}
