// Modo Exército Brasileiro: o cenário de quartel (usado por mapa.js), os paraquedistas e os textos, com gírias da caserna.
// Humor de quem conhece o quartel, pedido pelo dono do jogo, que é militar. Desligado por padrão.
import { fixo, helicoptero, ordemDe, repetir, revezar, risco, sol } from './ceu.js';
const { random } = Math;

const estrela = (x, y, r, cor = '#f5cf3a') => `<path fill="${cor}" transform="translate(${x} ${y}) scale(${r / 10})" d="M0 -10l2.900 6.400 7 .8 -5.200 4.700 1.400 6.900 -6.100 -3.500 -6.100 3.500 1.400 -6.900 -5.200 -4.700 7 -.8Z"/>`;
const capacete = (x, y, e = 1) => `<g transform="translate(${x} ${y}) scale(${e})"><path fill="#55652f" d="M-13 0Q-13 -15 0 -15 13 -15 13 0L16 2H-16Z"/><path fill="#6d7f3f" d="M-10 -3Q-9 -12 0 -12 -4 -8 -5 -3Z"/><path fill="#3f4b22" d="M3 -11q6 1 6 6l-6 1Z"/></g>`;
// Soldado de frente, com a cara pintada.
const soldado = (x, y, e = 1) => `<g transform="translate(${x} ${y}) scale(${e})"><path fill="#6d7f3f" d="M-9 0V-15Q-9 -20 -4 -20H4Q9 -20 9 -15V0Z"/><path fill="#4a5829" d="M-7 -14l6 2 -4 5ZM3 -17l5 4 -6 3ZM1 -6l5 1 -4 4Z"/><circle cy="-26" r="7.500" fill="#d9a06f"/><path stroke="#4a5829" stroke-width="2" d="M-6 -24l4 1M6 -24l-4 1"/><circle cx="-2.600" cy="-27" r="1.200"/><circle cx="2.600" cy="-27" r="1.200"/>${capacete(0, -29, 0.62)}</g>`;
const roda = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#22261b"/><circle cx="${x}" cy="${y}" r="${r * 0.42}" fill="#a5ad8e"/>`;
// Blindado de seis rodas, com a torre em cima.
const BLINDADO = `<ellipse class="chao" cx="2" cy="3" rx="44" ry="7"/><path fill="#3b4522" d="M6 -41H34V-38H6Z"/><path fill="#5f7136" d="M-12 -34L-8 -44H8L12 -34Z"/><path fill="#6d7f3f" d="M-42 -14L-36 -34H26L42 -20 38 -7H-38Z"/><path fill="#495829" d="M-42 -14H40L38 -7H-38Z"/><g fill="#4a5829"><path d="M-30 -30q9 -3 13 3t-7 5-11 -3ZM2 -29q8 -2 11 3t-8 5-8 -3Z"/></g><path fill="#8b9b52" d="M-14 -22q8 -3 11 2t-7 4-8 -2Z"/>${estrela(-28, -18, 5, '#eef0e0')}<path fill="#9fc7d1" d="M25 -31L34 -24H26Z"/>${roda(-26, -4, 8.5)}${roda(-3, -4, 8.5)}${roda(22, -4, 8.5)}<circle cx="39" cy="-15" r="2.200" fill="#ffe28a"/>`;
const ARAME = (w) => `<g fill="none" stroke="#6d7068" stroke-width="1.300">${repetir(Math.round(w / 9), (i) => `<circle cx="${-w / 2 + 5 + i * 9}" cy="-8" r="6.500"/>`)}</g><path stroke="#7b5a38" stroke-width="2.500" d="M${-w / 2} 0V-17M${w / 2} 0V-17"/>`;

const PECAS = {
  tanque: '<ellipse class="chao" cx="2" cy="2" rx="42" ry="7"/><path fill="#3b4522" d="M8 -32H48V-28H8ZM46 -33h5v6h-5Z"/><path fill="#6d7f3f" d="M-18 -23L-14 -37H8L16 -23Z"/><path fill="#5f7136" d="M-38 -12L-32 -24H30L38 -12Z"/><path fill="#8b9b52" d="M-10 -33q8 -3 11 2t-7 4-8 -3Z"/><path fill="#495829" d="M-24 -21q8 -3 12 2t-8 4-8 -3ZM8 -20q7 -2 10 2t-7 3-7 -2Z"/><rect x="-40" y="-14" width="80" height="15" rx="7.500" fill="#22261b"/><g fill="#a5ad8e"><circle cx="-30" cy="-6.500" r="4"/><circle cx="-18" cy="-6.500" r="4"/><circle cx="-6" cy="-6.500" r="4"/><circle cx="6" cy="-6.500" r="4"/><circle cx="18" cy="-6.500" r="4"/><circle cx="30" cy="-6.500" r="4"/></g>',
  alvo: '<ellipse class="chao" cx="2" cy="1" rx="15" ry="4"/><path stroke="#7b5a38" stroke-width="3" d="M-8 0L-5 -20M8 0L5 -20"/><circle cy="-30" r="15" fill="#fbf7ea" stroke="#a9a595"/><circle cy="-30" r="11" fill="none" stroke="#22261b" stroke-width="2.500"/><circle cy="-30" r="5.500" fill="#c0322a"/><g fill="#22261b"><circle cx="8" cy="-37" r="1.500"/><circle cx="-6" cy="-25" r="1.500"/><circle cx="11" cy="-22" r="1.500"/></g>',
  arame: `<ellipse class="chao" cx="2" cy="1" rx="26" ry="4"/>${ARAME(46)}`,
  caixote: `<ellipse class="chao" cx="2" cy="1" rx="18" ry="4"/><path fill="#5f7136" stroke="#3b4522" d="M-16 0V-15H16V0Z"/><path fill="#76884a" stroke="#3b4522" d="M-16 -15L-12 -21H20L16 -15Z"/>${estrela(0, -7, 5, '#eef0e0')}`,
  // O recruta que acha que está bem camuflado.
  tocaia: `<ellipse class="chao" cx="3" cy="1" rx="21" ry="5"/><g transform="translate(0 5)">${soldado(0, 2, 0.8)}</g><path fill="url(#copa)" d="M-20 0Q-24 -12 -13 -14 -6 -20 1 -13 10 -19 16 -11 24 -9 19 0Z"/>`,
};
const ALTURAS = { tanque: 38, alvo: 46, arame: 17, caixote: 21, tocaia: 26 };
const LARGURAS = { tanque: 44, alvo: 16, arame: 25, caixote: 19, tocaia: 21 };
const MATA = ['arvore', 'araucaria', 'tocaia', 'moita', 'arvore', 'caixote', 'araucaria', 'palmeira', 'moita', 'arvore'];
const TROPA = [['barraca', 0, 0], ['tanque', 1, 0], ['torre', 1, 0], ['barraca', 0, 1], ['jipe', 1, 1], ['alvo', 0, 1], ['arame', 1, 1], ['sacos', 0, 0]];
const ILHA = [['mastro', -0.45, -0.05], ['barraca', 0.42, 0.1], ['tanque', -0.1, 0.66], ['tocaia', 0.1, -0.2], ['caixote', 0.62, 0.66]];

const nuvem = (x, y) => `<path fill="#fff" opacity=".85" d="M${x - 15} ${y}a7 7 0 0 1 4 -12 10 10 0 0 1 19 -1 7 7 0 0 1 6 13Z"/>`;
const FOLHAS = repetir(12, (i) => `<path transform="translate(${-88 + i * 16} ${i % 2 ? 2 : 0}) rotate(${(i % 5) * 9 - 18})" d="M0 0Q-15 -20 -5 -40 7 -24 0 0Z"/>`);
const MARCOS = [
  // Portão do quartel, com a guarita, a bandeira no mastro e o meio-fio caiado.
  { nome: 'Quartel', larg: 176, alt: 106, canto: [0, 0], arte: `${sol(62, -86, 9)}${nuvem(-62, -78)}<path fill="#5c8a4b" d="M-88 -22Q-40 -32 0 -24 44 -32 88 -22V0H-88Z"/><path fill="#e8dcb8" d="M-74 -14V-52H74V-14Z"/><path fill="#5f7136" d="M-78 -52H78L72 -60H-72Z"/><g fill="#6c8b94">${repetir(4, (i) => `<path d="M${-68 + i * 12} -44h8v12h-8ZM${24 + i * 12} -44h8v12h-8Z"/>`)}</g>
    <path fill="#f4ecd2" stroke="#b6a87e" d="M-20 -14V-66H20V-14Z"/><path fill="#5f7136" d="M-24 -66L0 -80 24 -66Z"/>${estrela(0, -58, 7)}<path fill="#4a3826" d="M-12 -14V-36A12 12 0 0 1 12 -36V-14Z"/><path fill="#c9b98a" d="M-12 -14L-20 0H20L12 -14Z"/>
    <path stroke="#d6d8cf" stroke-width="2" d="M-46 -14V-96"/><g transform="translate(-45 -95)"><g class="bandeira-sobe"><path fill="#1f8a45" d="M0 0H27V18H0Z"/><path fill="#f7cf2e" d="M13.500 2L24 9 13.500 16 3 9Z"/><circle cx="13.500" cy="9" r="4" fill="#21468b"/></g></g>
    <g fill="#fff">${repetir(6, (i) => `<path d="M${-86 + i * 11} -5h7v5h-7ZM${26 + i * 11} -5h7v5h-7Z"/>`)}</g>${soldado(33, -3, 0.72)}` },
  // Os Apeninos com neve, os pracinhas subindo e a cobra do distintivo.
  { nome: 'Monte Castelo', larg: 176, alt: 106, canto: [1, 0], arte: `<path fill="#8fa3ad" d="M-88 -30L-58 -66 -34 -44 -8 -84 24 -50 50 -72 88 -32V0H-88Z"/><path fill="#fff" d="M-58 -66L-70 -52 -60 -55 -52 -50 -45 -54ZM-8 -84L-28 -58 -16 -62 -6 -54 4 -62 16 -58ZM50 -72L37 -60 48 -62 58 -57 64 -60Z"/><path fill="#eef3f5" d="M-88 -22Q-50 -40 -6 -32 40 -24 88 -38V0H-88Z"/><path fill="#d3dee3" d="M-88 -6Q-30 -22 20 -10 60 -4 88 -14V0H-88Z"/>
    <g fill="#5c5348"><path d="M-14 -33V-46H-8V-50H-2V-46H8V-33Z"/></g>${soldado(-62, -8, 0.6)}${soldado(-42, -13, 0.6)}${soldado(-22, -17, 0.6)}
    <circle cx="48" cy="-30" r="26" fill="#f5cf3a" stroke="#c0322a" stroke-width="5"/><g fill="none" stroke-linecap="round"><path stroke="#2c6b3a" stroke-width="7" d="M34 -14Q52 -10 58 -19 60 -28 46 -28 34 -30 40 -41"/><path stroke="#5b3526" stroke-width="2.500" d="M44 -41H55V-45"/></g><circle cx="40" cy="-42" r="5.500" fill="#2c6b3a"/><circle cx="41" cy="-44" r="1.300" fill="#fff"/>` },
  // Mata fechada, com a onça de tocaia.
  { nome: 'Selva', larg: 176, alt: 106, canto: [0, 1], arte: `<path fill="#2f6b43" d="M-88 -106H88V0H-88Z"/><g fill="#255638">${repetir(9, (i) => `<circle cx="${-84 + i * 21}" cy="${-92 + (i % 3) * 9}" r="19"/>`)}</g><path stroke="#5f4630" stroke-width="9" d="M-62 0Q-58 -50 -66 -106M52 0Q46 -50 56 -106"/><path fill="none" stroke="#6fa552" stroke-width="2.500" d="M-64 -96Q-20 -50 48 -92M-60 -84Q-6 -40 52 -78"/>
    <g transform="translate(0 -12)"><g class="onca-espia"><path fill="#e0a13e" d="M-25 -34Q-29 -50 -19 -47 0 -58 19 -47 29 -50 25 -34 28 -12 0 -10 -28 -12 -25 -34Z"/><path fill="#fbf0d6" d="M-13 -22Q0 -32 13 -22 13 -11 0 -11 -13 -11 -13 -22Z"/><g fill="#4a2f16"><circle cx="-18" cy="-26" r="2.200"/><circle cx="18" cy="-26" r="2.200"/><circle cx="-8" cy="-46" r="2.200"/><circle cx="8" cy="-46" r="2.200"/><circle cy="-42" r="2.200"/><circle cx="-20" cy="-34" r="2"/><circle cx="20" cy="-34" r="2"/><path d="M-4 -26H4L0 -21Z"/></g><circle cx="-9" cy="-34" r="4.500" fill="#dff06a"/><circle cx="9" cy="-34" r="4.500" fill="#dff06a"/><path d="M-9 -38v8M9 -38v8" stroke="#1a1c12" stroke-width="2"/><path fill="none" stroke="#4a2f16" stroke-width="1.300" d="M0 -21v3q-4 4 -8 1M0 -18q4 4 8 1"/></g></g>
    <g fill="#3f8a4c">${FOLHAS}</g><g fill="#5aa85a" transform="translate(8 4) scale(1 .7)">${FOLHAS}</g>` },
  // Muro, corda, arame farpado e um recruta pendurado.
  { nome: 'Pista', larg: 176, alt: 106, canto: [1, 1], arte: `${nuvem(58, -84)}<path fill="#7ea05a" d="M-88 -40Q-30 -52 20 -42 60 -50 88 -40V0H-88Z"/><path fill="#b08a55" d="M-88 -16Q0 -26 88 -16V0H-88Z"/><path fill="#7a5a34" d="M-26 -6Q4 -14 34 -6 20 2 4 1 -18 2 -26 -6Z"/>
    <path fill="#b9694a" stroke="#7a3f2a" d="M-80 -12V-52H-50V-12Z"/><path stroke="#7a3f2a" d="M-80 -42H-50M-80 -32H-50M-80 -22H-50M-65 -52v10M-72 -42v10M-58 -42v10M-65 -32v10M-72 -22v10M-58 -22v10"/>
    <path fill="none" stroke="#6b4a2c" stroke-width="5" d="M-32 -6L-26 -92M42 -6L36 -92M-36 -92H46"/><g transform="translate(5 -92)"><g class="balanca-corda"><path stroke="#d8c28a" stroke-width="2.500" d="M0 0V44"/><g transform="translate(0 74)">${soldado(0, 0, 0.85)}</g><path stroke="#6d7f3f" stroke-width="4" stroke-linecap="round" d="M-6 56L0 40M6 56L0 46"/></g></g>
    <g transform="translate(66 -2)">${ARAME(38)}</g>` },
  { nome: 'Blindado', larg: 92, alt: 48, lado: [1, 0.65], arte: `<g class="caveirao-treme">${BLINDADO}</g>` },
  { nome: 'Sentinela', larg: 60, alt: 78, lado: [0, 0.65], arte: `<ellipse class="chao" cx="3" cy="0" rx="26" ry="6"/><path fill="#f4ecd2" stroke="#b6a87e" d="M-19 0V-50H19V0Z"/><path fill="#c0322a" d="M-19 -8L19 -24V-15L-19 1ZM-19 -32L19 -48V-39L-19 -23Z"/><path fill="#33291c" d="M-12 0V-38A12 9 0 0 1 12 -38V0Z"/>${soldado(0, 1, 1)}<path stroke="#33291c" stroke-width="2.500" d="M11 -2L13 -34"/><path fill="#5f7136" d="M-25 -50L0 -70 25 -50Z"/>${estrela(0, -57, 5)}` },
];

const fumaca = [[0, 0], [1, 8], [2, -3], [3, 6]].map(([i, dx]) => `<circle class="fumacinha" style="--i:${i}" cx="${54 + dx}" cy="-50" r="6"/>`).join('');
const REACOES = {
  Quartel: '', Selva: '', Pista: '',
  'Monte Castelo': `${fumaca}${[[-20, -40, 62, -34], [-20, -40, 66, -20], [-14, -42, -62, -30]].map((r, i) => risco(...r, i)).join('')}`,
  Blindado: '<g class="giroflex"><circle cx="39" cy="-15" r="7" fill="#ffe28a"/></g>',
  Sentinela: '<g class="grito-placa"><rect x="-27" y="-101" width="98" height="22" rx="11"/><text x="22" y="-85">Quem vem lá?</text></g>',
};
const SONS = { Quartel: ['corneta', 0.45], 'Monte Castelo': ['tiros-longe', 0.45], Selva: ['onca', 0.7], Pista: ['apito', 0.35], Blindado: ['blindado', 0.5], Sentinela: ['tropa-marcha', 0.7] };

// Três paraquedistas descendo sobre o canto da mata, de um lado ou do outro.
const VELAME = '<path fill="#6d7f3f" d="M-26 -36Q-24 -62 0 -62 24 -62 26 -36 17 -42 9 -36 0 -42 -9 -36 -17 -42 -26 -36Z"/><path fill="#8b9b52" d="M-9 -36Q-8 -60 0 -62 8 -60 9 -36 0 -42 -9 -36Z"/><path fill="none" stroke="#eef0e0" stroke-width="1" d="M-26 -36L-3 -14M26 -36L3 -14M-9 -36L-2 -14M9 -36L2 -14"/>';
const paraquedistas = ({ L, H }) => {
  const lado = random() < 0.5 ? 0.06 : 0.76;
  return [repetir(3, (i) => `<g transform="translate(${fixo(L * lado + i * L * 0.065)} -20)"><g class="paraquedas" style="--vai:${(H * 0.72).toFixed()}px;--i:${i}"><g class="balanca-paraquedas">${VELAME}${soldado(0, 10, 0.8)}</g></g></g>`), 9400, 'salto'];
};
// Quem perde a vez leva apito do sargento.
const broncas = revezar(['PAGA DEZ!', 'ACELERADO!', 'RALA, RECRUTA!', 'BISONHO!', 'JÁ PRA FAXINA!']);
function bronca(x, y, { L }) {
  const texto = broncas(), w = texto.length * 9.5 + 30;
  return [`<g transform="translate(${fixo(Math.min(Math.max(x, w * 0.75 + 18), L - w * 0.75 - 18))} ${fixo(Math.max(46, y - 84))})"><g class="pipoco bronca"><path d="M${-w / 2} -15H${w / 2}L${w / 2 + 9} -4 ${w / 2} 13H8L0 24 -5 13H${-w / 2}L${-w / 2 - 9} 3Z"/><text y="5">${texto}</text></g></g>`, 2400, 'apito'];
}

const ORDENS = {
  anda: ['Pegou carona na viatura até o rancho.', 'Recebeu o bizu do cabo velho.', 'Safo que só: achou o azimute de primeira.', 'Acelerado, sem perder a cobertura.'],
  volta: ['Leu a carta de cabeça para baixo.', 'Última forma! Volta tudo.', 'Esqueceu o cantil no alojamento.', 'Ouviu direita e virou à esquerda.'],
  perde: ['Torou no serviço e foi pego pela ronda.', 'Coturno sem brilho: está na faxina.', 'Perdeu a cobertura. Pagando dez.', 'Caiu na escala bem no domingo.'],
  ficha: ['Ganhou um catanho com doce extra.', 'Elogio em boletim, na frente da tropa.', 'O sargento gostou. É raro, aproveite.'],
  manda: ['Missão dada: escolha um companheiro.', 'Tem vaga na viatura para mais um.'],
  recua: ['Sobrou uma boca podre para alguém.', 'O mais moderno volta para buscar a mochila.'],
};

// Terra batida e meio-fio caiado na beira da água, com sacos de areia no lugar das cascatas.
const MEIO_FIO = '<pattern id="meio-fio" width="40" height="30" patternUnits="userSpaceOnUse"><rect width="40" height="30" fill="#8a7248"/><rect width="27" height="30" fill="#f6f4ea"/></pattern>';
export const EXERCITO = {
  nome: 'Modo Exército', curto: 'Exército', classe: 'caserna', pergunta: 'pergunta do quartel', musica: 'marcha', daqui: 'do Exército',
  resumo: 'Quartel, selva e pista de obstáculos, com cartas, perguntas e gírias do Exército Brasileiro.',
  icone: '<path d="M4 20Q4 6 16 6 28 6 28 20L32 24H0Z"/><path d="M9 27h14v3H9Z"/>',
  cenario: { pecas: PECAS, alturas: ALTURAS, larguras: LARGURAS, mata: MATA, tropa: TROPA, ilha: ILHA, marcos: MARCOS, reacoes: REACOES, paredao: [[1, '#6e7f45'], [0.62, '#55652f'], [0.34, 'url(#meio-fio)'], [0.1, '#8a7248']], defs: MEIO_FIO, beira: 'sacos' },
  sons: SONS, passam: [paraquedistas, helicoptero('#55652f')], emCima: bronca,
  barulhos: { salto: [['tropa-marcha', { volume: 0.3, fundo: true }]], apito: [['apito', { volume: 0.3 }]], helicoptero: [['helicoptero', { volume: 0.3, fundo: true }]] },
  ordem: ordemDe(ORDENS), certo: revezar(['Selva!', 'Padrão!', 'Safo demais!', 'É o bizu!']), errado: revezar(['Bisonho!', 'Paga dez!', 'Tá torando?', 'Última forma!']), oi: revezar(['Selva!', 'Fala, guerreiro!', 'Qual o bizu?']),
  // Na cena do palpite, o quartel com a bandeira atrás de quem acerta, e um balde de faxina na cabeça de quem erra.
  atras: '<path fill="#55652f" d="M-10 300V250Q60 200 130 244L150 300ZM250 300L270 240Q340 196 410 250V300Z"/><path stroke="#eef0e0" stroke-width="5" d="M318 250V92"/><path fill="#1f8a45" d="M321 94h62v42h-62Z"/><path fill="#f7cf2e" d="M352 99l25 16 -25 16 -25 -16Z"/><circle cx="352" cy="115" r="9" fill="#21468b"/>',
  naCabeca: '<path fill="none" stroke="#6d7068" stroke-width="3" d="M-26 -10Q0 24 26 -10"/><path fill="#8fa3ad" stroke="#5f7078" stroke-width="2" d="M-28 -8L-20 -46H20L28 -8Z"/><path fill="#c9d4d8" d="M-21 -12L-15 -42H-7L-10 -12Z"/><path fill="#5f7078" d="M-31 -11H31V-5H-31Z"/>',
};
