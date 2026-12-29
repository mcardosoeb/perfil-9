// Gravações curtas, já decodificadas, para o som sair junto com o toque.
const NOMES = ['tecla', 'botao', 'tique', 'tempo', 'sobe'];
const prontos = new Map();
let ctx = null, carregou = false, ligado = true;
// No iPhone, sem isto, a chave de modo silencioso cala o jogo (webkit.org/b/237322).
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* aparelho sem esse ajuste */ }

export function ligarSom(sim) { ligado = sim; }

function preparar() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
  try { ctx = new AudioContext(); } catch { return; }
  if (carregou) return;
  carregou = true;
  for (const n of NOMES) {
    fetch(new URL(`sons/${n}.mp3`, import.meta.url)).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((s) => prontos.set(n, s)).catch(() => { /* joga sem esse som */ });
  }
}
// O navegador só libera o áudio depois de um toque.
for (const ev of ['pointerdown', 'pointerup', 'keydown']) addEventListener(ev, preparar, { capture: true });

// Ao voltar de outro aplicativo, o iPhone pode deixar o áudio mudo mesmo dizendo que está ligado (webkit.org/b/263627): o próximo toque abre um novo.
document.addEventListener('visibilitychange', () => { if (document.hidden && ctx && carregados()) { ctx.close().catch(() => {}); ctx = null; } });
const carregados = () => prontos.size === NOMES.length;

export function tocar(nome, { volume = 1, tom = 1, em = 0 } = {}) {
  if (!ligado || !ctx || !prontos.has(nome)) return;
  const fonte = ctx.createBufferSource(), ganho = ctx.createGain();
  fonte.buffer = prontos.get(nome);
  fonte.playbackRate.value = tom;
  ganho.gain.value = volume;
  fonte.connect(ganho).connect(ctx.destination);
  fonte.start(ctx.currentTime + em);
}
