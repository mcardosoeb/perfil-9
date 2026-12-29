// Ilha de 6 por 6. Pistas verdadeiras e secretas, recados que podem ser mentira, e armadilhas.
import { ordenar } from '../sala.js';

const LADO = 6, RODADAS = 12, ESCOLHA = 45, REVELA = 6, OURO = 10, MOEDA = 2, MULTA = 2, TESOUROS = 2, ARMADILHAS = 2;
export const TERRENOS = { praia: 'na praia', mata: 'na mata', pedra: 'nas pedras', coqueiro: 'nos coqueiros' };
const LETRAS = 'ABCDEF', casa = (c) => `${LETRAS[c % LADO]}${Math.floor(c / LADO) + 1}`;
const longe = (a, b) => Math.max(Math.abs((a % LADO) - (b % LADO)), Math.abs(Math.floor(a / LADO) - Math.floor(b / LADO)));

// Tudo que uma pista ou um recado pode afirmar, com o teste de cada um.
const LUGARES = Object.fromEntries([
  ...[...LETRAS].map((l, i) => [`c${i}`, { texto: `na coluna ${l}`, vale: (g, c) => c % LADO === i }]),
  ...Array.from({ length: LADO }, (_, i) => [`l${i}`, { texto: `na linha ${i + 1}`, vale: (g, c) => Math.floor(c / LADO) === i }]),
  ...Object.entries(TERRENOS).map(([t, texto]) => [`t${t}`, { texto, vale: (g, c) => g.terreno[c] === t }]),
  ['mcima', { texto: 'na metade de cima', vale: (g, c) => c < 18 }], ['mbaixo', { texto: 'na metade de baixo', vale: (g, c) => c >= 18 }],
  ['mesq', { texto: 'na metade esquerda', vale: (g, c) => c % LADO < 3 }], ['mdir', { texto: 'na metade direita', vale: (g, c) => c % LADO >= 3 }],
]);
const frase = (sim, lugar) => `O tesouro ${sim ? 'está' : 'não está'} ${LUGARES[lugar].texto}.`;

function enterrar(g, ctx) {
  const livres = g.terreno.map((_, c) => c).filter((c) => !g.cavadas.includes(c) && g.moedas[c] === undefined && (g.tesouro === null || longe(c, g.tesouro) > 1));
  g.tesouro = ctx.um(livres);
  // As boas dizem onde está; as outras, onde não está. Ninguém recebe a mesma.
  const boas = ctx.baralhar(Object.keys(LUGARES).filter((l) => /^[tm]/.test(l) && LUGARES[l].vale(g, g.tesouro)));
  const outras = ctx.baralhar(Object.keys(LUGARES).filter((l) => /^[clt]/.test(l) && !LUGARES[l].vale(g, g.tesouro)));
  const pistas = ctx.baralhar(Array.from({ length: ctx.n }, (_, k) => (k < boas.length && k < Math.ceil(ctx.n * 0.6) ? [true, boas[k]] : [false, outras.pop()])));
  g.sabe.forEach((s, j) => { s.length = 0; s.push({ pista: pistas[j], texto: frase(...pistas[j]) }); });
}
function abrirRodada(g, ctx) {
  g.rodada += 1; g.passo = 'escolha'; g.ate = ctx.t + ESCOLHA;
  g.escolhas = Array(ctx.n).fill(null); g.falas = Array(ctx.n).fill(null); g.resultado = [];
  g.preso = g.castigo; g.castigo = Array(ctx.n).fill(false);
}
function revelar(g, ctx) {
  g.passo = 'revela'; g.ate = ctx.t + REVELA;
  const cavam = g.escolhas.map((e, j) => ({ ...e, j })).filter((e) => e.modo === 'cavar'), novas = [];
  for (const { j, casa: c } of cavam) {
    const dona = g.armadilhas[c];
    if (dona !== undefined && dona !== j) {
      const multa = Math.min(MULTA, g.ouro[j]);
      g.ouro[j] -= multa; g.ouro[dona] += multa; g.castigo[j] = true;
      novas.push(c);
      g.resultado.push({ j, casa: c, que: 'armadilha', dona });
      g.sabe[j].push({ texto: `Rodada ${g.rodada}: caí na armadilha em ${casa(c)}.` });
    } else if (c === g.tesouro) {
      const parte = Math.floor(OURO / cavam.filter((e) => e.casa === c).length);
      g.ouro[j] += parte;
      g.resultado.push({ j, casa: c, que: 'tesouro', ouro: parte });
    } else if (g.moedas[c]) {
      g.ouro[j] += MOEDA;
      g.resultado.push({ j, casa: c, que: 'moeda', ouro: MOEDA });
    } else {
      const d = longe(c, g.tesouro), calor = d === 1 ? 'Está muito perto: é uma das casas em volta.' : d === 2 ? 'Está perto, a duas casas.' : 'Está longe, a três casas ou mais.';
      g.resultado.push({ j, casa: c, que: 'nada' });
      g.sabe[j].push({ texto: `Cavei em ${casa(c)}. ${calor}`, de: c, d: Math.min(d, 3) });
    }
  }
  for (const { casa: c, que } of g.resultado) { if (que !== 'armadilha' && !g.cavadas.includes(c)) g.cavadas.push(c); if (que === 'moeda') delete g.moedas[c]; }
  for (const c of novas) delete g.armadilhas[c];
  g.escolhas.forEach((e, j) => { if (e?.modo === 'armadilha') { g.armadilhas[e.casa] = j; g.restam[j] -= 1; } });
  g.achou = g.resultado.some((r) => r.que === 'tesouro');
  g.resultado.forEach((r) => ctx.avisarUm(r.j, r.que));
  ctx.avisar(g.achou ? 'tesouro' : g.resultado.some((r) => r.que === 'armadilha') ? 'armadilha' : 'cavou');
}

export default {
  ritmo: [2.5, 7],
  iniciar(ctx) {
    const terreno = Array.from({ length: LADO * LADO }, (_, c) => { const x = c % LADO, y = Math.floor(c / LADO); return x === 0 || y === 0 || x === 5 || y === 5 ? 'praia' : ctx.um(['mata', 'mata', 'pedra', 'coqueiro']); });
    // Metade da praia vira coqueiral, para a pista de terreno valer alguma coisa.
    terreno.forEach((t, c) => { if (t === 'praia' && ctx.sorteio() < 0.45) terreno[c] = 'coqueiro'; });
    const g = { terreno, cavadas: [], moedas: {}, armadilhas: {}, tesouro: null, achados: 0, rodada: 0, ouro: Array(ctx.n).fill(0), restam: Array(ctx.n).fill(ARMADILHAS), mentiras: Array(ctx.n).fill(0), castigo: Array(ctx.n).fill(false), sabe: ctx.jogadores.map(() => []) };
    for (const c of ctx.baralhar(terreno.map((_, k) => k)).slice(0, 7)) g.moedas[c] = 1;
    enterrar(g, ctx);
    abrirRodada(g, ctx);
    return g;
  },
  passar(g, dt, ctx) {
    if (g.passo === 'escolha' && (ctx.t >= g.ate || g.escolhas.every((e, j) => e || g.preso[j]))) return revelar(g, ctx);
    if (g.passo !== 'revela' || ctx.t < g.ate) return;
    if (g.achou) {
      g.achados += 1;
      if (g.achados < TESOUROS && g.rodada < RODADAS) enterrar(g, ctx);
    }
    if (g.achados >= TESOUROS || g.rodada >= RODADAS) {
      const placar = ordenar(g.ouro, (v) => `${v} de ouro`), mais = Math.max(...g.mentiras);
      if (mais) placar.nota = `Quem mais mentiu: ${ctx.jogadores[g.mentiras.indexOf(mais)].nome}, ${mais} ${mais === 1 ? 'vez' : 'vezes'}.`;
      return ctx.acabar(placar.map((p) => ({ ...p, nota: placar.nota })));
    }
    abrirRodada(g, ctx);
  },
  agir(g, j, a, ctx) {
    if (g.passo !== 'escolha') return;
    if (a.tipo === 'falar') {
      if (g.falas[j] || !Object.hasOwn(LUGARES, a.lugar)) return;
      g.falas[j] = frase(a.sim === true, a.lugar);
      if (LUGARES[a.lugar].vale(g, g.tesouro) !== (a.sim === true)) g.mentiras[j] += 1;
      ctx.avisar('falou', { j });
    } else if (a.tipo === 'escolher') {
      if (g.preso[j] || g.escolhas[j] || !Number.isInteger(a.casa) || a.casa < 0 || a.casa >= LADO * LADO) return;
      if (g.cavadas.includes(a.casa)) return 'Essa casa já foi cavada.';
      if (a.modo === 'armadilha' && !g.restam[j]) return 'Suas armadilhas acabaram.';
      g.escolhas[j] = { casa: a.casa, modo: a.modo === 'armadilha' ? 'armadilha' : 'cavar' };
      ctx.avisar('escolheu', { j });
    }
  },
  robo(g, j, ctx) {
    if (g.passo !== 'escolha') return;
    if (!g.falas[j] && ctx.sorteio() < 0.35) return { tipo: 'falar', sim: ctx.sorteio() < 0.5, lugar: ctx.um(Object.keys(LUGARES)) };
    if (g.escolhas[j] || g.preso[j]) return;
    // O robô só usa o que ele mesmo sabe.
    const serve = (c) => !g.cavadas.includes(c) && g.sabe[j].every((s) => (s.pista ? LUGARES[s.pista[1]].vale(g, c) === s.pista[0] : s.de === undefined || Math.min(longe(c, s.de), 3) === s.d));
    const todas = g.terreno.map((_, c) => c).filter((c) => !g.cavadas.includes(c)), boas = todas.filter(serve);
    return { tipo: 'escolher', modo: g.restam[j] && ctx.sorteio() < 0.12 ? 'armadilha' : 'cavar', casa: ctx.um(boas.length ? boas : todas) };
  },
  publico: (g) => ({ terreno: g.terreno, cavadas: g.cavadas, rodada: g.rodada, rodadas: RODADAS, achados: g.achados, passo: g.passo, ate: g.ate, ouro: g.ouro, falas: g.falas, preso: g.preso, prontos: g.escolhas.map(Boolean), resultado: g.resultado }),
  privado: (g, j) => ({ terreno: g.terreno, cavadas: g.cavadas, passo: g.passo, ate: g.ate, rodada: g.rodada, ouro: g.ouro[j], sabe: g.sabe[j].map((s) => s.texto), preso: g.preso[j], escolha: g.escolhas[j], falou: g.falas[j], restam: g.restam[j],
    minhas: Object.keys(g.armadilhas).filter((c) => g.armadilhas[c] === j).map(Number), resultado: g.resultado.filter((r) => r.j === j), lugares: Object.entries(LUGARES).map(([id, { texto }]) => [id, texto]) }),
};
