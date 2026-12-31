// A distância: quem joga em cada residência ("lar" no código, porque "casa" é a do tabuleiro).
import { miniatura } from './animais.js';
import { abrirJanela, avisar, confirmar, esc, ICONES } from './ui.js';

export const lar = (e, id) => e.lares.find((l) => l.id === id)?.nome ?? '';
const LAPIS = '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19Z"/></svg>';

// O aparelho principal toca no bicho dentro da casa em que a pessoa está.
export function quadroDeLares(e) {
  return `<section class="lares"><h2>Quem está em cada casa?</h2>
    <p class="fraco">${e.jogadores.length ? 'Toque no personagem dentro da casa em que a pessoa está.' : 'Escolha primeiro os personagens.'}</p>
    ${e.lares.map((l) => `<div class="lar"><header><b>${esc(l.nome)}</b><button class="redondo" data-t="nome-do-lar" data-lar="${l.id}" aria-label="Mudar o nome de ${esc(l.nome)}">${LAPIS}</button>
      ${e.lares.length > 2 ? `<button class="redondo" data-a="removerLar" data-lar="${l.id}" aria-label="Tirar ${esc(l.nome)}">${ICONES.tirar}</button>` : ''}</header>
      <div class="moradores">${e.jogadores.map((j) => `<button data-a="mudarDeLar" data-id="${j.id}" data-lar="${l.id}" aria-pressed="${j.lar === l.id}">${miniatura(j.cor)}<small>${esc(j.nome)}</small></button>`).join('')}</div></div>`).join('')}
    <div class="fila">${e.lares.length < 6 ? '<button class="botao vazado" data-a="adicionarLar">Mais uma casa</button>' : ''}<button class="botao vazado" data-t="convidar">Convidar pelo celular</button></div></section>`;
}

export const listaDeLares = (e) => `<ul class="lista-lares">${e.lares.map((l) => {
  const gente = e.jogadores.filter((j) => j.lar === l.id);
  return `<li><b>${esc(l.nome)}</b><span>${gente.map((j) => miniatura(j.cor)).join('') || 'Ninguém ainda'}</span></li>`;
}).join('')}</ul>`;

export const assumir = '<button class="discreto" data-t="assumir-principal">Cuidar da partida neste aparelho</button>';

// Cadastro visto por quem não é o principal, e o começo de cada rodada nos dois.
export function laresDoTabuleiro(e) {
  if (e.fase === 'cadastro') return `<section class="lares"><h2>Partida a distância</h2><p class="fraco">Outro aparelho está preparando a partida.</p>${listaDeLares(e)}${assumir}</section>`;
  return e.souPrincipal ? `<section class="lares"><h2>Rodada ${e.rodada}</h2></section>${quadroDeLares(e)}<button class="botao grande" data-a="abrirCarta">Começar a rodada</button>`
    : `<section class="lares"><h2>Rodada ${e.rodada}</h2><p class="fraco">O aparelho principal está conferindo quem está em cada casa.</p>${listaDeLares(e)}${assumir}</section>`;
}

// No fim da rodada só o principal segue; para os outros, um aviso no lugar do botão.
export const esperaNoTabuleiro = (e) => (e.config.distancia && !e.souPrincipal ? '<p class="fraco">O aparelho principal começa a próxima.</p>' : '');

// Botões desta parte que não são só uma ação do jogo. Devolve se o toque era daqui.
export function tocarNosLares(b, e, conexao, mesa) {
  const fazer = {
    'nome-do-lar'() {
      const id = Number(b.dataset.lar);
      abrirJanela('Nome da casa', `<input id="nome-do-lar" maxlength="18" autocomplete="off" aria-label="Nome da casa" value="${esc(lar(e, id))}"><div class="fila"><button class="botao vazado" data-fechar>Cancelar</button><button class="botao" data-j="ok">Guardar</button></div>`,
        () => conexao.agir('renomearLar', { lar: id, nome: document.getElementById('nome-do-lar').value }));
      document.getElementById('nome-do-lar').select();
    },
    async convidar() {
      const url = `${location.origin}/cartas?mesa=${mesa}`;
      try {
        if (navigator.share) return await navigator.share({ title: 'CARDOSO 9', text: `Venha jogar CARDOSO 9 a distância. O código da sala é ${mesa}.`, url });
        await navigator.clipboard.writeText(url);
        avisar('Convite copiado. Cole na conversa com a outra casa.');
      } catch (erro) { if (erro.name !== 'AbortError') avisar(`Na outra casa, abra Cartas e digite ${mesa}.`); }
    },
    'assumir-principal': () => confirmar('Cuidar da partida aqui?', 'Este aparelho passa a dizer quem está em cada casa e a começar as rodadas.', 'Cuidar aqui', () => conexao.agir('assumirPrincipal')),
  }[b.dataset.t];
  fazer?.();
  return Boolean(fazer);
}
