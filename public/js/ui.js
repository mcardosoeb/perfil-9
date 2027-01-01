// Peças usadas por todas as telas.
import { ANIMAIS, miniatura } from './animais.js';
import { quadroDeLares } from './lares.js';
import { MODOS } from './modos.js';
export const CATEGORIAS = { pessoa: 'Pessoa', lugar: 'Lugar', animal: 'Animal', comida: 'Comida e bebida', objeto: 'Objeto', natureza: 'Natureza', tradicao: 'Festa e tradição', ano: 'Ano', digital: 'Digital' };
const CATEGORIA_DESENHO = {
  pessoa: 'M0 -1a4.5 4.5 0 1 1 .01 0M-9 10q0-9 9-9t9 9Z',
  lugar: 'M0 11C-6 4-8 1-8-3a8 8 0 0 1 16 0c0 4-2 7-8 14ZM0 0a3 3 0 1 1 .01 0',
  animal: 'M0 0C-4 0-8 5-6 8.5-4.5 11-2 9.5 0 9.5S4.5 11 6 8.5C8 5 4 0 0 0ZM-9 -1a2 2.6 0 1 0 .01 0M9 -1a2 2.6 0 1 0 .01 0M-3.8 -8.5a2 2.8 0 1 0 .01 0M3.8 -8.5a2 2.8 0 1 0 .01 0',
  comida: 'M-7 -10V-4a3 3 0 0 0 6 0V-10M-4 -10V11M6 11V-10C2 -8 2 0 3 2H6',
  objeto: 'M-9 -4L0 -9 9 -4V6L0 11-9 6ZM-9 -4L0 1 9 -4M0 1V11',
  natureza: 'M-8 9C-10 -4 -2 -10 9 -10 10 2 3 9 -8 9ZM-10 11L3 -3',
  tradicao: 'M-10 10L-5 -3 4 6ZM-1 -5C-1 -8 1 -10 3 -10M3 1C6 -1 9 0 10 2M2 -3L8 -8M9 -4h.01M5 -10h.01',
  ano: 'M-9 -7H9V10H-9ZM-9 -2H9M-5 -10v5M5 -10v5M-4 3h.01M0 3h.01M4 3h.01M-4 6.5h.01M0 6.5h.01',
  digital: 'M-6 -11H6V11H-6ZM-2 7.5h4M-3 -4l-1.5 2 1.5 2M3 -4l1.5 2 -1.5 2',
};
export const iconeCategoria = (c) => `<svg class="icone" viewBox="-12 -12 24 24" aria-hidden="true"><path d="${CATEGORIA_DESENHO[c]}"/></svg>`;

// O 9 do nome: um cano de duas voltas com o caramelo na janela.
export const nove = () => `<svg class="nove" viewBox="0 0 100 128" aria-hidden="true"><defs><clipPath id="janela-nove"><circle cx="50" cy="48" r="29"/></clipPath></defs>
  <circle cx="50" cy="48" r="29" fill="#7cc4cf"/><g clip-path="url(#janela-nove)"><path d="M10 70q20-14 40-6t44-6v40H10Z" fill="#6f8f3a"/><g transform="translate(49 93) scale(1.22)">${ANIMAIS.amarelo.arte()}</g></g>
  <path d="M86 48A36 36 0 1 0 14 48 36 36 0 1 0 86 48C87 84 72 106 44 118" fill="none" stroke="#f5b81f" stroke-width="17"/></svg>`;
export const logo = (classe = '') => `<span class="logo ${classe}" role="img" aria-label="CARDOSO 9"><span aria-hidden="true">CARDOSO</span>${nove()}</span>`;

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ESCAPES[c]);
export const casas = (n) => `${n} ${n === 1 ? 'casa' : 'casas'}`;

const traco = (d) => `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const ICONES = {
  tema: traco('M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z'),
  som: traco('M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11'),
  mudo: traco('M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM16 9.5l5 5M21 9.5l-5 5'),
  cheia: traco('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'),
  menu: traco('M4 7h16M4 12h16M4 17h16'),
  ajustes: traco('M12 8.800a3.200 3.200 0 1 0 .01 0M10.300 3h3.400l.5 2.500 1.700 1 2.400-.8 1.700 2.900-1.900 1.700v2l1.900 1.700-1.700 2.900-2.400-.8-1.700 1-.5 2.500h-3.400l-.5-2.500-1.700-1-2.400.8-1.700-2.900 1.900-1.700v-2L4 8.600l1.700-2.900 2.400.8 1.700-1Z'),
  celular: traco('M7.5 3h9v18h-9ZM11 18h2'),
  subir: traco('M12 19V5M6 11l6-6 6 6'),
  tirar: traco('M6 6l12 12M18 6L6 18'),
  desfazer: traco('M9 6L4 11l5 5M4 11h10a5.5 5.5 0 0 1 0 8h-3'),
  voltar: traco('M14 6l-6 6 6 6'),
  seta: traco('M10 6l6 6-6 6'),
};

export function textoSurpresa({ tipo, casas: n }, nome) {
  return {
    anda: `${nome} avança ${casas(n)}.`, volta: `${nome} volta ${casas(n)}.`,
    pergunta: `Pergunta para ${nome}`, perde: `${nome} perde a vez.`, ficha: `${nome} ganhou uma ficha de palpite, que vale fora da vez.`,
    manda: `${nome} escolhe alguém para avançar ${casas(n)}.`, recua: `${nome} escolhe alguém para voltar ${casas(n)}.`,
  }[tipo];
}
// Aviso de surpresa com o botão de continuar, igual nos dois aparelhos.
export function surpresa(e, comBotoes = true) {
  const vez = e.jogadores[e.vez], escolhe = ['manda', 'recua'].includes(e.surpresa.tipo);
  if (e.surpresa.tipo === 'pergunta') return pergunta(e, comBotoes);
  const efeito = esc(textoSurpresa(e.surpresa, vez.nome));
  return `<div class="surpresa"><small>Número ${e.surpresa.numero}: ordem do dia</small>${MODOS[e.config.modo] ? `<h2>${MODOS[e.config.modo].ordem(e.surpresa, e.rodada)}</h2><p>${efeito}</p>` : `<h2>${efeito}</h2>`}</div>
    ${!comBotoes ? '' : escolhe ? `<div class="pilha">${e.jogadores.filter((j) => j !== vez).map((j) => `<button class="botao vazado com-peao" data-a="seguir" data-id="${j.id}">${miniatura(j.cor)}${esc(j.nome)}</button>`).join('')}</div>`
      : '<button class="botao grande" data-a="seguir">Continuar</button>'}`;
}
// Pergunta dos modos temáticos: quem está na vez diz a resposta em voz alta, e alguém toca nela em qualquer aparelho.
function pergunta({ surpresa: s, jogadores, vez, config }, comBotoes) {
  const { nome } = jogadores[vez], pronta = s.marcada !== undefined;
  return `<div class="surpresa"><small>Número ${s.numero}: ${MODOS[config.modo]?.pergunta ?? 'pergunta'} para ${esc(nome)}</small><h2>${esc(s.texto)}</h2>${pronta ? '' : '<p>Acertou, avança 2 casas. Errou, volta 1.</p>'}</div>
    <div class="pilha opcoes">${s.opcoes.map((o, i) => `<button class="botao vazado ${pronta ? (i === s.certa ? 'certa' : i === s.marcada ? 'errada' : 'apagada') : ''}" ${pronta || !comBotoes ? 'disabled' : `data-a="responderPergunta" data-opcao="${i}"`}><i>${'ABC'[i]}</i>${esc(o)}</button>`).join('')}</div>
    ${pronta ? `<div class="veredito" role="status"><b>${s.certo ? 'Certo!' : 'Errado!'} ${esc(nome)} ${s.certo ? 'avança' : 'volta'} ${casas(s.casas)}.</b><p>${esc(s.depois)}</p></div>${comBotoes ? '<button class="botao grande" data-a="seguir">Continuar</button>' : ''}` : ''}`;
}
export const fichas = (j) => (j.fichas ? `<span class="fichas" aria-label="${j.fichas} ${j.fichas === 1 ? 'ficha' : 'fichas'} de palpite">${'<u></u>'.repeat(Math.min(j.fichas, 5))}</span>` : '');

export { ANIMAIS, animal, miniatura } from './animais.js';

// Relógio do palpite: cada aparelho conta sozinho a partir do que o servidor mandou.
let relogioAtual = {}, avisado = null, aoAcabar = null, aoContar = null, ultimo = null;
// Chamada a cada segundo nos 10 finais.
export const nosSegundosFinais = (f) => { aoContar = f; };
export const quandoAcabarTempo = (f) => { aoAcabar = f; };
export function relogio(e) {
  if (!e.prazo) return '';
  if (relogioAtual.prazo !== e.prazo) relogioAtual = { prazo: e.prazo, fim: Date.now() + e.prazo - e.agora, total: e.segundos * 1000 };
  return `<div class="tempo" data-prazo="${e.prazo}" role="timer"><i></i><b></b></div>`;
}
setInterval(() => {
  for (const t of document.querySelectorAll('.tempo')) {
    const falta = Math.max(0, relogioAtual.fim - Date.now());
    t.firstChild.style.transform = `scaleX(${falta / relogioAtual.total})`;
    t.lastChild.textContent = falta ? `${Math.ceil(falta / 1000)} s` : 'Tempo!';
    t.classList.toggle('pouco', falta < 10_000);
    const segundos = Math.ceil(falta / 1000), marca = `${relogioAtual.prazo} ${segundos}`;
    if (falta && segundos <= 10 && ultimo !== marca) { ultimo = marca; aoContar?.(segundos); }
    if (!falta && avisado !== relogioAtual.prazo) { avisado = relogioAtual.prazo; aoAcabar?.(); }
  }
}, 200);

export const vibrar = (padrao = 25) => { try { navigator.vibrate?.(padrao); } catch { /* sem vibração */ } };

let sumir;
export function avisar(texto) {
  const a = document.getElementById('aviso');
  a.textContent = texto;
  a.classList.add('visivel');
  clearTimeout(sumir);
  sumir = setTimeout(() => a.classList.remove('visivel'), 3500);
}

const janela = document.getElementById('janela');
janela.addEventListener('click', (ev) => { if (ev.target === janela || ev.target.closest('[data-fechar]')) janela.close(); });
export function abrirJanela(titulo, html, aoClicar) {
  janela.innerHTML = `<div class="janela-corpo"><header><h2>${titulo}</h2><button class="redondo" data-fechar aria-label="Fechar">${ICONES.tirar}</button></header>${html}</div>`;
  janela.onclick = (ev) => {
    const b = ev.target.closest('[data-j]');
    if (b) { if (!('fica' in b.dataset)) janela.close(); aoClicar?.(b.dataset.j, b); }
  };
  if (!janela.open) janela.showModal();
}
export const confirmar = (titulo, texto, botao, fazer) =>
  abrirJanela(titulo, `<p>${texto}</p><div class="fila"><button class="botao vazado" data-fechar>Cancelar</button><button class="botao" data-j="sim">${botao}</button></div>`, fazer);

export const zerarVistas = (e, conexao) => confirmar('Zerar o histórico?', 'Todas as cartas e palavras desta sala voltam a ser inéditas, também as que saíram há pouco. As vitórias e as palavras guardadas ficam. Não dá para desfazer.', 'Zerar', () => conexao.agir('zerarVistas'));
export const botaoPular = '<button class="botao vazado pular" data-t="pular">Pular carta</button>';
export const pularCarta = (e, conexao, dados = {}) => confirmar('Pular esta carta?', `Sai outra carta, com os 20 números fechados. Ninguém anda, e a vez continua com ${esc(e.jogadores[e.vez].nome)}.`, 'Pular carta', () => conexao.agir('pularCarta', dados));
export const foiPulada = (antes, agora) => antes?.rodada === agora.rodada && agora.puladas > (antes.puladas ?? 0);

export function guardar(chave, valor) { try { valor === null ? localStorage.removeItem(chave) : localStorage.setItem(chave, valor); } catch { /* modo privado */ } }
export function ler(chave) { try { return localStorage.getItem(chave); } catch { return null; } }

export function trocarTema() {
  const novo = document.documentElement.dataset.tema === 'noite' ? 'dia' : 'noite';
  document.documentElement.dataset.tema = novo;
  guardar('tema', novo);
}

// Tela acesa enquanto a partida está aberta.
let trava = null;
export async function manterAcesa() {
  if (trava || !navigator.wakeLock || document.visibilityState !== 'visible') return;
  try {
    trava = await navigator.wakeLock.request('screen');
    trava.addEventListener('release', () => { trava = null; });
  } catch { trava = null; }
}

// Letra da carta no celular: 1 é o normal.
export function tamanhoLetra(muda = 0) {
  const t = Math.min(1.6, Math.max(0.8, (Number(ler('letra')) || 1) + muda));
  if (muda) guardar('letra', t.toFixed(1));
  document.documentElement.style.setProperty('--letra', t);
}

// Redesenha só o que mudou, sem perder a rolagem.
export function desenhar(el, html) {
  if (el.ultimoHtml === html) return;
  const rolagem = el.scrollTop;
  el.innerHTML = html;
  el.ultimoHtml = html;
  el.scrollTop = rolagem;
}

// Cadastro de jogadores: igual no tabuleiro e no celular.
// Quantas cartas do nível e das categorias escolhidas podem sair agora.
const prontas = (b) => (!b ? '' : `<p class="fraco">${b.prontas === b.total ? `${b.total} cartas prontas para jogar.` : `${b.prontas} de ${b.total} cartas prontas. ${b.ineditas ? 'As outras já saíram em alguma partida desta sala.' : 'As outras saíram há menos de 2 meses.'}`}${b.prontas < 15 ? ` <b>São poucas: marque mais categorias ou o nível Misturado.${b.ineditas ? ' Quando as inéditas acabarem, voltam as que descansaram 2 meses.' : ''}</b>` : ''}</p>`);
export function cadastro(e, noCelular = false, um = false) {
  const quantas = (j) => e.palavras?.[j.id] ?? 0;
  return `<section class="cadastro">${um && !e.config.distancia ? '' : `<h2>Como vocês vão jogar?</h2>${segmentos('distancia', e.config.distancia, [[false, 'Todos juntos', 'na mesma casa'], [true, 'A distância', 'cada um na sua casa']])}`}
    <h2>Quem vai jogar?</h2>
    <p class="fraco">Toque nos personagens, ${e.config.distancia ? 'na ordem em que vão jogar' : 'na ordem em que vocês estão sentados'}. De 2 a 10.</p>
    <div class="bichos">${Object.entries(ANIMAIS).map(([cor, a]) => {
      const i = e.jogadores.findIndex((j) => j.cor === cor);
      return `<button data-a="${i < 0 ? `adicionarJogador" data-cor="${cor}` : `removerJogador" data-id="${e.jogadores[i].id}`}" aria-pressed="${i >= 0}">${miniatura(cor)}<b>${a.nome}</b>${i < 0 ? '' : `<i>${i + 1}</i>`}</button>`;
    }).join('')}</div>
    <ol class="lista-jogadores">${e.jogadores.map((j, i) => `<li>${miniatura(j.cor)}<b>${esc(j.nome)}</b>${vitorias(e, j)}
      ${i ? `<button class="redondo" data-a="subirJogador" data-id="${j.id}" aria-label="Subir ${esc(j.nome)}">${ICONES.subir}</button>` : ''}
      <button class="redondo" data-a="removerJogador" data-id="${j.id}" aria-label="Tirar ${esc(j.nome)}">${ICONES.tirar}</button></li>`).join('')}</ol>
    ${e.config.distancia ? quadroDeLares(e) : ''}
    ${e.jogadores.length && !e.config.distancia ? `<h3>Palavras secretas</h3><p class="fraco">${noCelular ? 'Cada um toca no seu personagem e cadastra 5 palavras. Elas só saem quando ele for o leitor e ficam guardadas para as próximas partidas.' : 'No celular, cada um cadastra 5 palavras, que só saem quando ele for o leitor.'}</p>
      <ul class="secretas">${e.jogadores.map((j) => { const n = quantas(j), dentro = `${miniatura(j.cor)}<b>${esc(j.nome)}</b><span class="${n >= 5 ? 'pronto' : ''}">${n >= 5 ? 'Pronto' : `${n} de 5`}</span>`; return `<li>${noCelular ? `<button data-t="palavras" data-id="${j.id}">${dentro}${ICONES.seta}</button>` : dentro}</li>`; }).join('')}</ul>` : ''}
    <h3>Tamanho da missão</h3>${segmentos('casas', e.config.casas, [[40, 'Curta', '40 casas'], [60, 'Média', '60 casas'], [80, 'Longa', '80 casas']])}
    <button class="extrema" data-a="configurar" data-casas="150" aria-pressed="${e.config.casas === 150}"><svg viewBox="0 0 24 32" aria-hidden="true"><path d="M14 1L3 18h7l-3 13L21 12h-8Z"/></svg><b>Modo extremo</b><small>150 casas, com tempestade no rio. Partida muito longa.</small></button>
    ${Object.entries(MODOS).map(([id, m]) => { const sim = e.config.modo === id; return `<button class="extrema ${id}" data-a="configurar" data-modo="${sim ? '' : id}" aria-pressed="${sim}"><svg viewBox="0 0 32 32" aria-hidden="true">${m.icone}</svg><b>${m.nome}</b><small>${sim ? 'Ligado. Toque para voltar ao Rio Paraná.' : m.resumo}</small></button>`; }).join('')}
    <h3>Tempo para o palpite</h3>${segmentos('tempo', e.config.tempo, [[0, 'Livre', 'sem relógio'], [30, '30', 'segundos'], [60, '60', 'segundos']])}
    <p class="fraco">Quem usa a ficha de palpite, fora da vez, sempre tem relógio: ${e.config.tempo || 30} segundos.</p>
    ${MODOS[e.config.modo] ? `<p class="fraco">No ${MODOS[e.config.modo].nome}, o nível e as categorias só valem quando as cartas ${MODOS[e.config.modo].daqui} acabarem.</p>` : ''}
    <h3>Nível das cartas</h3>${segmentos('nivel', e.config.nivel, [['fácil', 'Fácil', 'bem conhecidas'], ['médio', 'Médio', 'precisa pensar'], ['difícil', 'Difícil', 'para quem sabe'], ['todos', 'Misturado', 'os três níveis']])}
    <h3>Categorias no baralho</h3><div class="filtros">${Object.entries(CATEGORIAS).map(([c, n]) => `<button class="${c}" data-a="configurar" data-categoria="${c}" aria-pressed="${e.config.categorias.includes(c)}">${iconeCategoria(c)}${n}</button>`).join('')}</div>
    <h3>Cartas que já saíram</h3>${segmentos('ineditas', e.baralho?.ineditas, [[false, 'Voltam', 'depois de 2 meses'], [true, 'Somente inéditas', 'as que nunca saíram']])}
    ${prontas(e.baralho)}
    ${e.baralho?.vistas ? '<button class="botao vazado" data-t="zerar">Zerar o histórico de cartas</button>' : ''}
    <div class="comecar"><button class="botao grande" data-t="iniciar" ${e.jogadores.length < 2 ? 'disabled' : ''}>Começar partida</button></div></section>`;
}
const segmentos = (campo, atual, opcoes) => `<div class="segmentos">${opcoes.map(([n, t, s]) => `<button data-a="configurar" data-${campo}="${n}" aria-pressed="${atual === n}">${t}<small>${s}</small></button>`).join('')}</div>`;

// Junta os data-* de um botão numa ação do jogo.
export function acaoDoBotao(b) {
  const { a, id, cor, casas: c, tempo, categoria, nivel, ineditas, lar, distancia, modo, opcao } = b.dataset;
  return [a, { ...(id && { id: Number(id) }), ...(cor && { cor }), ...(c && { casas: Number(c) }), ...(tempo && { tempo: Number(tempo) }), ...(categoria && { categoria }), ...(nivel && { nivel }), ...(lar && { lar: Number(lar) }), ...(distancia && { distancia: distancia === 'true' }), ...(modo !== undefined && { modo }), ...(opcao && { opcao: Number(opcao) }), ...(ineditas && { ineditas: ineditas === 'true' }) }];
}

export const nomeDaSala = (e) => `Sala <b>${esc(e.nome)}</b> <span>${e.codigo}</span>`;

export const vitorias = (e, j) => (e.vitorias[j.nome] ? `<em class="vitorias">${e.vitorias[j.nome]} ${e.vitorias[j.nome] === 1 ? 'vitória' : 'vitórias'}</em>` : '');
export const jogador = (e, id) => e.jogadores.find((j) => j.id === id);

export function resumo(e) {
  const r = e.resultado;
  const linhas = r.movimentos.map((m) => {
    const j = jogador(e, m.id);
    const porque = { acertou: 'acertou', leitor: 'leu a carta', ninguem: 'leu, e ninguém acertou' }[m.motivo];
    return `<li>${miniatura(j.cor)}<span><b>${esc(j.nome)}</b> ${porque}</span><strong>+${m.passos}</strong></li>`;
  });
  if (!linhas.length) return '<p class="fraco">Ninguém acertou desta vez. Ninguém anda.</p>';
  return `<ul class="resumo">${linhas.join('')}</ul>`;
}
