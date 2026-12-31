// A folha de desenho, de 1000 x 1000. Só risca o que chegou de novo; não refaz o desenho a cada quadro.
const GROSSURA = [11, 30];
// O número é o que vai no traço. Cor nova entra no fim, e o limite fica em `CORES` de lib/traco-secreto/jogo.js.
export const CORES = { 1: ['Preto', '#17131a'], 2: ['Vermelho', '#e0162b'], 3: ['Azul', '#1748e6'], 4: ['Amarelo', '#ffc400'], 5: ['Verde', '#12963f'], 6: ['Marrom', '#8a4b1f'] };
const SOME_DEPOIS = 3500, SOME_EM = 1500;

function preparar(ctx, traco, cor) {
  ctx.strokeStyle = ctx.fillStyle = CORES[traco.c]?.[1] ?? cor; // sem número conhecido, a tinta do time
  ctx.lineWidth = GROSSURA[traco.g];
  ctx.lineCap = ctx.lineJoin = 'round';
}
// Curva pelos meios dos pontos, de `de` até `ate` (em pontos).
function riscarTrecho(ctx, { p }, de, ate) {
  const meio = (k) => [(p[2 * k - 2] + p[2 * k]) / 2, (p[2 * k - 1] + p[2 * k + 1]) / 2];
  ctx.beginPath();
  if (de === 0) { ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] + 0.1, p[1]); de = 1; } else if (de === 1) ctx.moveTo(p[0], p[1]); else ctx.moveTo(...meio(de - 1));
  for (let k = de; k < ate; k++) ctx.quadraticCurveTo(p[2 * k - 2], p[2 * k - 1], ...meio(k));
  ctx.stroke();
}
function riscarFim(ctx, { p }) {
  const n = p.length;
  if (n < 4) return;
  ctx.beginPath();
  ctx.moveTo((p[n - 4] + p[n - 2]) / 2, (p[n - 3] + p[n - 1]) / 2);
  ctx.lineTo(p[n - 2], p[n - 1]);
  ctx.stroke();
}

// Desenho pronto, de uma vez: galeria e resultado.
export function pintar(canvas, tracos, cor) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / 1000, 0, 0, canvas.width / 1000, 0, 0);
  ctx.clearRect(0, 0, 1000, 1000);
  for (const t of tracos) {
    preparar(ctx, t, cor);
    riscarTrecho(ctx, t, 0, t.p.length / 2);
    riscarFim(ctx, t);
  }
}

// some: o traço apaga sozinho.
export function criarFolha(canvas, { cor, some = false, aoRiscar = null }) {
  const ctx = canvas.getContext('2d');
  let tracos = [], quadro = 0, alarme = 0, fechada = false;
  const escala = () => ctx.setTransform(canvas.width / 1000, 0, 0, canvas.width / 1000, 0, 0);
  const chave = (t) => `${t.a}:${t.i}`;
  const vivos = new Map();

  function limpar() { escala(); ctx.clearRect(0, 0, 1000, 1000); }
  function refazer() {
    limpar();
    for (const t of tracos) {
      const v = vivos.get(chave(t));
      preparar(ctx, t, cor);
      if (v.feito) riscarTrecho(ctx, t, 0, v.feito);
      if (v.feito === t.p.length / 2) riscarFim(ctx, t);
    }
  }
  function acordar() { if (!quadro && !fechada) quadro = requestAnimationFrame(passo); }

  function passo(agora) {
    quadro = 0;
    clearTimeout(alarme);
    let continua = false;
    if (some) return passoSome(agora);
    for (const t of tracos) {
      const v = vivos.get(chave(t)), total = t.p.length / 2;
      if (v.feito < total) {
        // Os pontos chegam em lotes: soltar aos poucos deixa a linha contínua.
        const ate = Math.min(total, v.feito + Math.max(2, Math.ceil((total - v.feito) / 3)));
        preparar(ctx, t, cor);
        riscarTrecho(ctx, t, v.feito, ate);
        if (ate === total) riscarFim(ctx, t);
        v.feito = ate;
        v.visto = agora;
        continua ||= ate < total;
        aoRiscar?.();
      }
    }
    if (continua) acordar();
  }
  // Dez vezes por segundo basta para apagar, e poupa a TV.
  function passoSome(agora) {
    limpar();
    let vive = false;
    for (const t of tracos) {
      const v = vivos.get(chave(t)), total = t.p.length / 2;
      if (v.feito < total) { v.feito = total; v.visto = agora; aoRiscar?.(); }
      const alfa = 1 - Math.max(0, agora - v.visto - SOME_DEPOIS) / SOME_EM;
      if (alfa <= 0) continue;
      vive = true;
      ctx.globalAlpha = Math.min(1, alfa);
      preparar(ctx, t, cor);
      riscarTrecho(ctx, t, 0, total);
      riscarFim(ctx, t);
    }
    ctx.globalAlpha = 1;
    if (vive) alarme = setTimeout(acordar, 100);
  }

  const juntar = (t, pronto) => {
    tracos.push(t);
    vivos.set(chave(t), { feito: pronto ? t.p.length / 2 : 0, visto: performance.now() });
  };
  limpar();
  return {
    get tracos() { return tracos; },
    receber(m) {
      if (m.t === 'tudo') {
        tracos = [];
        vivos.clear();
        for (const t of m.tracos) juntar({ ...t, p: [...t.p] }, !some);
        refazer();
      } else if (m.t === 'desfazer') {
        const i = tracos.findIndex((t) => t.a === m.a && t.i === m.i);
        if (i < 0) return;
        vivos.delete(chave(tracos[i]));
        tracos.splice(i, 1);
        refazer();
      } else {
        const t = tracos.find((x) => x.a === m.a && x.i === m.i);
        if (t) t.p.push(...m.p.slice(Math.max(0, t.p.length - m.o)));
        else juntar({ i: m.i, a: m.a, c: m.c, g: m.g, p: [...m.p] }, false);
      }
      acordar();
    },
    fechar() { fechada = true; cancelAnimationFrame(quadro); clearTimeout(alarme); },
  };
}
