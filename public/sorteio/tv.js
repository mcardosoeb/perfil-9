// Tela da TV: só mostra, e o celular comanda. O menu existe para ninguém ficar preso nela.
import { criarSom } from '../traco-secreto/js/som.js';
import { criarBalde } from './balde.js';
import { acabou, esc, manterAcesa, noBalde, nomeDe } from './comum.js';

export const SONS = ['amassa', 'sineta', 'palmas', '../../sons/fogos'];
const VER_O_ULTIMO = 7000; // o último nome fica na tela antes da lista inteira
const CABEM = 9; // linhas da lista ao lado

export function abrirTv(raiz, ligar, { controlar, trocarSala, sair }) {
  raiz.innerHTML = '<div class="tv"></div>';
  const tv = raiz.firstChild, som = criarSom(true, SONS);
  const balde = criarBalde(tv, { som, aoAbrir: paineis }), palco = tv.firstChild;
  palco.insertAdjacentHTML('beforeend', `<section class="esquerda"></section><section class="direita"></section><section class="final" hidden></section>
    <p class="caiu" hidden>Sem internet. Tentando de novo.</p><p class="sem-som" hidden>Para ligar o som, aperte OK no controle</p>
    <button class="abre-menu" aria-label="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
    <section class="menu" role="dialog" aria-label="Menu" hidden></section>`);
  const $ = (s) => palco.querySelector(s);
  const esquerda = $('.esquerda'), direita = $('.direita'), final = $('.final'), menu = $('.menu'), abreMenu = $('.abre-menu'), semSom = $('.sem-som');
  let e = null, esperaFinal = null, sumirMouse = null;
  const trocar = (el, html) => { if (el.antes !== html) { el.antes = html; el.innerHTML = html; } };

  // Nome comprido encolhe para caber na linha.
  function caber(el, menor = 0) {
    for (const s of el.querySelectorAll('li span')) {
      s.style.fontSize = '';
      const sobra = s.scrollWidth / s.clientWidth;
      if (sobra > 1) s.style.fontSize = `${Math.max(menor, Math.floor(parseFloat(getComputedStyle(s).fontSize) / sobra) - 1)}px`;
    }
  }
  const convite = (texto) => `<img src="${esc(conexao.qr)}" alt="QR code da sala"><p>${texto}</p><b class="codigo">${esc(e.codigo)}</b>`;
  // Chamado com o papel já aberto: antes disso, o nome não pode aparecer na lista.
  function paineis(estado, agora) {
    e = estado;
    const faltam = noBalde(e).length;
    clearTimeout(esperaFinal);
    if (e.saiu.length) {
      trocar(esquerda, `<div class="faltam"><b>${faltam}</b><p>${faltam === 1 ? 'nome no balde' : 'nomes no balde'}</p></div>`);
      const mostra = e.saiu.slice(-CABEM).reverse();
      trocar(direita, `<h2>Já saíram</h2><ol>${mostra.map((id, i) => `<li><i>${e.saiu.length - i}</i><span>${esc(nomeDe(e, id))}</span></li>`).join('')}</ol>${e.saiu.length > CABEM ? `<p>e mais ${e.saiu.length - CABEM}</p>` : ''}`);
      caber(direita, 22);
    } else {
      trocar(esquerda, `<div class="ligar">${convite(e.conectados.celular ? 'Para outro celular ajudar, aponte a câmera' : 'Aponte a câmera do celular')}</div>`);
      trocar(direita, e.nomes.length ? `<div class="faltam"><b>${faltam}</b><p>${faltam === 1 ? 'nome no balde' : 'nomes no balde'}</p></div>` : '<p class="dica">Ponha os nomes no balde pelo celular</p>');
    }
    if (!acabou(e)) final.hidden = true;
    else if (agora) esperaFinal = setTimeout(mostrarFinal, VER_O_ULTIMO);
    else mostrarFinal();
  }
  function mostrarFinal() {
    // A letra encolhe até a lista inteira caber: são até 120 nomes de 40 letras.
    const n = e.saiu.length, colunas = n <= 8 ? 1 : n <= 20 ? 2 : n <= 48 ? 3 : n <= 80 ? 4 : 5, linhas = Math.ceil(n / colunas);
    const letra = Math.floor(Math.min(84, 750 / linhas / 1.25));
    final.innerHTML = `<h1>Todos os nomes saíram</h1><ol style="font-size:${letra}px;grid-template-rows:repeat(${linhas},auto);grid-template-columns:repeat(${colunas},${colunas === 1 ? 'auto' : 'minmax(0,1fr)'})">${e.saiu.map((id, i) => `<li><i>${i + 1}</i><span>${esc(nomeDe(e, id))}</span></li>`).join('')}</ol>`;
    final.hidden = false;
    caber(final);
  }

  // ---- som e menu
  const conferirSom = () => { semSom.hidden = !som.mudo; };
  async function tocarNaTela() { manterAcesa(); await som.destravar(); conferirSom(); }
  som.destravar();
  const avisarSom = setTimeout(conferirSom, 1200);
  function abrirMenu() {
    if (!e) return;
    menu.innerHTML = `<div class="opcoes-tv"><h1>Menu</h1><button data-m="continuar">Voltar ao sorteio</button><button data-m="controlar">Usar este aparelho como controle</button><button data-m="trocarSala">Trocar de sala</button><button data-m="sair">Ver todos os jogos</button></div>
      <div class="ligar">${convite('Para ligar outro celular, aponte a câmera')}</div>`;
    menu.hidden = false;
    menu.querySelector('button').focus();
  }
  function fecharMenu() { menu.hidden = true; abreMenu.blur(); }
  abreMenu.addEventListener('click', abrirMenu);
  menu.addEventListener('click', (ev) => { ({ continuar: fecharMenu, controlar, trocarSala, sair })[ev.target.closest('button')?.dataset.m]?.(); });
  function teclas(ev) {
    if (menu.hidden) {
      if (ev.key === 'Enter' && !som.mudo && document.activeElement !== abreMenu) { ev.preventDefault(); abrirMenu(); }
      tocarNaTela();
      return;
    }
    if (ev.key === 'Escape') fecharMenu();
    const passo = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[ev.key];
    if (!passo) return;
    ev.preventDefault();
    const botoes = [...menu.querySelectorAll('button')];
    botoes[(botoes.indexOf(document.activeElement) + passo + botoes.length) % botoes.length].focus();
  }
  addEventListener('keydown', teclas);
  tv.addEventListener('pointerdown', tocarNaTela);
  tv.addEventListener('pointermove', () => {
    tv.classList.add('com-mouse');
    clearTimeout(sumirMouse);
    sumirMouse = setTimeout(() => tv.classList.remove('com-mouse'), 3000);
  });

  const conexao = ligar({
    aoMudar(novo) { final.hidden ||= !acabou(novo); clearTimeout(esperaFinal); balde.mostrar(novo); },
    aoCair(v) { $('.caiu').hidden = !v; },
  });
  return () => {
    clearTimeout(esperaFinal);
    clearTimeout(avisarSom);
    clearTimeout(sumirMouse);
    removeEventListener('keydown', teclas);
    balde.fechar();
    som.fechar();
    conexao.fechar();
  };
}
