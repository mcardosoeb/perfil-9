// Bichos, água, sino, fogos, palmas e tambor são gravações reais (public/sons, com os créditos). Os avisos curtos são feitos na hora.
import { FALAS } from './narracao.js';
import { guardar, ler } from './ui.js';
let ctx;
export let ligado = ler('som') !== 'nao';
export function alternarSom() { ligado = !ligado; guardar('som', ligado ? 'sim' : 'nao'); if (ligado) tocar('pista'); cuidarDaMusica(); }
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
// Toca uma gravação e devolve como parar. Se ela demorar a chegar da internet, não toca fora de hora. `aoFim` vem no fim dela, ou logo que se sabe que ela não vai tocar.
export function gravacao(nome, { volume = 0.8, espera = 0, tom = 1, aoFim } = {}) {
  if (!podeTocar()) return () => {};
  // Com a narração ligada, os bichos não choram nem comemoram em voz alta: ele achou poluído.
  if (politicaLigada() && /-(triste|feliz)$/.test(nome)) { aoFim?.(); return () => {}; }
  let fonte = null, cancelada = false;
  try {
    abrirSom();
    const hora = ctx.currentTime + espera;
    carregar(nome).then((som) => {
      if (cancelada) return;
      if (!som || !ligado || ctx.currentTime > hora + 1.5) { aoFim?.(); return; }
      const g = ctx.createGain();
      g.gain.value = volume;
      fonte = ctx.createBufferSource();
      fonte.buffer = som;
      fonte.playbackRate.value = tom;
      fonte.connect(g).connect(ctx.destination);
      if (aoFim) fonte.onended = () => { if (!cancelada) aoFim(); };
      fonte.start(Math.max(hora, ctx.currentTime));
      if (!nome.startsWith('trovao')) abaixarMusica(som.duration, espera);
    });
  } catch { /* aparelho sem áudio */ }
  return () => { cancelada = true; try { fonte?.stop(); } catch { /* ainda não tocava */ } };
}
export const preparar = (...nomes) => { if (ctx) nomes.forEach(carregar); };
// "Tum-tum" grave, uma vez.
export function coracao(volume) {
  if (!podeTocar()) return;
  try {
    abrirSom();
    abaixarMusica(1.2);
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
    if (politicaLigada()) prepararNarracao();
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
      abaixarMusica(3);
      speechSynthesis.speak(fala);
      setTimeout(bicho, 2500); // há aparelhos que não avisam o fim da fala
    } catch { bicho(); }
  }, espera * 1000);
}

// Narração política: começa desligada e se desliga sozinha depois de 12 horas, para não tocar por engano com outras visitas.
const DURA_POLITICA = 12 * 3600_000;
let politicaDesde = Number(ler('politica')) || 0;
export const politicaLigada = () => Date.now() - politicaDesde < DURA_POLITICA;
export function escolherPolitica(sim) {
  politicaDesde = sim ? Date.now() : 0;
  guardar('politica', sim ? politicaDesde : null);
  if (!sim) return;
  if (!ligado) alternarSom();
  try { abrirSom(); prepararNarracao(); } catch { /* aparelho sem áudio */ }
}
const prepararNarracao = () => new Set(Object.values(FALAS).flat()).forEach((f) => carregar(`narracao/${f}`));

// Música de fundo, só no tabuleiro. `dura` é o tamanho exato da volta: o arquivo tem 0,25 s de sobra em cada ponta, para a emenda não falhar.
export const MUSICAS = {
  coelho: { nome: 'Pulo do coelho', dura: 38.4 },
  'ceu-azul': { nome: 'Céu azul', dura: 92.16 },
  vila: { nome: 'Vila tranquila', dura: 258.09 },
  amazonas: { nome: 'Tema do Amazonas', dura: 56.046875 },
};
const SOBRA = 0.25, VOLUME = 0.12, BAIXO = 0.04; // ao fundo: ele achou 0,35 alto demais
export let musica = ler('musica') ?? 'coelho';
if (musica !== 'nenhuma' && !MUSICAS[musica]) musica = 'coelho';
let noTabuleiro = false, tocando = null, ganho = null, baixaAte = 0, subir = 0;
export function escolherMusica(qual) {
  musica = qual;
  guardar('musica', qual);
  if (qual !== 'nenhuma' && !ligado) alternarSom();
  cuidarDaMusica();
}
export function musicaNoTabuleiro(sim) { noTabuleiro = sim; cuidarDaMusica(); }
// Liga, troca ou para a música, conforme a escolha, o botão de som e a tela à vista. Pode ser chamada quantas vezes for.
export function cuidarDaMusica() {
  const qual = noTabuleiro && ligado && !document.hidden && MUSICAS[musica] ? musica : null;
  if (qual && !podeTocar()) return; // espera o primeiro toque
  try {
    if (qual) abrirSom();
    if (tocando?.qual === qual || !tocando && !qual) return;
    try { tocando?.fonte?.stop(); } catch { /* ainda não tocava */ }
    tocando = null;
    if (!qual) return;
    const esta = tocando = { qual };
    if (!ganho) { ganho = ctx.createGain(); ganho.gain.value = VOLUME; ganho.connect(ctx.destination); }
    // Não fica guardada como os outros sons: aberta na memória, uma música é grande.
    fetch(new URL(`../sons/musica/${qual}.mp3`, import.meta.url)).then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.arrayBuffer();
    }).then((b) => (tocando === esta ? ctx.decodeAudioData(b) : null)).then((som) => {
      if (!som || tocando !== esta) return;
      const f = esta.fonte = ctx.createBufferSource();
      f.buffer = som;
      f.loop = true;
      f.loopStart = SOBRA;
      f.loopEnd = SOBRA + MUSICAS[qual].dura;
      f.connect(ganho);
      f.start(0, SOBRA);
    }).catch(() => { if (tocando === esta) tocando = null; }); // o próximo toque tenta de novo
  } catch { /* aparelho sem áudio */ }
}
// A música abaixa enquanto um bicho, a voz ou o suspense aparece, e volta depois.
function abaixarMusica(segundos, espera = 0) {
  if (!ganho) return;
  if (espera) { setTimeout(abaixarMusica, espera * 1000, segundos); return; }
  baixaAte = Math.max(baixaAte, Date.now() + segundos * 1000);
  ganho.gain.setTargetAtTime(BAIXO, ctx.currentTime, 0.08);
  clearTimeout(subir);
  subir = setTimeout(() => ganho.gain.setTargetAtTime(VOLUME, ctx.currentTime, 0.4), baixaAte - Date.now());
}
document.addEventListener('visibilitychange', cuidarDaMusica);
