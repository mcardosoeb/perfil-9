// Corrida ao vivo: cada toque dá um impulso, e a velocidade cai sozinha. A pista é a mesma para todos.
import { ordenar } from '../sala.js';

const PISTA = 420, IMPULSO = 1.6, ATRITO = 0.85, MAXIMA = 15, AR = 0.95, TONTO = 0.9, LARGADA = 3.5, ULTIMA_ESPERA = 14;

export default {
  ritmo: [0.1, 0.24],
  iniciar(ctx) {
    const obstaculos = [], bananas = [];
    for (let x = 45; x < PISTA - 20; x += ctx.entre(26, 42)) obstaculos.push({ x: Math.round(x), tipo: ctx.um(['wood', 'rock']) });
    for (let x = 80; x < PISTA - 60; x += 95) bananas.push(x);
    return { largada: LARGADA, obstaculos, bananas, cascas: [], proximaCasca: 1, fechaEm: null, chegaram: [],
      c: ctx.jogadores.map(() => ({ x: 0, v: 0, ar: 0, tonto: 0, bananas: 0, chegou: 0, toques: 0 })) };
  },
  passar(g, dt, ctx) {
    if (ctx.t < g.largada) return;
    g.c.forEach((c, j) => {
      c.toques = Math.max(0, c.toques - dt * 13);
      if (c.chegou) { c.x += Math.max(4, c.v) * dt * (c.x < PISTA + 12 ? 1 : 0); return; }
      const antes = c.x;
      c.v *= Math.exp(-ATRITO * dt);
      c.x += c.v * dt;
      const passou = (x) => antes < x && c.x >= x, noAr = ctx.t < c.ar;
      const tropecar = (por) => { c.v *= 0.2; c.tonto = ctx.t + TONTO; ctx.avisar('tropecou', { j, por }); ctx.avisarUm(j, 'tropecou'); };
      if (g.obstaculos.some((o) => passou(o.x)) && !noAr) tropecar('tronco');
      if (g.bananas.some(passou) && c.bananas < 2) { c.bananas += 1; ctx.avisar('pegou', { j }); ctx.avisarUm(j, 'pegou'); }
      const casca = g.cascas.find((k) => k.pista === j && passou(k.x));
      if (casca) { g.cascas = g.cascas.filter((k) => k !== casca); if (!noAr) tropecar('casca'); }
      if (c.x >= PISTA) { c.chegou = ctx.t; g.chegaram.push(j); g.fechaEm ??= ctx.t + ULTIMA_ESPERA; ctx.avisar('chegou', { j, lugar: g.chegaram.length }); ctx.avisarUm(j, 'chegou'); }
    });
    if (g.chegaram.length < ctx.n && !(g.fechaEm && ctx.t >= g.fechaEm)) return;
    g.fechaEm = Math.min(g.fechaEm, ctx.t + 2);
    if (ctx.t < g.fechaEm) return;
    const faltam = ordenar(g.c.map((c) => c.x)).filter(({ j }) => !g.c[j].chegou);
    ctx.acabar([...g.chegaram.map((j) => ({ j, valor: `${(g.c[j].chegou - g.largada).toFixed(1).replace('.', ',')} s` })), ...faltam.map(({ j, v }) => ({ j, valor: `parou a ${Math.ceil(PISTA - v)} m` }))]);
  },
  agir(g, j, { tipo }, ctx) {
    const c = g.c[j];
    if (ctx.t < g.largada || c.chegou) return;
    if (tipo === 'correr') {
      if (ctx.t < c.tonto || c.toques > 5) return; // mais de 13 toques por segundo não contam
      c.toques += 1;
      c.v = Math.min(MAXIMA, c.v + IMPULSO);
    } else if (tipo === 'pular') {
      if (ctx.t < c.ar + 0.15 || ctx.t < c.tonto) return;
      c.ar = ctx.t + AR;
      ctx.avisar('pulou', { j });
    } else if (tipo === 'banana' && c.bananas) {
      // Cai na pista de quem está logo à frente; quem lidera joga em quem vem atrás.
      const outros = g.c.map((o, k) => ({ o, k })).filter(({ o, k }) => k !== j && !o.chegou);
      if (!outros.length) return;
      const alvo = outros.filter(({ o }) => o.x >= c.x).sort((a, b) => a.o.x - b.o.x)[0] ?? outros.sort((a, b) => b.o.x - a.o.x)[0];
      c.bananas -= 1;
      g.cascas.push({ id: g.proximaCasca++, pista: alvo.k, x: Math.round(alvo.o.x + 12 + alvo.o.v * 0.6) });
      ctx.avisar('jogou', { j, alvo: alvo.k });
      ctx.avisarUm(alvo.k, 'casca');
    }
  },
  robo(g, j, ctx) {
    const c = g.c[j];
    if (ctx.t < g.largada || c.chegou) return;
    const perto = this.perto(g, j);
    if (perto !== null && perto < c.v * 0.55 + 0.5 && ctx.t > c.ar && ctx.sorteio() < 0.8) return { tipo: 'pular' };
    if (c.bananas && ctx.sorteio() < 0.02) return { tipo: 'banana' };
    return { tipo: 'correr' };
  },
  // Distância até a próxima coisa a pular.
  perto(g, j) {
    const { x } = g.c[j], d = [...g.obstaculos, ...g.cascas.filter((k) => k.pista === j)].map((o) => o.x - x).filter((v) => v > 0);
    return d.length ? Math.min(...d) : null;
  },
  publico: (g, ctx) => ({ pista: PISTA, largada: g.largada, obstaculos: g.obstaculos, bananas: g.bananas, cascas: g.cascas, chegaram: g.chegaram,
    c: g.c.map((c) => ({ x: Math.round(c.x * 10) / 10, v: Math.round(c.v * 10) / 10, ar: ctx.t < c.ar, tonto: ctx.t < c.tonto, bananas: c.bananas })) }),
  privado(g, j, ctx) {
    const c = g.c[j], perto = this.perto(g, j);
    return { largada: g.largada, bananas: c.bananas, tonto: ctx.t < c.tonto, pule: !c.chegou && perto !== null && perto < Math.max(5, c.v * 1.1), andou: Math.min(100, Math.round((c.x / PISTA) * 50) * 2),
      lugar: c.chegou ? g.chegaram.indexOf(j) + 1 : 0 };
  },
};
