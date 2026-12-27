// Sons curtos feitos na hora, sem arquivos.
import { guardar, ler } from './ui.js';
let ctx;
export let ligado = ler('som') !== 'nao';
export function alternarSom() { ligado = !ligado; guardar('som', ligado ? 'sim' : 'nao'); if (ligado) tocar('pista'); }
const NOTAS = {
  pista: [[520, 0, 0.08], [780, 0.07, 0.1]],
  errou: [[210, 0, 0.16], [160, 0.14, 0.22]],
  acertou: [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.24]],
  tempo: [[880, 0, 0.12], [880, 0.18, 0.12], [880, 0.36, 0.25]],
  fim: [[523, 0, 0.14], [659, 0.13, 0.14], [784, 0.26, 0.14], [1047, 0.39, 0.5]],
};
export function tocar(nome) {
  if (!ligado || !navigator.userActivation?.hasBeenActive) return;
  try {
    ctx ??= new AudioContext();
    ctx.resume();
    for (const [f, em, dura] of NOTAS[nome]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + em;
      o.type = nome === 'errou' ? 'sawtooth' : 'triangle';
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
