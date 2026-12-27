// O choro e a comemoração de cada personagem, feitos na hora: uma "voz" (onda dente de serra ou senoide) passando por uma "boca" (dois filtros).
let chiado;
function ruido(ctx) {
  if (chiado?.sampleRate !== ctx.sampleRate) {
    chiado = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = chiado.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return Object.assign(ctx.createBufferSource(), { buffer: chiado, loop: true });
}
// Liga os pontos com uma curva suave.
const curva = (pontos, vezes = 1) => Float32Array.from({ length: 48 }, (_, i) => {
  const x = (i / 47) * (pontos.length - 1), a = Math.min(Math.floor(x), pontos.length - 2), t = (1 - Math.cos((x - a) * Math.PI)) / 2;
  return (pontos[a] + (pontos[a + 1] - pontos[a]) * t) * vezes;
});

// tom: altura da voz; boca1 e boca2: do som aberto ("a") ao fechado ("u"); rouco: chiado; treme: [vezes por segundo, quanto].
function grito(ctx, saida, t, { dura, tom, boca1, boca2, volume = 0.5, onda = 'sawtooth', rouco = 0, treme, forma = [0, 1, 0.85, 0] }) {
  const forca = ctx.createGain(), fim = t + dura, fontes = [];
  forca.gain.setValueAtTime(0, t);
  forca.gain.setValueCurveAtTime(curva(forma, volume), t, dura);
  forca.connect(saida);
  let entrada = forca;
  if (treme) {
    entrada = ctx.createGain();
    entrada.gain.value = 1 - treme[1] / 2;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = treme[0];
    g.gain.value = treme[1] / 2;
    o.connect(g).connect(entrada.gain);
    entrada.connect(forca);
    fontes.push(o);
  }
  const bocas = [[boca1, 5, 1.6], [boca2, 7, 1]].map(([pontos, q, ganho]) => {
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueCurveAtTime(curva(pontos), t, dura);
    g.gain.value = ganho;
    f.connect(g).connect(entrada);
    return f;
  });
  const voz = ctx.createOscillator(), direto = ctx.createGain();
  voz.type = onda;
  voz.frequency.setValueCurveAtTime(curva(tom), t, dura);
  direto.gain.value = onda === 'sine' ? 0.7 : 0.08;
  voz.connect(direto).connect(entrada);
  fontes.push(voz);
  for (const b of bocas) voz.connect(b);
  if (rouco) {
    const r = ruido(ctx), g = ctx.createGain();
    g.gain.value = rouco;
    r.connect(g);
    for (const b of bocas) g.connect(b);
    fontes.push(r);
  }
  for (const f of fontes) { f.start(t); f.stop(fim); }
}

const AU = { boca1: [850, 950, 420], boca2: [1350, 1400, 800], rouco: 0.12 };
const cachorro = (tom) => ({
  // "Au, au, auuu" cada vez mais baixo, e um ganido no fim.
  triste(grito) {
    [[0, 0.24, 1], [0.36, 0.24, 0.93], [0.72, 0.5, 0.86]].forEach(([em, dura, cai], i) => grito(em, {
      ...AU, dura, tom: [tom * 0.9 * cai, tom * 1.25 * cai, tom * (i === 2 ? 0.7 : 0.85) * cai], volume: 0.62 - i * 0.06, forma: [0, 1, 0.7, 0],
    }));
    for (const [em, dura, cai] of [[1.32, 0.3, 1], [1.68, 0.62, 0.9]]) grito(em, {
      dura, onda: 'sine', tom: [tom * 1.7 * cai, tom * 2.3 * cai, tom * 2 * cai, tom * 1.35 * cai], boca1: [900, 900], boca2: [1600, 1300], volume: 0.3, treme: [9, 0.45], rouco: 0.03,
    });
  },
  // "Au-au! Au-au! Auuuu!" subindo.
  feliz(grito) {
    [0, 0.17, 0.46, 0.63].forEach((em, i) => grito(em, { ...AU, dura: 0.14, tom: [tom * (1.1 + i * 0.06), tom * (1.6 + i * 0.08), tom * (1.25 + i * 0.06)], volume: 0.62, forma: [0, 1, 0.8, 0] }));
    grito(0.95, { ...AU, dura: 0.85, tom: [tom * 1.1, tom * 1.7, tom * 2, tom * 1.95, tom * 1.5], boca1: [800, 480, 480, 600], boca2: [1300, 950, 950, 1100], treme: [6, 0.2], volume: 0.55 });
  },
});
const ARARA = { boca1: [1300, 1700, 1100], boca2: [2700, 3100, 2300], rouco: 0.5, treme: [55, 0.7], volume: 0.5 };
const SAPO = { boca1: [420, 800, 480], boca2: [1100, 1500, 950], rouco: 0.15, treme: [27, 0.9], volume: 0.8 };
const JACARE = { boca1: [320, 560, 420, 300], boca2: [850, 1050, 800, 650], rouco: 0.3, treme: [17, 0.75], volume: 0.9 };
const VOZES = {
  azul: cachorro(300), // Luke
  turquesa: cachorro(350), // Bob
  branco: cachorro(410), // Lua
  amarelo: cachorro(460), // Flora
  cinza: cachorro(520), // Billy
  laranja: cachorro(600), // Estela
  vermelho: { // Arara: "arrá, arrá, arráá"
    triste(grito) { for (const [em, dura, cai] of [[0, 0.26, 1], [0.38, 0.26, 0.92], [0.78, 0.85, 0.84]]) grito(em, { ...ARARA, dura, tom: [620 * cai, 900 * cai, 760 * cai, 480 * cai] }); },
    feliz(grito) { [0, 0.2, 0.4, 0.6, 0.85].forEach((em, i) => grito(em, { ...ARARA, dura: i === 4 ? 0.6 : 0.15, tom: [700 + i * 60, 1050 + i * 80, 950 + i * 80] })); },
  },
  roxo: { // Sapo: "croac"
    triste(grito) { for (const [em, dura, cai] of [[0, 0.34, 1], [0.48, 0.34, 0.92], [0.98, 0.95, 0.82]]) grito(em, { ...SAPO, dura, tom: [150 * cai, 185 * cai, 120 * cai] }); },
    feliz(grito) { [0, 0.2, 0.5, 0.7, 1, 1.2].forEach((em, i) => grito(em, { ...SAPO, dura: 0.17, tom: i % 2 ? [230, 330] : [180, 220], treme: [38, 0.85] })); },
  },
  verde: { // Jacaré: ronco e fungadas; na festa, ronco que sobe e a boca batendo
    triste(grito) {
      grito(0, { ...JACARE, dura: 1.15, tom: [85, 115, 95, 62] });
      for (const em of [1.3, 1.62]) grito(em, { dura: 0.22, tom: [240, 330], boca1: [1400, 2300], boca2: [2600, 3600], onda: 'sine', rouco: 0.9, volume: 0.22, forma: [0, 0.6, 1, 0] });
    },
    feliz(grito) {
      grito(0, { ...JACARE, dura: 0.8, tom: [90, 130, 190], boca1: [350, 600, 850], boca2: [900, 1200, 1600], treme: [24, 0.7] });
      for (const em of [0.92, 1.08, 1.24, 1.5]) grito(em, { dura: 0.06, tom: [420, 160], boca1: [1500, 700], boca2: [2600, 1600], rouco: 2, volume: 0.6, forma: [0.6, 1, 0.3, 0] });
    },
  },
};
// jeito: 'triste' ou 'feliz'.
export function fazerVoz(ctx, cor, jeito, t = ctx.currentTime + 0.02) { VOZES[cor]?.[jeito]((em, som) => grito(ctx, ctx.destination, t + em, som)); }
