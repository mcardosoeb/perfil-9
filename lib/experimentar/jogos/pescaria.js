// O servidor decide o peixe e a hora da fisgada. A briga com a linha roda no celular, para responder na hora.
import { PESCA } from '../../../public/experimentar/jogos/pescaria-dados.js';
import { ordenar } from '../sala.js';

const DURACAO = 120, FISGADA = 2.4, BRIGA_MAXIMA = 25, BRIGA_MINIMA = 1.2;
const kg = (v) => `${v.toFixed(1).replace('.', ',')} kg`;

function sortear(fundo, ctx) {
  const ha = Object.entries(PESCA).filter(([, p]) => fundo >= p.fundo[0] && fundo <= p.fundo[1]);
  let r = ctx.sorteio() * ha.reduce((s, [, p]) => s + p.chance, 0);
  const [id, p] = ha.find(([, q]) => (r -= q.chance) < 0) ?? ha.at(-1);
  return { id, kg: Math.round(ctx.entre(...p.kg) * 10) / 10, forca: p.forca };
}

export default {
  ritmo: [0.5, 1.2],
  iniciar: (ctx) => ({ ate: DURACAO, maior: null, p: ctx.jogadores.map(() => ({ fase: 'pronto', fundo: 0, em: 0, peixe: null, puxado: 0, total: 0, balde: [], aviso: '' })) }),
  passar(g, dt, ctx) {
    if (ctx.t >= DURACAO) {
      const placar = ordenar(g.p.map((p) => p.total), kg).map((l) => ({ ...l, balde: g.p[l.j].balde.slice(-8) }));
      placar[0].maior = g.maior;
      return ctx.acabar(placar);
    }
    g.p.forEach((p, j) => {
      if (p.fase === 'espera' && ctx.t >= p.em) { p.fase = 'fisgou'; p.em = ctx.t + FISGADA; ctx.avisar('fisgou', { j }); ctx.avisarUm(j, 'fisgou'); }
      else if (p.fase === 'fisgou' && ctx.t >= p.em) { p.fase = 'pronto'; p.aviso = 'O peixe soltou. Lance de novo.'; }
      else if (p.fase === 'briga' && ctx.t >= p.em + BRIGA_MAXIMA) { p.fase = 'pronto'; p.aviso = 'O peixe cansou de esperar e foi embora.'; }
    });
  },
  agir(g, j, a, ctx) {
    const p = g.p[j];
    if (a.tipo === 'lancar' && p.fase === 'pronto' && Number.isFinite(a.forca)) {
      Object.assign(p, { fase: 'espera', fundo: Math.min(1, Math.max(0.05, a.forca)), em: ctx.t + ctx.entre(2, 6), puxado: 0, aviso: '' });
      ctx.avisar('lancou', { j });
    } else if (a.tipo === 'fisgar') {
      if (p.fase === 'espera') { p.fase = 'pronto'; p.aviso = 'Cedo demais: assustou o peixe.'; }
      else if (p.fase === 'fisgou') { p.peixe = sortear(p.fundo, ctx); p.fase = 'briga'; p.em = ctx.t; }
    } else if (a.tipo === 'puxado' && p.fase === 'briga' && Number.isFinite(a.p)) {
      p.puxado = Math.min(1, Math.max(0, Math.round(a.p * 20) / 20));
    } else if (a.tipo === 'fim' && p.fase === 'briga') {
      if (ctx.t - p.em < BRIGA_MINIMA) return;
      const { id, kg: peso } = p.peixe;
      p.fase = 'pronto';
      if (!a.ok) { p.aviso = 'A linha arrebentou!'; ctx.avisar('arrebentou', { j }); return; }
      p.total = Math.round((p.total + peso) * 10) / 10;
      p.balde.push(id);
      p.aviso = peso ? `Você pegou: ${PESCA[id].nome}, ${kg(peso)}.` : `${PESCA[id].nome}! Não vale nada.`;
      if (peso && (!g.maior || peso > g.maior.kg)) g.maior = { j, id, kg: peso };
      ctx.avisar('pegou', { j, id, kg: peso });
      ctx.avisarUm(j, 'pegou', { id, kg: peso });
    }
  },
  robo(g, j, ctx) {
    const p = g.p[j];
    if (p.fase === 'pronto') return { tipo: 'lancar', forca: ctx.sorteio() };
    if (p.fase === 'fisgou') return ctx.sorteio() < 0.8 ? { tipo: 'fisgar' } : null;
    if (p.fase !== 'briga') return null;
    const feito = (ctx.t - p.em) / (3 + p.peixe.forca * 4);
    return feito >= 1 ? { tipo: 'fim', ok: ctx.sorteio() < 1.1 - p.peixe.forca * 0.35 } : { tipo: 'puxado', p: feito };
  },
  publico: (g) => ({ ate: g.ate, maior: g.maior, p: g.p.map(({ fase, fundo, puxado, total, balde }) => ({ fase, fundo, puxado, total, balde: balde.slice(-6) })) }),
  // O celular sabe a força do peixe, e só descobre qual é quando ele sai da água.
  privado: (g, j) => { const { fase, total, aviso, peixe, balde, em } = g.p[j]; return { ate: g.ate, fase, total, aviso, forca: fase === 'briga' ? peixe.forca : 0, briga: fase === 'briga' ? em : 0, balde }; },
};
