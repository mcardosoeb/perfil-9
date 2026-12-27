// Sons curtos feitos na hora, sem arquivos.
import { guardar, ler } from './ui.js';
import { fazerVoz } from './vozes.js';
let ctx;
export let ligado = ler('som') !== 'nao';
export function alternarSom() { ligado = !ligado; guardar('som', ligado ? 'sim' : 'nao'); if (ligado) tocar('pista'); }
const NOTAS = {
  pista: [[520, 0, 0.08], [780, 0.07, 0.1]],
  acertou: [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.24]],
  tempo: [[880, 0, 0.12], [880, 0.18, 0.12], [880, 0.36, 0.25]],
  fim: [[523, 0, 0.14], [659, 0.13, 0.14], [784, 0.26, 0.14], [1047, 0.39, 0.5]],
};
const podeTocar = () => ligado && navigator.userActivation?.hasBeenActive !== false;
function abrirSom() {
  ctx ??= new AudioContext();
  if (ctx.state !== 'running') ctx.resume();
  return ctx;
}
// O iPad só libera som e fala depois de um toque na tela.
export function destravarSom() {
  try {
    abrirSom();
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

export function chorar(cor, espera = 0) {
  if (!podeTocar()) return;
  try { fazerVoz(abrirSom(), cor, 'triste', ctx.currentTime + 0.02 + espera); } catch { /* aparelho sem áudio */ }
}

// Fala a frase e, no fim dela, o bicho comemora. Sem voz no aparelho, só comemora.
let festa = 0;
export function comemorar(cor, frase, espera = 0.5) {
  if (!podeTocar()) return;
  const esta = ++festa;
  let feita = false;
  const bicho = () => {
    if (feita || esta !== festa || !podeTocar()) return;
    feita = true;
    try { fazerVoz(abrirSom(), cor, 'feliz'); } catch { /* aparelho sem áudio */ }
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
