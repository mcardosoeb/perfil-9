// Os mesmos sons gravados dos outros jogos do site (créditos em /sons, /stop e /traco-secreto).
const ONDE = {
  palmas: '/sons/palmas.mp3', tambor: '/sons/tambor.mp3', fogos: '/sons/fogos.mp3', mergulho: '/sons/mergulho.mp3', agua: '/sons/agua.mp3', trovao: '/sons/trovao-perto.mp3', sino: '/sons/sino.mp3',
  sineta: '/traco-secreto/sons/sineta.mp3', carimbo: '/traco-secreto/sons/carimbo.mp3', rasgo: '/traco-secreto/sons/rasgo.mp3', papel: '/traco-secreto/sons/amassa.mp3', cesto: '/traco-secreto/sons/cesto.mp3',
  tique: '/stop/sons/tique.mp3', tecla: '/stop/sons/tecla.mp3', botao: '/stop/sons/botao.mp3', tempo: '/stop/sons/tempo.mp3', sobe: '/stop/sons/sobe.mp3',
};
const prontos = new Map();
let ctx = null, continuo = null;
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* sem esse ajuste */ }

export function audio() {
  if (!ctx) { try { ctx = new AudioContext(); } catch { return null; } }
  if (ctx.state !== 'running') ctx.resume();
  return ctx;
}
export function carregar(nomes) {
  for (const n of nomes) {
    if (prontos.has(n)) continue;
    prontos.set(n, null);
    fetch(ONDE[n] ?? `/sons/${n}.mp3`).then((r) => r.arrayBuffer()).then((b) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(b)).then((s) => prontos.set(n, s)).catch(() => { /* joga sem esse som */ });
  }
}
for (const ev of ['pointerdown', 'pointerup', 'keydown']) addEventListener(ev, audio, { capture: true });
document.addEventListener('visibilitychange', () => { if (document.hidden && ctx) { calar(); ctx.close().catch(() => {}); ctx = null; } });

export function tocar(nome, { volume = 1, tom = 1, repetir = false } = {}) {
  const som = prontos.get(nome);
  if (!som || ctx?.state !== 'running') return null;
  const fonte = ctx.createBufferSource(), ganho = ctx.createGain();
  fonte.buffer = som; fonte.playbackRate.value = tom; fonte.loop = repetir;
  ganho.gain.value = volume;
  fonte.connect(ganho).connect(ctx.destination);
  fonte.start();
  return fonte;
}
export function continuar(nome, opcoes) { calar(); continuo = tocar(nome, { ...opcoes, repetir: true }); }
export function calar() { try { continuo?.stop(); } catch { /* já parou */ } continuo = null; }
export const bichoFeliz = (cor, v = 0.8) => tocar(`${cor}-feliz`, { volume: v });
export const bichoTriste = (cor, v = 0.8) => tocar(`${cor}-triste`, { volume: v });
