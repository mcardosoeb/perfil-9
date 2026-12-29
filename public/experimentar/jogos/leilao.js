import { bichoFeliz, bichoTriste, tocar } from '../js/som.js';
import { acao, bicho, esc, figura, pintar, plural, vibrar } from '../js/util.js';

export const SONS = ['carimbo', 'tambor', 'fogos', 'trovao', 'sino', 'tecla'];
const DENTRO = { ouro: 'money-bag', bomba: 'bomb', ima: 'magnet', mico: 'performing-arts', pagou: 'trophy', fugiu: 'dizzy' };
const moedas = (n) => plural(n, 'moeda', 'moedas');
const bau = `<svg class="bau" viewBox="0 0 320 260" aria-hidden="true"><g class="tampa"><path d="M20 120Q20 20 110 20H210Q300 20 300 120Z" fill="#8a4a1f"/><path d="M20 120Q20 20 110 20H122V120ZM198 20H210Q300 20 300 120H198Z" fill="#a35a28"/><path d="M58 40V120H84V26ZM236 26V120H262V40Z" fill="#e2b23c"/><path d="M14 108H306V128H14Z" fill="#e2b23c"/></g><path d="M20 128H300V236Q300 248 288 248H32Q20 248 20 236Z" fill="#7a3f19"/><path d="M20 160H300V166H20ZM20 202H300V208H20Z" fill="#5f2f10"/><path d="M58 128H84V248H58ZM236 128H262V248H236Z" fill="#e2b23c"/><g class="fecho"><rect x="132" y="112" width="56" height="66" rx="8" fill="#f1cf6a"/><circle cx="160" cy="138" r="9" fill="#5b1a45"/><path d="M156 142H164L167 162H153Z" fill="#5b1a45"/></g></svg>`;
const conta = (e, nome) => ({ ouro: `${nome} abriu e achou ${moedas(e.valor)}!`, bomba: `Bomba! ${nome} perdeu ${moedas(e.valor)}.`, ima: `Um ímã! ${nome} puxou moedas de todo mundo.`, mico: `Mico para ${nome}!`, pagou: `Pagou o mico: ganhou ${moedas(e.valor)}.`, fugiu: `Fugiu do mico: perdeu ${moedas(e.valor)}.` })[e.que];

const minha = (e) => conta(e, 'você').replace(/^./, (l) => l.toUpperCase());

export function tv(no) {
  no.innerHTML = `<div class="cortina"></div><div class="palanque"><div class="bauzao">${bau}<div class="de-dentro"></div></div></div><section class="pregao"></section><ul class="licitantes"></ul>`;
  const caixa = no.querySelector('.bauzao');
  return {
    atualizar({ g, jogadores }) {
      const aberto = g.passo !== 'lance', nome = g.vencedor >= 0 && g.vencedor !== null ? jogadores[g.vencedor]?.nome : null;
      caixa.classList.toggle('aberto', aberto);
      pintar(caixa.querySelector('.de-dentro'), aberto ? figura(DENTRO[g.efeito.que]) : '');
      pintar(no.querySelector('.pregao'), g.passo === 'lance'
        ? `<p>Baú ${g.numero} de ${g.total}</p><h2>Quem dá mais?</h2><p>${esc(jogadores[g.espia].nome)} espiou o que tem dentro. Dá para confiar?</p><strong data-ate="${g.ate}"></strong>`
        : nome ? `<p>${esc(nome)} levou por ${moedas(g.lances[g.vencedor])}</p><h2>${esc(conta(g.efeito, nome))}</h2>${g.passo === 'mico' ? `<p class="mico">${esc(g.efeito.mico)}</p><p>Os outros julgam no celular: pagou ou fugiu?</p>` : ''}` : `<p>Ninguém deu lance</p><h2>${g.efeito.que === 'ouro' ? `Tinha ${moedas(g.efeito.valor)} aqui dentro!` : 'Escaparam desta!'}</h2>`);
      pintar(no.querySelector('.licitantes'), jogadores.map((p, j) => `<li class="${j === g.vencedor ? 'levou' : ''}"><div class="placa ${g.passo === 'lance' ? (g.deram[j] ? 'virada' : 'sem') : ''}">${g.passo === 'lance' ? (g.deram[j] ? 'Lance dado' : '…') : g.lances[j] ? g.lances[j] : 'Passou'}</div>${bicho(p.bicho)}<b>${esc(p.nome)}</b><span>${figura('coin')}${g.moedas[j]}</span></li>`).join(''));
    },
    evento(nome, d, { jogadores }) {
      if (nome === 'lance') tocar('carimbo');
      const cor = jogadores[d.j]?.bicho;
      if (nome === 'ouro' || nome === 'ima') { tocar('fogos'); bichoFeliz(cor); }
      if (nome === 'bomba') { tocar('trovao'); bichoTriste(cor); }
      if (nome === 'mico') tocar('tambor');
      if (nome === 'pagou') tocar('palmas');
      if (nome === 'fugiu') tocar('sino');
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
    pintar($('.bolsa'), `<span>${figura('coin')}<b>${g.moedas}</b></span>${g.passo === 'lance' ? `<b data-ate="${g.ate}"></b>` : ''}`);
    pintar($('.espiada'), g.espia ? `<h2>Só você sabe o que tem no baú</h2><div>${figura(DENTRO[g.espia.que])}<b>${{ ouro: `Ouro: ${moedas(g.espia.valor)}`, bomba: 'Bomba: perde metade do que tem', ima: `Ímã: puxa até ${g.espia.valor} de cada um`, mico: 'Mico para pagar' }[g.espia.que]}</b></div><p>Conte a verdade ou engane todo mundo.</p>` : '');
    if (g.passo === 'lance') pintar($('.lance'), g.lance === null ? `<h2>Seu lance secreto</h2><output>${v}</output><div class="teclas">${mais(-5, '−5')}${mais(-1, '−1')}${mais(1)}${mais(5)}</div><button type="button" class="dar">${v ? `Dar ${moedas(v)}` : 'Passar'}</button>` : `<h2>${g.lance ? `Lance de ${moedas(g.lance)} guardado` : 'Você passou'}</h2><p>Espere os outros.</p>`);
    else pintar($('.lance'), g.passo === 'mico' && !dono ? (g.votei === null ? `<h2>Pagou o mico?</h2><p>${esc(g.efeito.mico)}</p><div class="juiz"><button type="button" ${acao({ tipo: 'voto', sim: true })}>Pagou!</button><button type="button" ${acao({ tipo: 'voto', sim: false })}>Fugiu</button></div>` : '<h2>Voto dado</h2>') : dono ? `<h2>${esc(minha(g.efeito))}</h2>${g.efeito.mico ? `<p class="mico">${esc(g.efeito.mico)}</p>` : ''}` : '<h2>Olhe a TV!</h2>');
  }
  return {
    atualizar(e) { ({ g } = e); dono = g.vencedor === e.eu; if (g.numero !== numero) { numero = g.numero; v = 0; } v = Math.min(v, g.moedas); desenhar(); },
    evento(nome) { vibrar(nome === 'bomba' ? 400 : [60, 40, 60]); },
  };
}
