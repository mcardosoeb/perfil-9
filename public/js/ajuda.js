import { abrirJanela, ESPECIAIS } from './ui.js';

const NOVIDADES = [
  ['1.1.0', 'O jogo agora se chama CARDOSO 9 e ganhou visual novo. Novos: relógio do palpite, categorias Pessoa, Lugar, Coisa, Ano e Digital, animais em miniatura no lugar dos peões, cenário de floresta, placar de vitórias, letra maior no celular, vibração e aviso de partida em andamento.'],
  ['1.0.0', 'Primeira versão: tabuleiro e cartas em aparelhos diferentes, 75 cartas, faróis, casas especiais e três tamanhos de estrada.'],
];
export const novidades = () => abrirJanela('Novidades', NOVIDADES.map(([v, t]) => `<h3>Versão ${v}</h3><p>${t}</p>`).join(''));

export const comoJogar = () => abrirJanela('Como jogar', `
  <ol class="regras">
    <li>Abra <b>Tabuleiro</b> no tablet e <b>Cartas</b> no celular. Leia o QR code ou digite o código da mesa.</li>
    <li>Cadastre de 2 a 8 jogadores e comece. A cada rodada, um deles é o leitor e fica com o celular, sem mostrar a ninguém.</li>
    <li>Quem está na vez toca num número de 1 a 12 no tabuleiro. O leitor lê a pista em voz alta e o jogador dá um palpite.</li>
    <li>O leitor marca <b>Acertou</b> ou <b>Errou</b>. Se errou, a vez passa ao próximo.</li>
    <li>Quem acerta com 1 pista aberta anda 12 casas. Cada pista a mais vale uma casa a menos para ele e uma a mais para o leitor.</li>
    <li>Cada jogador tem 2 <b>lanternas</b>. Uma lanterna abre mais uma pista na mesma vez, antes do palpite.</li>
    <li>Depois da pista 12, todos têm uma última chance. Se ninguém acertar, o leitor anda 6 casas.</li>
    <li>Ganha quem chegar primeiro ao fim da trilha.</li>
    <li>Com o relógio ligado, ele avisa quando o tempo do palpite acaba. Quem decide continua sendo o leitor.</li>
  </ol>
  <h3>Casas especiais</h3>
  <ul class="regras">${Object.values(ESPECIAIS).map((e) => `<li><b>${e.nome}:</b> ${e.regra}.</li>`).join('')}</ul>`);
