import { bichoFeliz, bichoTriste, tocar } from '../js/som.js';
import { acao, bicho, esc, figura, pintar, vibrar } from '../js/util.js';
import { INGREDIENTES, PRATOS } from './cozinha-dados.js';

export const SONS = ['cesto', 'papel', 'sineta', 'tempo', 'sino'];
const ingredientes = (p) => PRATOS[p.prato][2].map((i) => `<li class="${p.faltam.includes(i) ? '' : 'veio'}">${figura(i)}<span>${INGREDIENTES[i]}</span></li>`).join('');

export function tv(no) {
  no.innerHTML = `<div class="parede"></div><div class="trilho"></div><ul class="comandas"></ul><div class="balcao"><div class="relogio" ></div><p class="feitos"></p><p class="fala"></p></div>`;
  const comandas = no.querySelector('.comandas'), fala = no.querySelector('.fala');
  let apaga = 0;
  const dizer = (t) => { fala.textContent = t; clearTimeout(apaga); apaga = setTimeout(() => { fala.textContent = ''; }, 2600); };
  return {
    atualizar({ g, jogadores }) {
      if (comandas.children.length !== jogadores.length) { comandas.innerHTML = jogadores.map(() => '<li></li>').join(''); comandas.dataset.n = jogadores.length; }
      g.pedidos.forEach((p, j) => {
        const quem = `<div class="dono">${bicho(jogadores[j].bicho)}<b>${esc(jogadores[j].nome)}</b></div>`, li = comandas.children[j];
        li.className = p ? 'cheia' : 'vazia';
        if (!p) { pintar(li, quem); return; }
        const id = `${p.prato}-${p.total}`;
        if (li.dataset.pedido !== id || !li.querySelector('.papel-pedido')) { li.dataset.pedido = id; pintar(li, `<div class="papel-pedido">${figura(PRATOS[p.prato][1], 'prato')}<h2>${PRATOS[p.prato][0]}</h2><ul></ul><div class="barra"><i data-total="${p.total}"></i></div></div>${quem}`); }
        li.querySelector('.barra i').dataset.ate = p.ate;
        pintar(li.querySelector('.papel-pedido ul'), ingredientes(p));
      });
      pintar(no.querySelector('.relogio'), `<span data-ate="${g.ate}" data-minutos></span>`);
      pintar(no.querySelector('.feitos'), `<b>${g.entregas}</b> ${g.entregas === 1 ? 'prato entregue' : 'pratos entregues'}`);
    },
    evento(nome, d, { jogadores }) {
      if (nome === 'mandou') { tocar('cesto', { volume: 0.7 }); comandas.children[d.para]?.animate?.([{ transform: 'translateY(0)' }, { transform: 'translateY(14px)' }, { transform: 'translateY(0)' }], 220); }
      if (nome === 'entregou') { tocar('sineta'); dizer(`${PRATOS[d.prato][0]} no capricho!`); }
      if (nome === 'errado') { tocar('papel', { volume: 0.7 }); dizer(`Ninguém pediu ${INGREDIENTES[d.i].toLowerCase()}, ${jogadores[d.j].nome}!`); }
      if (nome === 'perdeu') { bichoTriste(jogadores[d.j].bicho); dizer(`O cliente de ${jogadores[d.j].nome} foi embora.`); }
      if (nome === 'troca') { tocar('sino'); dizer('Trocaram as despensas! Olhe o seu celular.'); }
    },
  };
}

export function celular(no, { mandar }) {
  no.innerHTML = '<section class="meu"></section><section class="despensa"><h2>Sua despensa</h2><div class="itens"></div></section>';
  no.querySelector('.itens').addEventListener('click', (ev) => { if (ev.target.closest('button')) vibrar(15); });
  return {
    atualizar({ g }) {
      const p = g.pedido;
      pintar(no.querySelector('.meu'), p ? `<h2>${PRATOS[p.prato][0]}</h2><p>Grite o que falta:</p><ul>${ingredientes(p)}</ul><div class="barra"><i data-ate="${p.ate}" data-total="${p.total}"></i></div>` : '<h2>Chegando pedido…</h2><p>Enquanto isso, escute quem está gritando.</p>');
      pintar(no.querySelector('.itens'), g.mao.map((i) => `<button type="button" ${acao({ tipo: 'mandar', i })}>${figura(i)}<span>${INGREDIENTES[i]}</span></button>`).join(''));
    },
    evento(nome) {
      if (nome === 'entregou') vibrar([40, 40, 40]);
      if (nome === 'errado' || nome === 'perdeu') { vibrar(200); no.animate?.([{ transform: 'translateX(0)' }, { transform: 'translateX(-12px)' }, { transform: 'translateX(12px)' }, { transform: 'translateX(0)' }], 260); }
      if (nome === 'troca') vibrar([80, 60, 80]);
    },
  };
}
