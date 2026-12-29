// Todos juntos: cada um tem um pedido e uma despensa, e quase tudo que falta está na despensa dos outros.
import { INGREDIENTES, PRATOS } from '../../../public/experimentar/jogos/cozinha-dados.js';

const DURACAO = 150, ESPERA = 1.5, MINIMO_NA_MAO = 5;

function despensas(ctx) {
  const maos = Array.from({ length: ctx.n }, () => []), tudo = ctx.baralhar(Object.keys(INGREDIENTES));
  tudo.forEach((i, k) => maos[k % ctx.n].push(i));
  for (const m of maos) while (m.length < MINIMO_NA_MAO) m.push(ctx.um(tudo.filter((i) => !m.includes(i))));
  return maos;
}
function novoPedido(g, j, ctx) {
  const usados = g.pedidos.filter(Boolean).map((p) => p.prato), fora = (p) => p[2].filter((i) => !g.maos[j].includes(i)).length;
  const livres = PRATOS.map((p, prato) => ({ p, prato })).filter(({ prato }) => !usados.includes(prato) && prato !== g.anterior[j]);
  const bons = livres.filter(({ p }) => fora(p) >= 2);
  const { prato } = ctx.um(bons.length ? bons : livres);
  const total = Math.max(20, 34 - g.entregas * 0.6);
  g.anterior[j] = prato;
  return { prato, faltam: [...PRATOS[prato][2]], ate: ctx.t + total, total };
}

export default {
  ritmo: [4, 8],
  iniciar(ctx) {
    const g = { maos: despensas(ctx), pedidos: Array(ctx.n).fill(null), volta: Array.from({ length: ctx.n }, (_, j) => 0.5 + j * 0.6), anterior: [], entregas: 0, perdidos: 0, mandou: Array(ctx.n).fill(0), trocou: false, ate: DURACAO };
    return g;
  },
  passar(g, dt, ctx) {
    if (!g.trocou && ctx.t >= DURACAO / 2) { g.trocou = true; g.maos = despensas(ctx); ctx.avisar('troca'); for (let j = 0; j < ctx.n; j++) ctx.avisarUm(j, 'troca'); }
    if (ctx.t >= DURACAO) {
      const media = g.entregas / Math.sqrt(ctx.n), estrelas = media >= 11 ? 3 : media >= 7 ? 2 : media >= 3.5 ? 1 : 0;
      const melhor = g.mandou.indexOf(Math.max(...g.mandou));
      return ctx.acabar({ titulo: `${g.entregas} ${g.entregas === 1 ? 'prato entregue' : 'pratos entregues'}`, estrelas,
        texto: `${g.perdidos ? `${g.perdidos} ${g.perdidos === 1 ? 'cliente foi embora' : 'clientes foram embora'}.` : 'Nenhum cliente foi embora.'} ${ctx.jogadores[melhor].nome} mandou mais ingredientes: ${g.mandou[melhor]}.` });
    }
    for (let j = 0; j < ctx.n; j++) {
      const p = g.pedidos[j];
      if (!p) { if (ctx.t >= g.volta[j]) g.pedidos[j] = novoPedido(g, j, ctx); continue; }
      if (ctx.t >= p.ate) { g.perdidos += 1; g.pedidos[j] = null; g.volta[j] = ctx.t + ESPERA; ctx.avisar('perdeu', { j }); ctx.avisarUm(j, 'perdeu'); }
    }
  },
  agir(g, j, { tipo, i }, ctx) {
    if (tipo !== 'mandar' || !g.maos[j].includes(i)) return;
    // Vai para o pedido que precisa dele e está com menos tempo.
    const para = g.pedidos.map((p, k) => ({ p, k })).filter(({ p }) => p?.faltam.includes(i)).sort((a, b) => a.p.ate - b.p.ate)[0];
    if (!para) { for (const p of g.pedidos) if (p) p.ate -= 1.5; ctx.avisar('errado', { j, i }); ctx.avisarUm(j, 'errado'); return; }
    para.p.faltam = para.p.faltam.filter((x) => x !== i);
    g.mandou[j] += 1;
    ctx.avisar('mandou', { j, para: para.k, i });
    if (para.p.faltam.length) return;
    g.entregas += 1;
    g.pedidos[para.k] = null;
    g.volta[para.k] = ctx.t + ESPERA;
    ctx.avisar('entregou', { j: para.k, prato: para.p.prato });
    ctx.avisarUm(para.k, 'entregou');
  },
  robo(g, j) {
    const i = g.maos[j].find((x) => g.pedidos.some((p) => p?.faltam.includes(x)));
    return i && { tipo: 'mandar', i };
  },
  publico: (g) => ({ pedidos: g.pedidos, entregas: g.entregas, perdidos: g.perdidos, ate: g.ate }),
  privado: (g, j) => ({ pedido: g.pedidos[j], mao: g.maos[j], entregas: g.entregas, ate: g.ate }),
};
