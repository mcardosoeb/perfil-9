// Perguntas sobre o Paraná, Santa Catarina e o Brasil. Quem acerta toma uma cidade vizinha.
import { readFileSync } from 'node:fs';
import { CIDADES } from '../../../public/experimentar/jogos/conquista-mapa.js';
import { ordenar } from '../sala.js';

const PERGUNTAS = 10, RESPONDER = 20, MOSTRAR = 5, TOMAR = 15;
// Uma pergunta por linha: pergunta | certa | errada | errada | errada
export const LISTA = readFileSync(new URL('../../../dados/experimentar/perguntas.txt', import.meta.url), 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l) => {
  const [pergunta, ...opcoes] = l.split('|').map((x) => x.trim());
  return { pergunta, opcoes };
});
const INICIO = { 2: [0, 15], 3: [0, 15, 5], 4: [1, 15, 5, 8], 5: [1, 15, 5, 8, 10], 6: [0, 15, 5, 9, 10, 6] };

function perguntar(g, ctx) {
  const { pergunta, opcoes } = LISTA[g.fila[g.numero]], ordem = ctx.baralhar([0, 1, 2, 3]);
  Object.assign(g, { numero: g.numero + 1, passo: 'pergunta', ate: ctx.t + RESPONDER, pergunta, opcoes: ordem.map((k) => opcoes[k]), certa: ordem.indexOf(0), respostas: Array(ctx.n).fill(null), quando: Array(ctx.n).fill(0), tomam: [], tomadas: [] });
}
const acertou = (g, j) => g.respostas[j] === g.certa;
function alvos(g, j) {
  if (g.passo !== 'tomar' || !g.tomam.includes(j)) return [];
  const minhas = g.donos.map((d, c) => (d === j ? c : -1)).filter((c) => c >= 0);
  const pode = (c) => g.donos[c] !== j && !(g.donos[c] !== null && acertou(g, g.donos[c])) && !g.tomadas.some((x) => x.c === c);
  const perto = [...new Set(minhas.flatMap((c) => CIDADES[c].viz))].filter(pode);
  return perto.length ? perto : CIDADES.map((_, c) => c).filter(pode); // cercado ou sem cidade: vale qualquer uma
}

export default {
  ritmo: [2, 7],
  iniciar(ctx) {
    const g = { donos: Array(CIDADES.length).fill(null), numero: 0, fila: ctx.baralhar(LISTA.map((_, i) => i)).slice(0, PERGUNTAS), acertos: Array(ctx.n).fill(0) };
    ctx.baralhar(INICIO[ctx.n]).forEach((c, j) => { g.donos[c] = j; });
    perguntar(g, ctx);
    return g;
  },
  passar(g, dt, ctx) {
    if (g.passo === 'pergunta') {
      if (ctx.t < g.ate && g.respostas.includes(null)) return;
      g.passo = 'resposta'; g.ate = ctx.t + MOSTRAR;
      g.respostas.forEach((r, j) => { if (r === g.certa) g.acertos[j] += 1; ctx.avisarUm(j, r === g.certa ? 'certo' : 'errado'); });
      return ctx.avisar('resposta', { acertos: g.respostas.filter((r) => r === g.certa).length });
    }
    if (g.passo === 'resposta' && ctx.t >= g.ate) {
      g.passo = 'tomar'; g.ate = ctx.t + TOMAR;
      g.tomam = g.respostas.map((_, j) => j).filter((j) => acertou(g, j)).sort((a, b) => g.quando[a] - g.quando[b]);
    }
    if (g.passo !== 'tomar') return;
    if (g.tomam.some((j) => alvos(g, j).length) && ctx.t < g.ate) return;
    if (g.fechou === undefined && g.tomadas.length) { g.fechou = ctx.t + 2; return; } // tempo de ver a última tomada na TV
    if (g.fechou > ctx.t) return;
    delete g.fechou;
    if (g.numero < g.fila.length) return perguntar(g, ctx);
    const total = g.acertos.map((a, j) => g.donos.filter((d) => d === j).length + a / 100); // empate: quem acertou mais
    ctx.acabar(ordenar(total, (v) => `${Math.floor(v + 1e-9)} ${Math.floor(v + 1e-9) === 1 ? 'cidade' : 'cidades'}`));
  },
  agir(g, j, a, ctx) {
    if (a.tipo === 'responder' && g.passo === 'pergunta' && g.respostas[j] === null && [0, 1, 2, 3].includes(a.r)) {
      g.respostas[j] = a.r; g.quando[j] = ctx.t;
      ctx.avisar('respondeu', { j });
    } else if (a.tipo === 'tomar' && alvos(g, j).includes(a.c)) {
      g.tomadas.push({ c: a.c, de: g.donos[a.c], j });
      g.donos[a.c] = j;
      g.tomam = g.tomam.filter((x) => x !== j);
      ctx.avisar('tomou', { j, c: a.c });
    } else if (a.tipo === 'tomar' && g.tomam.includes(j)) return 'Essa cidade já foi. Escolha outra.';
  },
  robo(g, j, ctx) {
    if (g.passo === 'pergunta' && g.respostas[j] === null) return { tipo: 'responder', r: ctx.sorteio() < 0.5 ? g.certa : Math.floor(ctx.sorteio() * 4) };
    const ha = alvos(g, j);
    return ha.length ? { tipo: 'tomar', c: ctx.um(ha) } : null;
  },
  publico: (g) => ({ donos: g.donos, numero: g.numero, total: g.fila.length, passo: g.passo, ate: g.ate, pergunta: g.pergunta, opcoes: g.opcoes, responderam: g.respostas.map((r) => r !== null), tomam: g.tomam, tomadas: g.tomadas,
    ...(g.passo !== 'pergunta' && { certa: g.certa, respostas: g.respostas }) }),
  privado: (g, j) => ({ passo: g.passo, ate: g.ate, pergunta: g.pergunta, opcoes: g.opcoes, minha: g.respostas[j], alvos: alvos(g, j), donos: g.donos, cidades: g.donos.filter((d) => d === j).length, tomei: g.tomadas.find((x) => x.j === j)?.c ?? null,
    ...(g.passo !== 'pergunta' && { certa: g.certa }) }),
};
