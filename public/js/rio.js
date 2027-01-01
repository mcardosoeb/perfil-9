// Modo Rio de Janeiro: o cenário carioca (usado por mapa.js), o tiroteio ao longe e os textos das ordens do dia.
// Humor de estereótipo, pedido pelo dono do jogo. Desligado por padrão.
const NS = 'http://www.w3.org/2000/svg';
const { random, abs, PI, atan2, hypot } = Math;
const calmo = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: false }; // os testes rodam sem navegador
const fixo = (n) => n.toFixed(1);
const repetir = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

// Casinhas de tijolo e laje, com janela, caixa-d'água e antena. Base em y.
const TIJOLOS = ['#c9784f', '#e0a458', '#7fb3c8', '#d9655b', '#9cc27a', '#e6c26a', '#b98fb5'];
const casinha = (x, y, w, h, i) => `<path fill="${TIJOLOS[i % TIJOLOS.length]}" stroke="#6e4434" stroke-width="1" d="M${x} ${y}v${-h}h${w}v${h}Z"/><path fill="#8d8a84" d="M${x - 1} ${y - h - 2}h${w + 2}v3h-${w + 2}Z"/><path fill="#3f5560" d="M${x + w * 0.18} ${y - h * 0.68}h${w * 0.24}v${h * 0.3}h-${w * 0.24}Z"/><path fill="#5b3526" d="M${x + w * 0.6} ${y}v${-h * 0.55}h${w * 0.24}v${h * 0.55}Z"/>${i % 3 ? '' : `<path fill="#3978b8" d="M${x + w * 0.55} ${y - h - 2}v-6h6v6Z"/>`}`;

export const PECAS_RIO = {
  guardasol: '<ellipse class="chao" cx="4" cy="1" rx="22" ry="5"/><path stroke="#f4f3ec" stroke-width="2.500" d="M0 0V-36"/><path fill="#e8453c" d="M-24 -30Q-20 -50 0 -51 20 -50 24 -30Z"/><path fill="#fff" d="M-12 -30Q-10 -48 0 -51 10 -48 12 -30Z"/><path fill="#f5b81f" d="M-4.500 -30Q-4 -47 0 -51 4 -47 4.500 -30Z"/><path fill="#3978b8" d="M8 1L12 -8H24L27 -14 29 -13 25 1Z"/>',
  casa: `<ellipse class="chao" cx="3" cy="1" rx="22" ry="5"/>${casinha(-18, 0, 20, 19, 0)}${casinha(2, 0, 17, 15, 1)}${casinha(-11, -21, 19, 16, 2)}`,
  poste: '<ellipse class="chao" cx="3" cy="1" rx="12" ry="4"/><path fill="#9b9a93" d="M-2 0L-1.500 -70H2L2.500 0Z"/><path stroke="#9b9a93" stroke-width="3" d="M-14 -64H15M-11 -56H12"/><g fill="none" stroke="#22261b" stroke-width="1.200"><path d="M-40 -58Q-18 -46 -13 -65 -4 -44 12 -65 22 -48 42 -60M-38 -50Q-14 -40 -10 -57 2 -36 11 -57 24 -40 40 -52M-9 -56q-8 12 3 14t10 -12 -7 8 8 6 8 -14"/></g><path fill="#6b6f66" d="M4 -54h10v14h-10Z"/>',
  quiosque: '<ellipse class="chao" cx="3" cy="2" rx="40" ry="7"/><path fill="#f3e2c0" d="M-28 0V-22H28V0Z"/><path fill="#b5763f" d="M-32 -12H32V-7H-32Z"/><path fill="#1f8a6b" d="M-38 -22L-26 -42H26L38 -22Z"/><path fill="#fff" d="M-22 -22L-15 -42H-5L-8 -22ZM8 -22L5 -42H15L22 -22Z"/><g fill="#5aa23c"><circle cx="-17" cy="-15" r="5"/><circle cx="-7" cy="-15" r="5"/><circle cx="-12" cy="-20" r="5"/></g><path stroke="#fff" stroke-width="1.500" d="M-12 -24l4 -7"/><path fill="#8a5a3a" d="M10 -12h5v-8h-5ZM18 -12h5v-8h-5Z"/>',
  caveirao: '<ellipse class="chao" cx="2" cy="2" rx="40" ry="7"/><path fill="#23272b" d="M-38 -7V-33H18L34 -22V-7Z"/><path fill="#353b41" d="M-38 -33L-34 -37H16L18 -33Z"/><path fill="#8fb4bd" d="M15 -29H19L29 -21H15Z"/><path fill="#15181b" d="M-31 -27h8v4h-8ZM-17 -27h8v4h-8ZM-3 -27h8v4h-8Z"/><path fill="#15181b" d="M-40 -10H37V-5H-40Z"/><g transform="translate(-16 -15)"><path fill="#f1efe6" d="M-6 0a6 6 0 1 1 12 0v3h-3v3h-6v-3h-3Z"/><circle cx="-2.500" cy="0" r="1.700" fill="#23272b"/><circle cx="2.500" cy="0" r="1.700" fill="#23272b"/></g><g fill="#0d0f11"><circle cx="-24" cy="-4" r="9"/><circle cx="21" cy="-4" r="9"/></g><g fill="#6d747a"><circle cx="-24" cy="-4" r="3.500"/><circle cx="21" cy="-4" r="3.500"/></g><circle cx="35" cy="-14" r="2.200" fill="#ffe28a"/>',
  isopor: '<ellipse class="chao" cx="2" cy="1" rx="18" ry="4"/><path fill="#f4f6f6" stroke="#b9c3c6" d="M-15 0L-17 -15H17L15 0Z"/><path fill="#fff" stroke="#b9c3c6" d="M-19 -15v-5H19v5Z"/><path fill="#e8453c" d="M-9 -12H9v7H-9Z"/><path fill="#5aa23c" d="M-9 -20a7 7 0 0 1 14 0Z"/>',
  palmeira: null, arvore: null, moita: null,
};
export const ALTURAS_RIO = { guardasol: 50, casa: 42, poste: 72, quiosque: 40, caveirao: 36, isopor: 22 };
export const LARGURAS_RIO = { guardasol: 24, casa: 20, poste: 40, quiosque: 38, caveirao: 38, isopor: 18 };
export const MATA_RIO = ['palmeira', 'casa', 'guardasol', 'arvore', 'palmeira', 'casa', 'moita', 'palmeira', 'casa'];
export const TROPA_RIO = [['poste', 0, 0], ['poste', 1, 0], ['quiosque', 0, 1], ['caveirao', 1, 1], ['isopor', 1, 1], ['isopor', 0, 0]];
export const ILHA_RIO = [['palmeira', -0.45, -0.05], ['casa', 0.5, 0.1], ['quiosque', -0.1, 0.62], ['guardasol', 0.05, -0.12], ['isopor', 0.62, 0.68]];

const SOL = (x, y, r) => `<g transform="translate(${x} ${y})"><g stroke="#ffd34d" stroke-width="3" stroke-linecap="round">${repetir(12, (i) => `<path transform="rotate(${i * 30})" d="M0 ${-r - 5}v-6"/>`)}</g><circle r="${r}" fill="#ffd34d"/></g>`;
const MAR = '<path fill="#1f9dbf" d="M-88 -16Q-40 -21 0 -16 44 -21 88 -16V0H-88Z"/><path fill="none" stroke="#fff" stroke-width="1.500" opacity=".7" d="M-76 -8q6 -4 12 0t12 0M-22 -5q6 -4 12 0t12 0M34 -9q6 -4 12 0t12 0"/>';
// As casas do morro, em fileiras que estreitam para o alto.
const fileiras = [[9, 0], [8, -17], [7, -33], [5, -48], [3, -62]];
const morro = fileiras.map(([n, y], l) => repetir(n, (i) => casinha(-n * 9.2 + i * 18.4 + (l % 2) * 2, y - 4 + (i * 7 + l * 3) % 4, 17.5, 15 + ((i * 5 + l) % 4), i * 2 + l))).join('');

export const MARCOS_RIO = [
  { nome: 'Cristo Redentor', larg: 176, alt: 106, canto: [0, 0], arte: `${SOL(-58, -80, 11)}<path fill="#3c8455" d="M-88 -14Q-50 -24 -28 -44 -12 -56 0 -56 14 -56 28 -42 52 -22 88 -12V0H-88Z"/><path fill="#2d6b44" d="M-88 -6Q-44 -18 -14 -36 2 -30 20 -34 50 -12 88 -4V0H-88Z"/>
    <path fill="#b9b6ab" d="M-7 -55H7L5 -64H-5Z"/><path fill="#f4f1e6" stroke="#a9a595" stroke-width=".8" d="M-4.500 -63L-5 -84 -34 -85.500V-89L-5 -91.500Q-4 -94 -2.500 -94.500A3.600 3.600 0 1 1 2.500 -94.500Q4 -94 5 -91.500L34 -89V-85.500L5 -84 4.500 -63Z"/><path fill="none" stroke="#bdb9a8" stroke-width="1" d="M0 -90V-65M-2.500 -80L-3 -65M2.500 -80L3 -65"/>` },
  { nome: 'Pão de Açúcar', larg: 176, alt: 106, canto: [1, 0], arte: `${SOL(-64, -82, 10)}<path fill="#6f8f6a" d="M-88 -10Q-76 -24 -62 -22 -50 -46 -34 -46 -18 -46 -8 -18L0 -10Z"/><path fill="url(#rocha)" d="M4 -10Q10 -60 26 -80 38 -94 52 -82 72 -60 78 -10Z"/><path fill="#fff" opacity=".16" d="M18 -40Q26 -74 40 -84 32 -66 30 -34Z"/><path fill="#4d8a4a" d="M-88 -12Q-40 -22 0 -14 44 -24 88 -12V-6H-88Z"/>${MAR}
    <path stroke="#2a2f33" stroke-width="1.300" d="M-36 -49L38 -87"/><path fill="#8d8a84" d="M-42 -45h12v-6h-12ZM34 -84h10v-6h-10Z"/><g transform="translate(-14 -58)"><g class="bondinho"><path stroke="#2a2f33" stroke-width="1.300" d="M0 -2v6"/><rect x="-8" y="3" width="16" height="9" rx="3" fill="#f5b81f" stroke="#a87407"/><path fill="#5d8d99" d="M-5.500 5h4.500v3.500h-4.500ZM1 5h4.500v3.500H1Z"/></g></g>` },
  { nome: 'Morro', larg: 176, alt: 106, canto: [0, 1], arte: `<path fill="#4f8a4c" d="M-88 0V-20Q-60 -40 -44 -66 -20 -98 0 -98 20 -98 44 -66 60 -40 88 -20V0Z"/>${morro}<g fill="none" stroke="#22261b" stroke-width=".8"><path d="M-70 -24Q-30 -34 -6 -60M70 -22Q40 -36 12 -62M-52 -44Q0 -34 56 -42"/></g>
    <g class="pipa-solta"><path fill="#e8453c" stroke="#8a2119" stroke-width=".8" d="M58 -92l8 9 -8 11 -8 -11Z"/><path fill="none" stroke="#fff" stroke-width="1" d="M58 -72q-5 6 0 11t-3 10M58 -83Q40 -60 20 -66"/></g>` },
  { nome: 'Arcos da Lapa', larg: 176, alt: 106, canto: [1, 1], arte: `<path fill="#d9a45f" d="M-88 -52H-60V-72H-38V-52H-14V-80H12V-52H40V-66H66V-52H88V-20H-88Z"/><g fill="#8a5a3a">${repetir(10, (i) => `<path d="M${-82 + i * 17.500} -58h5v7h-5Z"/>`)}</g>
    <path fill="#f7f4ea" stroke="#c9c4b2" stroke-width=".8" fill-rule="evenodd" d="M-88 -62H88V0H-88Z${repetir(8, (i) => { const x = -85 + i * 21.600; return `M${x} -36a8.800 8.800 0 0 1 17.600 0V-36h-17.600ZM${x} 0V-20a8.800 8.800 0 0 1 17.600 0V0Z`; })}"/><path stroke="#c9c4b2" stroke-width="2" d="M-88 -62H88M-88 -33H88"/>
    <g transform="translate(-30 -63)"><g class="bonde"><path fill="#f5b81f" stroke="#a87407" d="M-17 0V-13H17V0Z"/><path fill="#7a4b2a" d="M-19 -13H19V-16H-19Z"/><path fill="#5b3526" d="M-13 -11h6v6h-6ZM-3 -11h6v6h-6ZM7 -11h6v6H7Z"/><circle cx="-10" r="2.500" fill="#22261b"/><circle cx="10" r="2.500" fill="#22261b"/></g></g>` },
  { nome: 'Caveirão', larg: 80, alt: 46, lado: [1, 0.65], arte: `<g class="caveirao-treme">${PECAS_RIO.caveirao}</g>` },
  { nome: 'Posto 9', larg: 60, alt: 76, lado: [0, 0.65], arte: '<ellipse class="chao" cx="3" cy="0" rx="28" ry="6"/><path fill="#f4f1e6" d="M-16 0L-12 -34H12L16 0Z"/><path fill="#d8d3c2" d="M4 0L3 -34H12L16 0Z"/><path fill="#fff" stroke="#b9b6ab" d="M-22 -34V-54H22V-34Z"/><path fill="#5d9fb0" d="M-18 -50H18V-41H-18Z"/><path fill="#e8453c" d="M-25 -54L-20 -60H20L25 -54Z"/><path fill="#3f5560" d="M-5 0V-14H5V0Z"/><text x="0" y="-19" text-anchor="middle" font-size="12" font-weight="800" fill="#e8453c">9</text><path stroke="#8d8a84" stroke-width="2" d="M14 -60V-76"/><path fill="#e8453c" d="M15 -76H28L24 -71 28 -66H15Z"/>' },
];

const risco = (x, y, dx, dy, i) => `<g transform="translate(${x} ${y}) rotate(${fixo((atan2(dy, dx) * 180) / PI)})"><path class="tracante" style="--vai:${hypot(dx, dy).toFixed()}px;--i:${i}" d="M0 0h13"/></g>`;
export const REACOES_RIO = {
  'Cristo Redentor': `<g transform="translate(0 -86)"><g class="raios-cristo" stroke="#ffe79a" stroke-width="4" stroke-linecap="round">${repetir(12, (i) => `<path transform="rotate(${i * 30})" d="M0 -44v-16"/>`)}</g></g>`,
  'Pão de Açúcar': '', 'Arcos da Lapa': '', 'Posto 9': SOL(0, -92, 9), 'Caveirão': '<g class="giroflex"><circle cx="-8" cy="-40" r="5" fill="#e8453c"/><circle cx="6" cy="-40" r="5" fill="#3978b8"/></g>',
  Morro: [[-40, -44, 120, -60], [-40, -44, 124, -44], [-40, -44, 118, -70], [46, -30, -120, -62], [46, -30, -124, -50], [10, -70, 90, -30]].map(([x, y, dx, dy], i) => risco(x, y, dx, dy, i)).join(''),
};
export const SOM_RIO = { 'Cristo Redentor': ['sino', 0.55], 'Morro': ['tiros-longe', 0.5], 'Arcos da Lapa': ['pandeiro', 0.7], 'Posto 9': ['agua', 0.5], 'Caveirão': ['tiros-perto', 0.35], 'Pão de Açúcar': ['helicoptero', 0.6] };

// Calçadão de Copacabana na beira da praia, no lugar do paredão, e os guarda-sóis no lugar das cascatas.
export const CALCADAO = '<pattern id="calcadao" width="44" height="22" patternUnits="userSpaceOnUse"><rect width="44" height="22" fill="#f4f1e6"/><path fill="#2b2f33" d="M0 6Q11 -5 22 6T44 6V15Q33 26 22 15T0 15Z"/></pattern>';
export const PAREDAO_RIO = [[1, 'url(#calcadao)'], [0.48, '#d9c08a'], [0.44, '#f3d9a0'], [0.16, '#e6c98c']];

const HELICOPTERO = '<g class="helice"><path stroke="#1d2226" stroke-width="3" stroke-linecap="round" d="M-46 -19H46"/></g><path stroke="#1d2226" stroke-width="3" d="M0 -19v7"/><path fill="#2b3238" d="M-26 -2Q-26 -13 -6 -13H10Q28 -12 29 2 28 9 12 9H-10Q-24 9 -26 -2Z"/><path fill="#9fc7d1" d="M12 -9Q25 -8 26 2H12Z"/><path fill="#2b3238" d="M-22 -8L-66 -11V-5L-20 3Z"/><path fill="#2b3238" d="M-68 -23L-58 -8H-68Z"/><path stroke="#1d2226" stroke-width="2.500" d="M-16 15H22M-8 9v6M14 9v6"/><path fill="#f5b81f" d="M-14 -3H6v4h-20Z"/>';

// Tem a mesma forma de criarTempestade: no lugar dos raios, tiros riscando o céu ao longe e o helicóptero.
export function criarTiroteio(depoisDe, aoAtirar) {
  let camada = null, L = 0, H = 0, via, proximo = 0, n = 0, extremo = false;
  const por = (html, dura) => {
    const g = document.createElementNS(NS, 'g');
    g.innerHTML = html;
    camada.firstChild.append(g);
    setTimeout(() => g.remove(), dura);
  };
  function montar() {
    camada = document.createElement('div');
    camada.className = 'tiroteio';
    camada.setAttribute('aria-hidden', 'true');
    const ceu = document.createElementNS(NS, 'svg');
    ceu.setAttribute('viewBox', `0 0 ${L} ${H}`);
    camada.append(ceu);
    depoisDe.after(camada);
  }
  // Do morro, no canto de baixo, para o alto: passa por fora do quadro do meio.
  function rajada() {
    const x = L * 0.1, y = H * 0.72;
    por(repetir(7, (i) => risco(x + random() * 30, y - random() * 30, L * (0.16 + random() * 0.1), -H * (0.72 + random() * 0.2), i)), 2200);
    aoAtirar?.('longe');
  }
  function helicoptero() {
    const y = Math.max(40, via.my - via.B - 20);
    por(`<g transform="translate(-90 ${fixo(y)})"><g class="helicoptero" style="--vai:${L + 200}px">${HELICOPTERO}</g></g>`, 9200);
    aoAtirar?.('helicoptero');
  }
  function agendar(espera) {
    proximo = setTimeout(() => {
      if (camada && !calmo.matches && !document.hidden) (n++ % 3 === 2 ? helicoptero : rajada)();
      agendar((extremo ? 9000 : 20_000) + random() * (extremo ? 9000 : 20_000));
    }, espera);
  }
  return {
    medir(largura, altura, v, muito) {
      [L, H, via, extremo] = [largura, altura, v, muito];
      camada?.firstChild.setAttribute('viewBox', `0 0 ${L} ${H}`);
    },
    comecar() { if (!camada) { montar(); agendar(5000); } },
    passar() { clearTimeout(proximo); camada?.remove(); camada = null; },
    // Bala perdida: os riscos passam raspando por cima de quem perdeu a vez.
    raio(x, y) {
      if (!camada || calmo.matches) return;
      const lado = x > L / 2 ? -1 : 1;
      por(`${repetir(6, (i) => risco(x - lado * L * 0.5, y - 60 + i * 9, lado * L, (random() - 0.5) * 50, i))}<g transform="translate(${fixo(x)} ${fixo(Math.max(50, y - 74))})"><g class="pipoco"><path d="M0 -24L7 -10 22 -15 14 -2 27 6 11 9 13 24 0 14 -13 24 -11 9 -27 6 -14 -2 -22 -15 -7 -10Z"/><text y="6">PÁ!</text></g></g>`, 2400);
      aoAtirar?.('perto');
    },
  };
}

// Ordens do dia: uma frase por tipo. A escolha sai do número e da rodada, para ser a mesma em todos os aparelhos.
const ORDENS = {
  anda: ['Pegou carona no mototáxi e furou o engarrafamento.', 'Linha Vermelha sem trânsito. É milagre do Cristo.', 'Conhece o atalho por dentro do morro.', 'Metrô vazio, e com ar-condicionado.'],
  volta: ['Tiroteio na Linha Amarela. Voltou de ré.', 'O GPS mandou entrar na rua errada.', 'Arrastão na praia. Saiu correndo.', 'A ressaca levou a canga e o chinelo.'],
  perde: ['Bala perdida! Deitou no chão até passar.', 'Operação na rua: ninguém entra, ninguém sai.', 'O Caveirão fechou a passagem.', 'Sensação de 62 graus. Derreteu na calçada.'],
  ficha: ['Ganhou um mate gelado e um Biscoito Globo.', 'É amigo do dono do quiosque.', 'O flanelinha guardou a melhor vaga.'],
  manda: ['Tem lugar no bonde para mais um.', 'Quem é parceiro ganha carona.'],
  recua: ['Alguém aí é X-9.', 'A falsa blitz vai parar alguém.'],
};
export const ordemDoRio = ({ tipo, numero }, rodada) => ORDENS[tipo][(numero + rodada) % ORDENS[tipo].length];
const revezar = (lista) => { let i = Math.floor(random() * lista.length); return () => lista[i++ % lista.length]; };
export const gritoCerto = revezar(['Já é!', 'Brabo!', 'Mandou bem!', 'Tá ligado!']);
export const gritoErrado = revezar(['Perdeu, playboy!', 'Que caô!', 'Deu ruim!', 'Pede pra sair!']);
export const oiDoRio = revezar(['Coé!', 'Fala tu!', 'E aí, mermão!']);
