import { DESCANSAM, MICOS } from '../regras/leilao.js';
import { bichoFeliz, bichoTriste, tocar } from '../js/som.js';
import { acao, bicho, esc, guardar, lembrar, pintar, plural, vibrar } from '../js/util.js';

export const SONS = ['carimbo', 'tambor', 'fogos', 'trovao', 'sino', 'tecla'];
export const DENTRO = { ouro: 'ouro', bomba: 'bomba', ima: 'ima', mico: 'mico', pagou: 'mico', fugiu: 'mico' };
export const peca = (nome, classe = '') => `<img class="${classe}" src="/experimentar/pecas/leilao/${nome}.webp" alt="" draggable="false">`;
for (const nome of ['bau-aberto', 'moeda', 'ouro', 'bomba', 'ima', 'mico']) new Image().src = `/experimentar/pecas/leilao/${nome}.webp`; // para o baú abrir sem piscar
export const moedas = (n) => plural(n, 'moeda', 'moedas');
export const conta = (e, nome) => ({ ouro: `${nome} abriu e achou ${moedas(e.valor)}!`, bomba: `Bomba! ${nome} perdeu ${moedas(e.valor)}.`, ima: e.valor ? `Um ímã! ${nome} levou ${e.valor === 1 ? 'a moeda' : `as ${moedas(e.valor)}`} que os outros apostaram.` : `Um ímã! Mas só ${nome} apostou.`, mico: `Mico para ${nome}!`, pagou: `Pagou o mico: ganhou ${moedas(e.valor)}.`, fugiu: `Fugiu do mico: perdeu ${moedas(e.valor)}.` })[e.que];

const minha = (e) => conta(e, 'você').replace(/^./, (l) => l.toUpperCase());

// Os micos que já saíram neste aparelho, pelo número: os próximos são outros, mesmo em sala nova.
export const vistos = () => { const l = lembrar('micos.leilao', []); return Array.isArray(l) ? l : []; };
export function lembrarMico(texto) {
  const i = MICOS.indexOf(texto), antes = vistos();
  if (i >= 0 && antes.at(-1) !== i) guardar('micos.leilao', [...antes.filter((x) => x !== i), i].slice(-DESCANSAM));
}

// A maior fortuna já feita nesta TV, por gente de verdade. Fica só no aparelho.
const recorde = () => lembrar('recorde.leilao');
export const espera = () => (recorde() ? `<p class="recorde">Recorde desta TV: ${moedas(recorde().v)}, de ${esc(recorde().nome)}</p>` : '');
export function resultado(no, { fim, jogadores }) {
  const melhor = fim.find(({ j }) => !jogadores[j].robo);
  if (!melhor || melhor.v <= (recorde()?.v ?? 0)) return;
  const r = { v: melhor.v, nome: jogadores[melhor.j].nome };
  guardar('recorde.leilao', r);
  no.insertAdjacentHTML('beforeend', `<p class="obs">Novo recorde desta TV: ${moedas(r.v)}, de ${esc(r.nome)}</p>`);
}

// O que o espião vê.
export const oQueTem = ({ que, valor }) => `<div>${peca(DENTRO[que])}<b>${{ ouro: `Ouro: ${moedas(valor)}`, bomba: 'Bomba: perde metade do que tem', ima: 'Ímã: leva tudo o que os outros apostarem', mico: 'Mico para pagar' }[que]}</b></div><p>Conte a verdade ou engane todo mundo.</p>`;
export function sons(nome, cor) {
  if (nome === 'lance') tocar('carimbo');
  if (nome === 'ouro' || nome === 'ima') { tocar('fogos'); bichoFeliz(cor); }
  if (nome === 'bomba') { tocar('trovao'); bichoTriste(cor); }
  if (nome === 'mico') tocar('tambor');
  if (nome === 'pagou') tocar('palmas');
  if (nome === 'fugiu') tocar('sino');
}

export function tv(no) {
  no.innerHTML = `<div class="bauzao">${peca('bau-fechado', 'fechado')}<div class="abertura">${peca('bau-aberto')}<div class="de-dentro"></div>${peca('bau-aberto', 'frente')}</div></div><section class="pregao"></section>${peca('martelo', 'martelo')}<ul class="licitantes"></ul>`;
  const caixa = no.querySelector('.bauzao'), lista = no.querySelector('.licitantes');
  return {
    atualizar({ g, jogadores }) {
      const aberto = g.passo !== 'lance', nome = g.vencedor >= 0 && g.vencedor !== null ? jogadores[g.vencedor]?.nome : null;
      if (g.efeito?.mico) lembrarMico(g.efeito.mico);
      no.classList.toggle('aberto', aberto);
      pintar(caixa.querySelector('.de-dentro'), aberto ? peca(DENTRO[g.efeito.que]) : '');
      pintar(no.querySelector('.pregao'), g.passo === 'lance'
        ? `<p>Baú ${g.numero} de ${g.total}</p><h2>Quem dá mais?</h2><p>${esc(jogadores[g.espia].nome)} espiou o que tem dentro. Dá para confiar?</p><strong data-ate="${g.ate}"></strong>`
        : nome ? `<p>${esc(nome)} levou por ${moedas(g.lances[g.vencedor])}</p><h2>${esc(conta(g.efeito, nome))}</h2>${g.passo === 'mico' ? `<p class="mico">${esc(g.efeito.mico)}</p><p>Os outros julgam no celular: pagou ou fugiu?</p>` : ''}` : `<p>Ninguém deu lance</p><h2>${g.efeito.que === 'ouro' ? `Tinha ${moedas(g.efeito.valor)} aqui dentro!` : 'Escaparam desta!'}</h2>`);
      if (lista.children.length !== jogadores.length) lista.innerHTML = jogadores.map((p) => `<li><div class="placa">${peca('placa')}<em></em></div>${bicho(p.bicho)}<div class="ficha"><b>${esc(p.nome)}</b><span>${peca('moeda')}<i></i></span></div></li>`).join('');
      jogadores.forEach((p, j) => {
        const li = lista.children[j];
        li.classList.toggle('levou', aberto && j === g.vencedor);
        li.classList.toggle('ergueu', g.passo === 'lance' ? g.deram[j] : g.lances[j] > 0);
        pintar(li.querySelector('em'), g.passo === 'lance' ? (g.deram[j] ? '?' : '') : String(g.lances[j] || ''));
        pintar(li.querySelector('i'), String(g.moedas[j]));
      });
    },
    evento(nome, d, { jogadores }) {
      sons(nome, jogadores[d.j]?.bicho);
    },
  };
}

export function celular(no, { mandar }) {
  no.innerHTML = '<header class="bolsa"></header><section class="espiada"></section><section class="lance"></section>';
  let v = 0, g = null, dono = false, numero = 0;
  const $ = (s) => no.querySelector(s);
  no.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-mais]');
    if (b) { v = Math.max(0, Math.min(g.moedas, v + Number(b.dataset.mais))); vibrar(8); desenhar(); }
    if (ev.target.closest('.dar')) mandar({ tipo: 'lance', v });
  });
  function desenhar(e) {
    const mais = (n, t = `+${n}`) => `<button type="button" data-mais="${n}">${t}</button>`;
    pintar($('.bolsa'), `<span>${peca('saquinho')}<b>${g.moedas}</b></span>${g.passo === 'lance' ? `<b data-ate="${g.ate}"></b>` : ''}`);
    pintar($('.espiada'), g.espia ? `<h2>Só você sabe o que tem no baú</h2>${oQueTem(g.espia)}` : '');
    if (g.passo === 'lance') pintar($('.lance'), g.lance === null ? `<h2>Seu lance secreto</h2><output>${v}</output><div class="teclas">${mais(-5, '−5')}${mais(-1, '−1')}${mais(1)}${mais(5)}</div><button type="button" class="dar">${v ? `Dar ${moedas(v)}` : 'Passar'}</button>` : `<h2>${g.lance ? `Lance de ${moedas(g.lance)} guardado` : 'Você passou'}</h2><p>Espere os outros.</p>`);
    else pintar($('.lance'), g.passo === 'mico' && !dono ? (g.votei === null ? `<h2>Pagou o mico?</h2><p>${esc(g.efeito.mico)}</p><div class="juiz"><button type="button" ${acao({ tipo: 'voto', sim: true })}>Pagou!</button><button type="button" ${acao({ tipo: 'voto', sim: false })}>Fugiu</button></div>` : '<h2>Voto dado</h2>') : dono ? `${peca(DENTRO[g.efeito.que], 'premio')}<h2>${esc(minha(g.efeito))}</h2>${g.efeito.mico ? `<p class="mico">${esc(g.efeito.mico)}</p>` : ''}` : g.efeito.que === 'ima' && g.vencedor !== null && g.lance ? `<h2>O ímã levou o seu lance: ${moedas(g.lance)}</h2>` : '<h2>Olhe a TV!</h2>');
  }
  return {
    atualizar(e) { ({ g } = e); dono = g.vencedor === e.eu; if (g.numero !== numero) { numero = g.numero; v = 0; } v = Math.min(v, g.moedas); desenhar(); },
    evento(nome) { vibrar(nome === 'bomba' ? 400 : [60, 40, 60]); },
  };
}
