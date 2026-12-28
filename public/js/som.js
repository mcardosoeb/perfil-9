// Bichos, água, sino, fogos, palmas e tambor são gravações reais (public/sons, com os créditos). Os avisos curtos são feitos na hora.
import { guardar, ler } from './ui.js';
let ctx;
export let ligado = ler('som') !== 'nao';
export function alternarSom() { ligado = !ligado; guardar('som', ligado ? 'sim' : 'nao'); if (ligado) tocar('pista'); }
const NOTAS = {
  pista: [[520, 0, 0.08], [780, 0.07, 0.1]],
  acertou: [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.24]],
  buzina: [[392, 0, 0.16], [392, 0.24, 0.34]],
  clarim: [[392, 0, 0.14], [523, 0.13, 0.14], [659, 0.26, 0.14], [784, 0.39, 0.4]],
  tempo: [[880, 0, 0.12], [880, 0.18, 0.12], [880, 0.36, 0.25]],
  fim: [[523, 0, 0.14], [659, 0.13, 0.14], [784, 0.26, 0.14], [1047, 0.39, 0.5]],
};
const podeTocar = () => ligado && navigator.userActivation?.hasBeenActive !== false;
function abrirSom() {
  ctx ??= new AudioContext();
  if (ctx.state !== 'running') ctx.resume();
  return ctx;
}
const BICHOS = ['vermelho', 'azul', 'branco', 'amarelo', 'turquesa', 'cinza', 'laranja', 'marinho', 'roxo', 'verde'];
const GRAVACOES = [...BICHOS.flatMap((b) => [`${b}-triste`, `${b}-feliz`]), 'agua', 'mergulho', 'sino', 'fogos', 'palmas', 'tambor'];
const prontas = new Map();
function carregar(nome) {
  if (!prontas.has(nome)) prontas.set(nome, fetch(new URL(`../sons/${nome}.mp3`, import.meta.url)).then((r) => {
    if (!r.ok) throw new Error(r.status);
    return r.arrayBuffer();
  }).then((b) => ctx.decodeAudioData(b)).catch(() => { prontas.delete(nome); return null; }));
  return prontas.get(nome);
}
// Toca uma gravação e devolve como parar. Se ela demorar a chegar da internet, não toca fora de hora.
export function gravacao(nome, { volume = 0.8, espera = 0, tom = 1 } = {}) {
  if (!podeTocar()) return () => {};
  let fonte = null, cancelada = false;
  try {
    abrirSom();
    const hora = ctx.currentTime + espera;
    carregar(nome).then((som) => {
      if (!som || cancelada || !ligado || ctx.currentTime > hora + 1.5) return;
      const g = ctx.createGain();
      g.gain.value = volume;
      fonte = ctx.createBufferSource();
      fonte.buffer = som;
      fonte.playbackRate.value = tom;
      fonte.connect(g).connect(ctx.destination);
      fonte.start(Math.max(hora, ctx.currentTime));
    });
  } catch { /* aparelho sem áudio */ }
  return () => { cancelada = true; try { fonte?.stop(); } catch { /* ainda não tocava */ } };
}
export const preparar = (...nomes) => { if (ctx) nomes.forEach(carregar); };
// Som de fundo que se repete sem emenda. laco: segundos de uma volta; o arquivo tem um pouco mais, igual ao começo. Devolve como parar, ou null se ainda não pode tocar.
export function ambiente(nome, laco, volume) {
  if (!podeTocar()) return null;
  let fonte = null, parado = false, g = null;
  try {
    abrirSom();
    carregar(nome).then((som) => {
      if (!som || parado) return;
      g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + 2);
      fonte = Object.assign(ctx.createBufferSource(), { buffer: som, loop: true, loopStart: 0.1, loopEnd: 0.1 + laco });
      fonte.connect(g).connect(ctx.destination);
      fonte.start(0, 0.1);
    });
  } catch { return null; }
  return () => {
    parado = true;
    if (!fonte) return;
    g.gain.cancelScheduledValues(ctx.currentTime);
    g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4);
    fonte.stop(ctx.currentTime + 2);
  };
}
// "Tum-tum" grave, uma vez.
export function coracao(volume) {
  if (!podeTocar()) return;
  try {
    abrirSom();
    for (const [em, forca] of [[0, 1], [0.17, 0.7]]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + 0.02 + em;
      o.frequency.setValueAtTime(110, t);
      o.frequency.exponentialRampToValueAtTime(48, t + 0.13);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(volume * forca, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.22);
    }
  } catch { /* aparelho sem áudio */ }
}

// O iPad só libera som e fala depois de um toque na tela.
export function destravarSom() {
  try {
    abrirSom();
    GRAVACOES.forEach(carregar);
    speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(' '), { volume: 0 }));
  } catch { /* aparelho sem áudio ou sem fala */ }
}

export function tocar(nome) {
  if (!podeTocar()) return;
  try {
    abrirSom();
    for (const [f, em, dura] of NOTAS[nome]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + em;
      o.type = 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + dura + 0.02);
    }
  } catch { /* aparelho sem áudio */ }
}

export const chorar = (cor, espera = 0) => gravacao(`${cor}-triste`, { espera });

// Fala a frase e, no fim dela, o bicho comemora. Sem voz no aparelho, só comemora.
let festa = 0;
export function comemorar(cor, frase, espera = 0.5) {
  if (!podeTocar()) return;
  const esta = ++festa;
  let feita = false;
  const bicho = () => {
    if (feita || esta !== festa) return;
    feita = true;
    gravacao(`${cor}-feliz`);
  };
  setTimeout(() => {
    if (esta !== festa) return;
    try {
      const vozes = speechSynthesis.getVoices(), voz = vozes.find((v) => /^pt[-_]BR/i.test(v.lang)) ?? vozes.find((v) => /^pt/i.test(v.lang));
      if (vozes.length && !voz) return bicho(); // só vozes de outra língua: melhor não falar
      const fala = Object.assign(new SpeechSynthesisUtterance(frase), { lang: 'pt-BR', rate: 1.05, pitch: 1.15, onend: bicho, onerror: bicho });
      if (voz) fala.voice = voz;
      speechSynthesis.cancel();
      speechSynthesis.speak(fala);
      setTimeout(bicho, 2500); // há aparelhos que não avisam o fim da fala
    } catch { bicho(); }
  }, espera * 1000);
}
