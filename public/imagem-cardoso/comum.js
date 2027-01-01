// Peças usadas pela TV e pelo celular.
import { ANIMAIS, animal } from '../js/animais.js';
import { FARDADOS } from './tipos.js';
import { esc } from '../traco-secreto/js/comum.js';

export { criarRelogio, esc, guardar, ler, manterAcesa } from '../traco-secreto/js/comum.js';
export const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const CATEGORIAS = {
  P: { nome: 'Pessoa, lugar ou animal', cor: '#f07c1b' }, O: { nome: 'Objeto', cor: '#2176c7' }, A: { nome: 'Ação', cor: '#16885a' },
  D: { nome: 'Difícil', cor: '#1c1418' }, L: { nome: 'Lazer', cor: '#7a3fc4' }, M: { nome: 'Mix', cor: '#c0312b' },
};
export const LETRAS = Object.keys(CATEGORIAS);
export const PERSONAGENS = Object.fromEntries(Object.entries(ANIMAIS).map(([cor, a]) => [cor, a.nome]));
// O cenário da partida vale para a tela inteira: cores (data-tema no CSS), bichos e objetos.
export let tema = 'praca';
export function usarTema(t = 'praca') { tema = t; document.documentElement.dataset.tema = t; }
export const arte = (nome) => new URL(`militar/${nome}.webp`, import.meta.url).href;
export const peca = (cor) => (tema === 'militar' && FARDADOS.includes(cor)
  ? `<g class="corpo"><g class="jeito"><image href="${arte(cor)}" x="-30" y="-65" width="60" height="79" preserveAspectRatio="xMidYMax meet"/><g class="lagrimas"><path d="M-9 -44q-4 6 0 8q4 -2 0 -8zM9 -44q-4 6 0 8q4 -2 0 -8z"/></g></g></g>` : animal(cor));
export const objeto = (nome) => (tema === 'militar' ? `<img class="objeto ${nome}" src="${arte(nome)}" alt="">` : '');
export const elenco = () => Object.entries(PERSONAGENS).filter(([cor]) => tema !== 'militar' || FARDADOS.includes(cor));
export const corDe = (q) => (tema === 'militar' && q.cor === 'marinho' ? '#6d3f9c' : ANIMAIS[q.cor].cor);
export const nomeEquipe = (q) => `Equipe ${PERSONAGENS[q.cor]}`;
export const equipe = (e, id) => e.equipes.find((q) => q.id === id);
export const daVez = (e) => e.equipes[e.vez];
export const pessoa = (e, r) => equipe(e, r.equipe)?.gente.find((g) => g.id === r.id)?.nome ?? '';
export const juntar = (nomes) => (nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}` : nomes[0] ?? '');
// Uma pessoa representa por vez; a equipe dela não é a da vez quando a palavra passou adiante.
export const quem = (e) => pessoa(e, e.reps[0]);
export const daPessoa = (e) => equipe(e, e.reps[0].equipe);
export const SELOS = { comum: '', todos: '<p class="selo todos">Todos podem acertar</p>', escolha: '<p class="selo escolha">Escolha a categoria, e todos podem acertar</p>' };
export const noFim = (e) => e.equipes.filter((q) => q.casa === e.config.casas && (e.tipo !== 'comum' || q === daPessoa(e))).map((q) => `<p class="aviso">${esc(nomeEquipe(q))} ganha se acertar agora!</p>`).join('');
export const casas = (n) => `${n} ${n === 1 ? 'casa' : 'casas'}`;
export const bicho = (cor, humor = '') => `<svg class="bicho ${humor}" viewBox="-30 -66 60 80" aria-hidden="true">${peca(cor)}</svg>`;
export const letra = (l, classe = '') => `<i class="letra ${classe}" style="background:${CATEGORIAS[l].cor}">${l}</i>`;
export const logo = '<span class="logo"><span>Cardoso</span> <span>e Ação</span></span>';
// A carta tem seis linhas; só a sorteada vem escrita. As outras ficam riscadas, para valerem outro dia.
export function carta(e, palavra) {
  const risco = (i) => `<svg class="risco" viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true"><path d="M2 ${10 + (i % 3)}q12 -14 24 0t24 0 24 0 24 0 24 0 ${i % 2 ? '24 0 24 0' : '24 0'}"/></svg>`;
  return `<div class="carta"><ul>${LETRAS.map((l, i) => `<li class="${l === e.letra ? 'vale' : ''}">${letra(l)}${l === e.letra ? `<b>${palavra}</b>` : risco(i)}</li>`).join('')}</ul><small>Carta ${e.numero}</small></div>`;
}

// As medalhas do fim, como no CARDOSO 9. Quem empata divide.
export const medalhas = (e) => (e.medalhas?.length ? `<ul class="medalhas">${e.medalhas.map((m) => `<li><svg viewBox="0 0 40 48" aria-hidden="true"><path d="M8 0h9l5 18-9 4zM32 0h-9l-5 18 9 4z" fill="#b5442a"/><circle cx="20" cy="31" r="15" fill="#ffc928" stroke="#a87407" stroke-width="2.500"/><path d="M20 21l3 6.300 7 .8-5.200 4.700 1.400 6.900L20 36.300l-6.200 3.400 1.400-6.900L10 28.100l7-.8z" fill="#fff6ea"/></svg><div><b>${m.nome}: ${esc(juntar(m.quem))}</b><span>${m.porque}</span></div></li>`).join('')}</ul>` : '');

const regras = (um) => `<ol class="regras"><li>Formem de 2 a 4 equipes, com 2 pessoas ou mais em cada. O bicho da equipe anda no tabuleiro, do Início ao Fim.</li>
  <li>Quem vai representar joga o dado de letras, que diz a categoria, e lê a palavra da carta em segredo.</li>
  <li>Na mímica não vale falar, fazer som nem apontar para coisas da sala. No desenho não vale letra, número nem gesto.</li>
  <li>${um ? 'Decorou a palavra? Deixe o celular à vista e comece.' : 'O relógio corre na TV.'} A equipe fala os palpites em voz alta, à vontade.</li>
  <li>Acertou a tempo: a equipe joga o dado, anda e joga de novo, com outra pessoa.</li>
  <li>Acabou o tempo e ninguém acertou? Uma pessoa da outra equipe representa a mesma palavra. Se todas as equipes tentarem sem acerto, ninguém anda, e a vez passa.</li>
  <li><b>Casa comum</b>: só a equipe de quem representa dá palpites.</li>
  <li><b>Todos podem acertar</b> (casa vermelha, Início e Fim): todas as equipes dão palpites. A primeira que acertar anda e fica com a vez.</li>
  <li><b>Escolha</b> (casa amarela): a equipe da vez escolhe a categoria, e todas podem acertar.</li>
  <li>Para ganhar, chegue ao Fim e acerte mais uma palavra lá, antes das outras equipes. Não precisa tirar o número exato.</li></ol>`;
export const comoJogar = (um) => `${regras(um)}<p class="fraco">${esc('A casa combina antes o quanto a resposta precisa ser exata.')}</p>`;
