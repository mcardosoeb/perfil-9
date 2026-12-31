// Lance secreto em baú fechado. Uma pessoa por rodada espia, e pode blefar.
import { ordenar } from './ordenar.js';

const INICIO = 20, RENDA = 2, LANCE = 40, ABRE = 7, MICO = 60, PAGOU = 4, FUGIU = 6;
const BAUS = [['ouro', 8], ['ouro', 12], ['ouro', 15], ['ouro', 20], ['mico'], ['mico'], ['mico'], ['mico'], ['bomba'], ['ima']];
// Só mico de verdade: curto, para fazer na sala. Mico novo entra no fim, porque os aparelhos guardam o número dos que já saíram.
export const MICOS = [
  'Imite um galo cantando de manhã, com os braços batendo.', 'Dance sem música por 15 segundos, sem parar de olhar para alguém.', 'Fale como locutor de rodeio até o próximo baú.', 'Cante o refrão de uma música com a boca fechada até adivinharem.',
  'Imite alguém da família até adivinharem quem é.', 'Conte uma piada. Se ninguém rir, conte outra.', 'Ande pela sala como um pinguim com pressa.', 'Imite um cachorro pedindo comida, de joelhos no chão.',
  'Narre o que a pessoa ao seu lado está fazendo, como jogo de futebol.', 'Fale sem fechar a boca até o próximo baú.', 'Invente uma dança, dê um nome a ela e ensine a sala.', 'Faça voz de bebê até o próximo baú.',
  'Imite uma galinha botando ovo e mostre o ovo com orgulho.', 'Venda a sua meia ou o seu chinelo como se fosse uma joia.', 'Dê a previsão do tempo no meio de um temporal, com vento e tudo.', 'Desfile como modelo e faça três poses no final.',
  'Ria alto por 10 segundos e depois fique bem sério.', 'Declare o seu amor para a geladeira.', 'Peça uma almofada em casamento, de joelhos.', 'Chore como em novela porque acabou o pão.',
  'Imite um macaco que achou uma banana.', 'Cante Parabéns a Você como cantor de ópera.', 'Cante Atirei o Pau no Gato em ritmo de sertanejo sofrido.', 'Faça um discurso de vitória por ter escovado os dentes.',
  'Dance como se o chão estivesse pelando.', 'Lute em câmera lenta contra um inimigo invisível, e perca.', 'Imite um pato bravo atravessando a sala.', 'Faça a dança da chuva até alguém dizer que choveu.',
  'Fale só cantando até o próximo baú.', 'Fale fino como um ratinho até o próximo baú.', 'Fale como robô com a bateria acabando até o próximo baú.', 'Comece toda frase com "Meu patrão" até o próximo baú.',
  'Faça uma careta e fique com ela até três pessoas rirem.', 'Imite um sapo pulando de um lado ao outro da sala.', 'Finja que é uma estátua que está com muita coceira.', 'Imite a sua própria risada, três vezes mais alta.',
  'Dance valsa com uma cadeira ou uma almofada.', 'Seja um vendedor de pamonha passando na rua, com alto-falante.', 'Imite um bebê provando limão pela primeira vez.', 'Peça desculpas ao chão por pisar nele todo dia.',
  'Faça propaganda do seu próprio sovaco, como desodorante de televisão.', 'Imite um gato que viu um pepino.', 'Ande como se fosse um caranguejo até a porta e volte.', 'Mostre como você dança quando ninguém está vendo.',
  'Finja que ganhou na loteria e que o bilhete voou.', 'Dê uma bronca em um objeto da sala, como mãe brava.', 'Imite uma lagartixa andando na parede.', 'Faça um rap de quatro frases sobre o que comeu hoje.',
  'Rebole escrevendo o seu nome no ar.', 'Imite uma moto que não quer pegar, até ela pegar.', 'Seja um garçom que tropeça com a bandeja cheia.', 'Uive para a lua como lobo resfriado.',
  'Fale com sotaque de outro país até o próximo baú.', 'Imite um peru que descobriu que é Natal.', 'Dê uma aula de ginástica bem animada por 20 segundos.', 'Finja que um mosquito entrou na sua orelha.',
  'Faça um comercial de papel higiênico, com muita emoção.', 'Imite um elefante espirrando.', 'Cumprimente cada pessoa da sala como se fosse o rei.', 'Imite uma vaca que perdeu o bezerro, com muito drama.',
];

// Mico que saiu fica fora das próximas partidas: voltam os que saíram há mais tempo, e a ordem é sempre sorteada.
export const DESCANSAM = 45;
function sortearMicos(ctx) {
  const vistos = ctx.vistos ?? [];
  return ctx.baralhar(MICOS.map((_, i) => i)).sort((a, b) => vistos.lastIndexOf(b) - vistos.lastIndexOf(a)); // sai o do fim
}
function tirarMico(g, ctx) {
  const i = g.micos.pop();
  ctx.vistos?.push(i);
  if (ctx.vistos?.length > DESCANSAM) ctx.vistos.splice(0, ctx.vistos.length - DESCANSAM);
  return MICOS[i];
}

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
  // O ímã leva o que os outros apostaram: quem perdeu o leilão também fica sem o seu lance.
  if (que === 'ima') {
    g.efeito.valor = 0;
    g.lances.forEach((l, k) => { if (k !== j && l) { g.moedas[k] -= l; g.moedas[j] += l; g.efeito.valor += l; } });
  }
  if (que === 'mico') g.efeito.mico = tirarMico(g, ctx);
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
    const g = { baus: ctx.baralhar(BAUS), micos: sortearMicos(ctx), ordem: ctx.baralhar(ctx.jogadores.map((_, j) => j)), numero: 0, moedas: Array(ctx.n).fill(INICIO) };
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
