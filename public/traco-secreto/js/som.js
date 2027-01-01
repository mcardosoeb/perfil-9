// Só gravações reais (public/traco-secreto/sons, com os créditos). Nada é sintetizado.
const NOMES = ['grafite', 'rasgo', 'spray', 'amassa', 'cesto', 'carimbo', 'sineta', 'relogio', 'palmas', 'pincel'];

export function criarSom(ligado = true, nomes = NOMES) {
  const prontas = new Map(), voltas = new Map();
  let ctx = null;
  try { ctx = new AudioContext(); } catch { /* aparelho sem áudio */ }
  const carregar = (nome) => {
    if (!prontas.has(nome)) prontas.set(nome, fetch(new URL(`../sons/${nome}.mp3`, import.meta.url)).then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.arrayBuffer();
    }).then((b) => ctx.decodeAudioData(b)).catch(() => { prontas.delete(nome); return null; }));
    return prontas.get(nome);
  };
  const pode = () => ligado && ctx?.state === 'running';
  function criar(som, volume, volta) {
    const fonte = ctx.createBufferSource(), ganho = ctx.createGain();
    fonte.buffer = som;
    fonte.loop = volta;
    ganho.gain.value = volume;
    fonte.connect(ganho).connect(ctx.destination);
    return { fonte, ganho };
  }
  if (ctx && ligado) nomes.forEach(carregar);
  return {
    get mudo() { return ctx?.state !== 'running'; },
    get ligado() { return ligado; },
    ligar(v) { ligado = v; if (v && ctx) { ctx.resume(); nomes.forEach(carregar); } else this.pararTudo(); },
    // O navegador só libera o som depois de um toque nesta página ou na anterior do mesmo site.
    destravar() { return ctx?.resume().catch(() => { /* a tela fechou antes */ }); },
    tocar(nome, { volume = 0.8, espera = 0 } = {}) {
      if (!pode()) return;
      const hora = ctx.currentTime + espera;
      carregar(nome).then((som) => {
        if (som && pode() && ctx.currentTime < hora + 1) criar(som, volume, false).fonte.start(Math.max(hora, ctx.currentTime));
      });
    },
    // Som contínuo: chamar de novo prolonga; para sozinho depois de `por` ms.
    manter(nome, por, volume = 0.6) {
      if (!pode()) return;
      const atual = voltas.get(nome);
      if (atual) { clearTimeout(atual.fim); atual.fim = setTimeout(() => this.parar(nome), por); return; }
      const volta = { fim: setTimeout(() => this.parar(nome), por), no: null };
      voltas.set(nome, volta);
      carregar(nome).then((som) => {
        if (!som || voltas.get(nome) !== volta) return;
        volta.no = criar(som, volume, true);
        volta.no.fonte.start();
      });
    },
    parar(nome) {
      const v = voltas.get(nome);
      if (!v) return;
      voltas.delete(nome);
      clearTimeout(v.fim);
      if (v.no) { v.no.ganho.gain.setTargetAtTime(0, ctx.currentTime, 0.04); v.no.fonte.stop(ctx.currentTime + 0.2); }
    },
    pararTudo() { for (const nome of [...voltas.keys()]) this.parar(nome); },
    fechar() { this.pararTudo(); ctx?.close(); },
  };
}
