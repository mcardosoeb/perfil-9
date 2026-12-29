// Tela do Stop. Um aparelho só, no meio da mesa: não há sala nem envio de dados.
import { agir, LETRAS, LETRAS_DA_RODA, letrasDe, MAX_JOGADORES, novaPartida } from './regras.js';
import { CARTAS } from './temas.js';
import { montarRoda } from './roda.js';
import { ligarSom, tocar } from './som.js';
import { marcarPartida } from '../js/jogou.js';
import { abrirRecado } from '../js/recado.js';

const $ = (s) => document.querySelector(s);
const esquerda = $('#esquerda'), direita = $('#direita'), cobre = $('#cobre');
const deitado = matchMedia('(min-aspect-ratio: 1/1)');
let roda, montada = '';
// Celular e tablet menor (até uns 8 polegadas) jogam no teclado, ou na roleta se quiserem. Vale o tamanho do aparelho, não o da janela, que muda com as barras do navegador.
const pequeno = () => Math.min(screen.width, screen.height) < 760;
const noTeclado = () => pequeno() && ajustes.modo !== 'roleta';
const ler = (chave, padrao) => { try { return JSON.parse(localStorage.getItem(chave)) ?? padrao; } catch { return padrao; } };
const gravar = (chave, valor) => { try { localStorage.setItem(chave, JSON.stringify(valor)); } catch { /* segue sem lembrar */ } };

const ajustes = { nomes: ['', '', ''], segundos: 10, meta: 3, emVolta: true, som: true, modo: 'teclado', ...ler('stop-ajustes', {}) };
let e = ler('stop-partida', null); // null: cadastro
if (e?.fase === 'vez') e = agir(e, 'pausar'); // a página foi reaberta no meio da vez
let fimDaVez = 0, relogio = 0, proximoTique = 0, tac = false;

const ICONES = {
  voltar: '<path d="M15 4l-8 8 8 8"/>', som: '<path d="M4 9v6h4l5 4V5L8 9zM17 8.500a5 5 0 0 1 0 7M19.500 6a8.500 8.500 0 0 1 0 12"/>', mudo: '<path d="M4 9v6h4l5 4V5L8 9zM17 9.500l5 5M22 9.500l-5 5"/>',
  sair: '<path d="M6 6l12 12M18 6L6 18"/>', mais: '<path d="M12 5v14M5 12h14"/>',
};
function el(tag, atributos = {}, ...filhos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(atributos)) {
    if (k.startsWith('on')) { if (v) n.addEventListener(k.slice(2), v); }
    else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...filhos.filter((f) => f != null && f !== false));
  return n;
}
function icone(nome, rotulo, onclick, tag = 'button', mais = {}) {
  const b = el(tag, { class: 'icone', 'aria-label': rotulo, onclick, ...mais });
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[nome]}</svg>`;
  return b;
}
const nomeDe = (i) => e.jogadores[i].nome;
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

function fazer(acao, valor) {
  const antes = e;
  e = agir(e, acao, valor);
  if (e === antes) return false;
  if (e.carta !== antes.carta) lembrarCarta();
  if (e.fase === 'vez' && (antes.fase !== 'vez' || e.vez !== antes.vez)) iniciarTempo();
  if (e.fase !== 'vez') pararTempo();
  if (antes.usadas.length && !e.usadas.length) tocar('sobe');
  gravar('stop-partida', e);
  desenhar();
  return true;
}
function lembrarCarta() {
  const vistas = ler('stop-vistas', []).filter((c) => c !== e.carta);
  gravar('stop-vistas', [...vistas, e.carta].slice(-(CARTAS.length - 1)));
}

// O tempo segue o relógio, e não a contagem de quadros, para não atrasar em aparelho lento.
function iniciarTempo() {
  clearInterval(relogio);
  fimDaVez = performance.now() + e.segundos * 1000;
  proximoTique = performance.now() + 200;
  tac = false;
  relogio = setInterval(contar, 100);
}
function pararTempo() { clearInterval(relogio); relogio = 0; }
function contar() {
  const resta = fimDaVez - performance.now();
  if (resta <= 0) { tocar('tempo'); navigator.vibrate?.(300); fazer('acabouTempo'); return; }
  tiquetaquear();
  mostrarTempo(resta);
}
// Tic-tac: 2 batidas por segundo, iguais até o fim, porque acelerar dava muita pressão. Marcadas um pouco antes, no relógio do áudio, para sair no ritmo.
function tiquetaquear() {
  const agora = performance.now();
  proximoTique = Math.max(proximoTique, agora);
  while (proximoTique < Math.min(agora + 180, fimDaVez)) {
    tocar('tique', { volume: 0.7, tom: tac ? 0.8 : 1, em: (proximoTique - agora) / 1000 });
    tac = !tac;
    proximoTique += 500;
  }
}
function mostrarTempo(resta = fimDaVez - performance.now()) {
  roda.tempo(resta / (e.segundos * 1000));
  roda.svg.classList.toggle('acabando', resta <= 3000);
  const faltam = e.pedir - e.marcadas.length;
  roda.escrever(String(Math.ceil(resta / 1000)), faltam ? (faltam === 1 ? 'toque na letra' : `toque em ${faltam} letras`) : 'PASSAR', faltam ? (faltam === 1 ? 'letra?' : `${faltam} letras`) : 'PASSAR');
}

const cartao = (tema, fechada = false) => el('div', { class: `carta${fechada ? ' fechada' : ''}` },
  ...CARTAS[e.carta].map((t, i) => el(fechada ? 'button' : 'div', { class: `tema${!fechada && i !== tema ? ' fora' : ''}`, onclick: fechada && (() => { tocar('tecla'); fazer('tema', i); }) }, el('span', {}, t), fechada && el('small', {}, i ? 'Desafio' : 'Mais fácil'))));

function placar() {
  return el('ol', { class: 'placar' }, ...e.jogadores.map((j, i) => el('li', { class: `${i === e.vez && !['rodada', 'fim'].includes(e.fase) ? 'vez' : ''}${e.dentro.includes(i) ? '' : ' fora'}`, 'aria-current': i === e.vez && 'true' },
    el('b', {}, j.nome), el('span', { class: 'ganhas', 'aria-label': plural(j.cartas, 'carta', 'cartas') }, ...Array.from({ length: Math.max(e.meta, j.cartas) }, (_, n) => el('i', { class: n < j.cartas ? 'cheia' : '' }))))));
}
const barra = () => el('div', { class: 'barra' },
  icone('sair', 'Sair da partida', () => janela('sair')),
  icone(ajustes.som ? 'som' : 'mudo', ajustes.som ? 'Desligar o som' : 'Ligar o som', trocarSom));
function trocarSom() { ajustes.som = !ajustes.som; gravar('stop-ajustes', ajustes); ligarSom(ajustes.som); desenhar(); }

let aberta = null; // janela por cima: 'sair'
function janela(qual) { if (e?.fase === 'vez') fazer('pausar'); aberta = qual; desenhar(); }

// O cadastro mostra sempre a roda do brinquedo; a partida, a tela que serve ao aparelho.
function arrumarRoda() {
  const tela = e && noTeclado() ? 'teclado' : 'roda', letras = e ? letrasDe(e) : LETRAS_DA_RODA, qual = `${tela} ${deitado.matches} ${letras.length}`;
  document.body.dataset.tela = e && tela === 'roda' && pequeno() ? 'roleta' : tela; // para o CSS: roda em aparelho pequeno
  if (qual !== montada) { roda = montarRoda($('#roda'), tela, deitado.matches, letras); montada = qual; }
  roda.virar(ajustes.emVolta && tela === 'roda');
}
deitado.addEventListener('change', () => desenhar());

function desenhar() {
  document.body.dataset.fase = e?.fase ?? 'cadastro';
  arrumarRoda();
  roda.svg.classList.remove('acabando');
  for (const [l, t] of roda.teclas) {
    t.classList.toggle('usada', !!e?.usadas.includes(l));
    t.classList.toggle('marcada', !!e?.marcadas.includes(l));
    t.setAttribute('aria-disabled', String(!e || e.fase !== 'vez' || e.usadas.includes(l)));
  }
  roda.botao.classList.toggle('pronto', !!e && (e.fase === 'pronto' || (e.fase === 'vez' && e.marcadas.length === e.pedir)));
  cobre.hidden = true;
  if (!e) return cadastro();
  if (e.fase === 'vez') mostrarTempo(); else { roda.tempo(1); roda.escrever(e.fase === 'pronto' ? 'Começar' : '', e.fase === 'pronto' ? nomeDe(e.vez).slice(0, 14) : '', ''); }

  const jogando = ['pronto', 'vez'].includes(e.fase);
  const acoes = el('div', { class: 'acoes' },
    jogando && e.anterior && el('button', { onclick: () => fazer('naoValeu') }, `A resposta de ${nomeDe(e.anterior.quem)} não valeu`),
    e.fase === 'pronto' && e.antes && el('button', { onclick: () => fazer('voltar') }, e.aviso.motivo === 'tempo' ? `${nomeDe(e.aviso.quem)} foi a tempo` : 'Desfazer'));
  const aviso = e.aviso && `${nomeDe(e.aviso.quem)} saiu da rodada${e.aviso.motivo === 'tempo' ? ': o tempo acabou' : ''}.`;
  const carta = e.tema === null ? '' : cartao(e.tema);
  const desempate = e.pedir > 1 && jogando && el('p', { class: 'desempate' }, `Desempate: ${e.pedir} respostas por vez, com letras diferentes.`);
  const agora = el('div', { class: 'agora', 'aria-live': 'polite' }, aviso && jogando && el('p', {}, aviso), jogando && el('h2', {}, el('small', {}, 'Vez de'), nomeDe(e.vez)));
  esquerda.replaceChildren(barra(), carta, desempate || '');
  direita.replaceChildren(agora, placar(), acoes);

  if (aberta === 'sair') return cobrir(el('div', { class: 'aviso' }, el('h2', {}, 'Sair da partida?'), el('p', {}, 'O placar desta partida será apagado.'),
    el('div', { class: 'acoes' }, el('button', { class: 'cheio', onclick: () => { aberta = null; desenhar(); } }, 'Continuar jogando'), el('button', { onclick: encerrar }, 'Sair'))));
  if (e.fase === 'carta') return cobrir(el('div', { class: 'aviso' },
    el('h2', {}, e.pedir > 1 ? 'Acabaram as letras!' : `${nomeDe(e.vez)}, escolha um tema`),
    e.pedir > 1 && el('p', {}, `Desempate entre ${e.dentro.map(nomeDe).join(', ').replace(/, ([^,]*)$/, ' e $1')}: agora são ${e.pedir} respostas por vez. ${nomeDe(e.vez)} escolhe o tema.`),
    cartao(null, true),
    el('div', { class: 'acoes' }, el('button', { onclick: () => fazer('outraCarta') }, 'Trocar a carta'))));
  if (e.fase === 'rodada' || e.fase === 'fim') {
    const fim = e.fase === 'fim';
    cobrir(el('div', { class: `aviso ganhou${fim ? ' fim' : ''}` }, el('p', {}, aviso),
      el('h2', {}, fim ? `${nomeDe(e.ganhador)} venceu a partida!` : `${nomeDe(e.ganhador)} ganhou ${e.premio > 1 ? `${e.premio} cartas` : 'a carta'}!`),
      fim ? placar() : cartao(e.tema),
      el('div', { class: 'acoes' },
        fim ? el('button', { class: 'cheio', onclick: () => comecar(e.jogadores.map((j) => j.nome)) }, 'Jogar de novo') : el('button', { class: 'cheio', onclick: () => fazer('proximaRodada') }, 'Próxima carta'),
        el('button', { onclick: () => fazer('voltar') }, e.aviso.motivo === 'tempo' ? `${nomeDe(e.aviso.quem)} foi a tempo` : 'Desfazer'),
        fim && el('button', { onclick: encerrar }, 'Trocar jogadores'))));
  }
}
function cobrir(conteudo) { cobre.replaceChildren(conteudo); cobre.hidden = false; }
function encerrar() { aberta = null; e = null; pararTempo(); gravar('stop-partida', null); desenhar(); }

function comecar(nomes) {
  e = novaPartida({ nomes, segundos: ajustes.segundos, meta: ajustes.meta, letras: noTeclado() ? LETRAS : LETRAS_DA_RODA, totalCartas: CARTAS.length, vistas: ler('stop-vistas', []) });
  lembrarCarta();
  gravar('stop-partida', e);
  marcarPartida('partida');
  tocar('sobe');
  manterAcesa();
  desenhar();
}

function cadastro() {
  roda.tempo(1);
  roda.escrever('STOP', '');
  const salvar = () => gravar('stop-ajustes', ajustes);
  const opcoes = (titulo, chave, lista) => el('fieldset', {}, el('legend', {}, titulo), el('div', { class: 'opcoes' }, ...lista.map(([v, t]) =>
    el('label', {}, el('input', { type: 'radio', name: chave, checked: ajustes[chave] === v, onchange: () => { ajustes[chave] = v; salvar(); if (chave === 'modo') { const alto = direita.scrollTop; desenhar(); direita.scrollTop = alto; } else roda.virar(ajustes.emVolta); } }), el('span', {}, t)))));
  const campos = ajustes.nomes.map((n, i) => el('div', { class: 'nome' },
    el('input', { type: 'text', value: n, maxlength: 14, placeholder: `Jogador ${i + 1}`, 'aria-label': `Nome do jogador ${i + 1}`, autocomplete: 'off', autocapitalize: 'words', oninput: (ev) => { ajustes.nomes[i] = ev.target.value; salvar(); } }),
    ajustes.nomes.length > 2 && icone('sair', `Tirar jogador ${i + 1}`, () => { ajustes.nomes.splice(i, 1); salvar(); desenhar(); })));
  esquerda.replaceChildren();
  direita.replaceChildren(...[
    el('div', { class: 'barra' }, icone('voltar', 'Voltar aos jogos', null, 'a', { href: '/' }), icone(ajustes.som ? 'som' : 'mudo', ajustes.som ? 'Desligar o som' : 'Ligar o som', trocarSom)),
    el('h1', {}, 'Stop'),
    el('p', { class: 'regra' }, 'Diga uma palavra do tema, aperte a letra em que ela começa e bata no botão do meio para passar a vez.'),
    el('fieldset', {}, el('legend', {}, 'Quem joga, na ordem da mesa'), el('div', { class: 'nomes' }, ...campos,
      ajustes.nomes.length < MAX_JOGADORES && el('button', { class: 'mais', onclick: () => { ajustes.nomes.push(''); salvar(); desenhar(); direita.querySelectorAll('.nome input')[ajustes.nomes.length - 1].focus(); } }, 'Mais um'))),
    pequeno() && opcoes('Tela', 'modo', [['teclado', 'Teclado'], ['roleta', 'Roleta']]),
    opcoes('Tempo para responder', 'segundos', [[10, '10 s'], [15, '15 s'], [20, '20 s']]),
    opcoes('Cartas para vencer', 'meta', [[3, '3'], [5, '5'], [7, '7']]),
    !noTeclado() && opcoes('Letras', 'emVolta', [[true, 'Viradas para a mesa'], [false, 'Todas de pé']]),
    el('button', { class: 'cheio jogar', onclick: () => comecar(ajustes.nomes.map((n, i) => n.trim() || `Jogador ${i + 1}`)) }, 'Jogar'),
    el('button', { class: 'recado', onclick: () => abrirRecado('stop') }, 'Erro ou sugestão')].filter(Boolean));
}

// Toque: vale no instante em que o dedo encosta.
function apertar(alvo) {
  const tecla = alvo.closest('.tecla'), botao = alvo.closest('.botao');
  if (!e || !cobre.hidden) return;
  if (tecla) { if (fazer('letra', tecla.dataset.letra)) tocar('tecla'); return; }
  if (!botao) return;
  if (fazer(e.fase === 'pronto' ? 'comecar' : 'passar')) { tocar('botao'); botao.classList.remove('bateu'); botao.getBBox(); botao.classList.add('bateu'); } else if (e.fase === 'vez') { botao.classList.remove('nega'); botao.getBBox(); botao.classList.add('nega'); }
}
$('#roda').addEventListener('pointerdown', (ev) => { ev.preventDefault(); apertar(ev.target); });
$('#roda').addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); apertar(ev.target); } });
addEventListener('keydown', (ev) => { // teclado do computador
  if (ev.target.matches('input, button, a, .tecla, .botao') || ev.ctrlKey || ev.metaKey) return;
  const l = ev.key.toUpperCase();
  if (roda.teclas.has(l)) apertar(roda.teclas.get(l)); else if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); apertar(roda.botao); }
});

let trava = null;
async function manterAcesa() { try { trava = await navigator.wakeLock?.request('screen'); } catch { /* a tela segue a regra do aparelho */ } }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (e?.fase === 'vez') fazer('pausar'); } else if (e && trava?.released !== false) manterAcesa();
});

ligarSom(ajustes.som);
desenhar();
