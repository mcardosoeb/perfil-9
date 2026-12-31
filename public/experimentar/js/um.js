// Jogos de TV jogados com um celular só, que passa de mão em mão: a partida roda aqui, com as mesmas regras do servidor.
import { relogios } from './rede.js';
import { bichoFeliz, carregar, tocar } from './som.js';
import { bicho, esc } from './util.js';

const ORDEM = ['amarelo', 'laranja', 'azul', 'branco', 'turquesa', 'cinza', 'marinho', 'vermelho', 'roxo', 'verde'];
export const bichoDe = (i) => ORDEM[i % ORDEM.length];
export const pessoas = (nomes) => nomes.map((nome, i) => ({ nome, bicho: bichoDe(i), robo: false, ligado: true }));

let hora = () => 0, ligados = false;
export function criarPartida(regras, jogadores, { duracao, vistos = [], aoEvento = () => {}, aoAcabar, sorteio = Math.random }) {
  let t = 0;
  const ctx = {
    n: jogadores.length, jogadores, duracao, sorteio, vistos,
    get t() { return t; },
    um: (l) => l[Math.floor(sorteio() * l.length)],
    entre: (a, b) => a + sorteio() * (b - a),
    baralhar: (lista) => { const l = [...lista]; for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(sorteio() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; } return l; },
    avisar: (nome, d = {}) => aoEvento(nome, d, false),
    avisarUm: (j, nome, d = {}) => aoEvento(nome, d, true),
    acabar: (placar) => aoAcabar(placar),
  };
  const g = regras.iniciar(ctx);
  return {
    g,
    publico: () => ({ jogadores, g: regras.publico(g, ctx) }),
    privado: (j) => ({ jogadores, eu: j, g: regras.privado(g, j, ctx) }),
    agir: (j, acao) => regras.agir(g, j, acao, ctx),
    passar(dt) { t += dt; regras.passar(g, dt, ctx); },
    // Etapa que aqui se encerra com um botão, e não pelo relógio.
    encerrarEtapa() { t = Math.max(t, g.ate); regras.passar(g, 0, ctx); },
    // Relógio de verdade; para sozinho enquanto a tela está apagada ou em outro aplicativo.
    correr(aoPassar) {
      hora = () => t;
      if (!ligados) { ligados = true; relogios(() => hora()); }
      let antes = performance.now(), parado = false;
      const ritmo = setInterval(() => {
        const agora = performance.now(), dt = Math.min(0.3, (agora - antes) / 1000);
        antes = agora;
        if (document.hidden || parado) return;
        this.passar(dt);
        if (!parado) aoPassar();
      }, 100);
      return () => { parado = true; clearInterval(ritmo); };
    },
  };
}

export const passePara = ({ nome, bicho: cor }, texto, botao) => `<div class="passe">${bicho(cor)}<p>Passe o celular para</p><h1>${esc(nome)}</h1><p>${texto}</p><button type="button" class="grande segue">${botao}</button></div>`;

export const lista = (jogadores, linhas) => `<ol class="placar">${linhas.map(({ j, valor }) => `<li>${bicho(jogadores[j].bicho)}<b>${esc(jogadores[j].nome)}</b><span>${esc(valor)}</span></li>`).join('')}</ol>`;

export function fim(no, jogadores, linhas, { obs = '', denovo, sair }) {
  const [primeiro, segundo] = linhas, empate = segundo && segundo.v === primeiro.v, { nome, bicho: cor } = jogadores[primeiro.j];
  no.className = 'cena fim-um';
  no.innerHTML = `${empate ? '' : bicho(cor, 'campeao')}<h1>${jogadores.length === 1 ? `${esc(primeiro.valor)}!` : empate ? 'Empate!' : `${esc(nome)} venceu!`}</h1>${lista(jogadores, linhas)}${obs && `<p>${obs}</p>`}
    <div class="pilha"><button type="button" class="grande denovo">Jogar de novo</button><button type="button" class="grande claro chega">Mudar os jogadores</button></div>`;
  no.querySelector('.denovo').addEventListener('click', denovo);
  no.querySelector('.chega').addEventListener('click', sair);
  tocar('palmas');
  if (!empate) setTimeout(() => bichoFeliz(cor), 900);
}
export const vozes = (jogadores) => carregar(jogadores.flatMap((p) => [`${p.bicho}-feliz`, `${p.bicho}-triste`]));
