// Lance secreto em baú fechado. Uma pessoa por rodada espia, e pode blefar.
import { ordenar } from './ordenar.js';

const INICIO = 20, RENDA = 2, LANCE = 40, ABRE = 7, MICO = 60, PAGOU = 4, FUGIU = 6;
const BAUS = [['ouro', 8], ['ouro', 12], ['ouro', 15], ['ouro', 20], ['mico'], ['mico'], ['bomba'], ['ima', 3]];
const MICOS = ['Imite um galo cantando de manhã.', 'Dance sem música por 10 segundos.', 'Fale como locutor de rodeio até o próximo baú.', 'Cante o refrão de uma música com a boca fechada.', 'Imite alguém da família até adivinharem quem é.', 'Conte uma piada. Se ninguém rir, conte outra.',
  'Ande pela sala como um pinguim.', 'Elogie cada pessoa da sala, uma por uma.', 'Faça a sua melhor cara de susto e segure por 10 segundos.', 'Diga três vezes, bem rápido: o rato roeu a roupa do rei de Roma.', 'Imite um cachorro pedindo comida.', 'Narre o que a pessoa ao seu lado está fazendo, como em jogo de futebol.',
  'Ande de costas até a porta e volte.', 'Fale sem fechar a boca até o próximo baú.', 'Invente uma dança e dê um nome a ela.', 'Faça voz de bebê até o próximo baú.', 'Imite uma galinha botando ovo.', 'Venda o objeto mais próximo de você como se fosse uma joia.',
  'Fique num pé só por 20 segundos.', 'Dê a previsão do tempo como repórter de televisão, debaixo de um temporal.', 'Imite um som da cozinha até alguém adivinhar.', 'Diga o nome de todos da sala de trás para a frente.', 'Desfile como modelo e faça uma pose no final.', 'Ria sem parar por 10 segundos, bem sério depois.'];

function abrirLance(g, ctx) {
  g.numero += 1;
  Object.assign(g, { passo: 'lance', ate: ctx.t + LANCE, lances: Array(ctx.n).fill(null), quando: Array(ctx.n).fill(0), espia: g.ordem[(g.numero - 1) % ctx.n], vencedor: null, efeito: null, votos: {} });
  if (g.numero > 1) g.moedas = g.moedas.map((m) => m + RENDA);
}
function abrirBau(g, ctx) {
  const maior = Math.max(...g.lances.map((l) => l ?? 0)), [que, valor] = g.baus[g.numero - 1];
  Object.assign(g, { passo: 'abre', ate: ctx.t + ABRE });
  if (maior <= 0) { g.efeito = { que, valor }; ctx.avisar('ninguem'); return; }
  const j = g.lances.map((l, k) => k).filter((k) => g.lances[k] === maior).sort((a, b) => g.quando[a] - g.quando[b])[0]; // empate: quem deu antes
  g.vencedor = j;
  g.moedas[j] -= maior;
  g.efeito = { que, valor };
  if (que === 'ouro') g.moedas[j] += valor;
  if (que === 'bomba') { g.efeito.valor = Math.ceil(g.moedas[j] / 2); g.moedas[j] -= g.efeito.valor; }
  if (que === 'ima') g.moedas.forEach((m, k) => { if (k !== j) { const x = Math.min(valor, m); g.moedas[k] -= x; g.moedas[j] += x; } });
  if (que === 'mico') g.efeito.mico = g.micos.pop();
  ctx.avisar(que, { j });
  ctx.avisarUm(j, que);
}
function seguir(g, ctx) {
  if (g.numero < g.baus.length) return abrirLance(g, ctx);
  ctx.acabar(ordenar(g.moedas, (v) => `${v} ${v === 1 ? 'moeda' : 'moedas'}`));
}

export default {
  ritmo: [3, 9],
  iniciar(ctx) {
    const g = { baus: ctx.baralhar(BAUS), micos: ctx.baralhar(MICOS), ordem: ctx.baralhar(ctx.jogadores.map((_, j) => j)), numero: 0, moedas: Array(ctx.n).fill(INICIO) };
    abrirLance(g, ctx);
    return g;
  },
  passar(g, dt, ctx) {
    if (g.passo === 'lance' && (ctx.t >= g.ate || !g.lances.includes(null))) return abrirBau(g, ctx);
    if (ctx.t < g.ate) return;
    if (g.passo === 'abre' && g.efeito.mico) { g.passo = 'mico'; g.ate = ctx.t + MICO; return; }
    if (g.passo === 'mico') return this.decidir(g, ctx);
    if (g.passo !== 'lance') seguir(g, ctx);
  },
  decidir(g, ctx) {
    const votos = Object.values(g.votos), pagou = votos.filter(Boolean).length * 2 >= votos.length;
    g.moedas[g.vencedor] = pagou ? g.moedas[g.vencedor] + PAGOU : Math.max(0, g.moedas[g.vencedor] - FUGIU);
    g.efeito = { que: pagou ? 'pagou' : 'fugiu', valor: pagou ? PAGOU : FUGIU };
    Object.assign(g, { passo: 'depois', ate: ctx.t + 4 });
    ctx.avisar(pagou ? 'pagou' : 'fugiu');
  },
  agir(g, j, a, ctx) {
    if (a.tipo === 'lance' && g.passo === 'lance' && g.lances[j] === null) {
      if (!Number.isInteger(a.v) || a.v < 0 || a.v > g.moedas[j]) return 'Você não tem tantas moedas.';
      g.lances[j] = a.v; g.quando[j] = ctx.t;
      ctx.avisar('lance', { j });
    } else if (a.tipo === 'voto' && g.passo === 'mico' && j !== g.vencedor) {
      g.votos[j] = a.sim === true;
      if (Object.keys(g.votos).length >= ctx.n - 1) this.decidir(g, ctx);
    }
  },
  robo(g, j, ctx) {
    if (g.passo === 'mico' && j !== g.vencedor && g.votos[j] === undefined) return { tipo: 'voto', sim: ctx.sorteio() < 0.85 };
    if (g.passo !== 'lance' || g.lances[j] !== null) return;
    const [que] = g.baus[g.numero - 1], sabe = g.espia === j;
    const teto = sabe ? (que === 'ouro' ? 0.7 : que === 'ima' ? 0.4 : 0) : 0.4;
    return { tipo: 'lance', v: Math.floor(g.moedas[j] * teto * ctx.sorteio()) };
  },
  // Enquanto os lances estão abertos, ninguém sabe o valor deles; o que há no baú vai só para quem espiou.
  publico: (g) => ({ numero: g.numero, total: g.baus.length, passo: g.passo, ate: g.ate, espia: g.espia, moedas: g.moedas, deram: g.lances.map((l) => l !== null), ...(g.passo !== 'lance' && { lances: g.lances, vencedor: g.vencedor, efeito: g.efeito }) }),
  privado: (g, j) => ({ numero: g.numero, passo: g.passo, ate: g.ate, moedas: g.moedas[j], lance: g.lances[j], espia: g.espia === j && g.passo === 'lance' ? { que: g.baus[g.numero - 1][0], valor: g.baus[g.numero - 1][1] } : null, quemEspia: g.espia,
    ...(g.passo !== 'lance' && { vencedor: g.vencedor, efeito: g.efeito, votei: g.votos[j] ?? null }) }),
};
