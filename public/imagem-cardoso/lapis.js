// O dedo na folha, para as rodadas de desenho. A folha e as cores são as do Traço Secreto.
import { CORES, criarFolha } from '../traco-secreto/js/folha.js';

const LOTE = 30, PASSO = 4; // ms entre envios; distância mínima entre pontos, em 1000
export { criarFolha };
export const ferramentas = `<div class="ferramentas"><div class="cores">${Object.entries(CORES).map(([n, [nome, cor]]) => `<button data-c="${n}" aria-label="${nome}"><i style="background:${cor}"></i></button>`).join('')}</div>
  <div class="pontas"><button data-g="0" aria-label="Traço fino"><i class="fino"></i></button><button data-g="1" aria-label="Traço grosso"><i class="grosso"></i></button><button data-apagar aria-label="Desfazer o último traço"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6L4 11l5 5M4 11h10a5.500 5.500 0 0 1 0 8h-3"/></svg></button></div></div>`;

export function criarLapis(raiz, { numero, mandar, aoRiscar }) {
  const canvas = raiz.querySelector('canvas'), area = canvas.parentNode, barra = raiz.querySelector('.ferramentas');
  // A folha é o maior quadrado que cabe, e acompanha o aparelho quando ele gira.
  const medir = () => { const lado = Math.floor(Math.min(area.clientWidth, area.clientHeight)); canvas.style.width = canvas.style.height = `${lado}px`; return lado; };
  canvas.width = canvas.height = Math.min(1600, Math.max(900, Math.round(medir() * (window.devicePixelRatio || 1))));
  const olho = new ResizeObserver(medir);
  olho.observe(area);
  const folha = criarFolha(canvas, { cor: CORES[1][1], aoRiscar }), fila = [];
  let proximo = 1, atual = null, ritmo = null, dedo = null, c = 1, g = 0;
  const marcar = () => { for (const b of barra.querySelectorAll('[data-c], [data-g]')) b.setAttribute('aria-pressed', b.dataset.g ? Number(b.dataset.g) === g : Number(b.dataset.c) === c); };
  marcar();
  // Do ponto `o` em diante, em pedaços que cabem no limite do servidor.
  function enviar(t, o) {
    for (let k = o; k < t.p.length; k += 1000) if (!mandar({ t: 'traco', f: numero, i: t.i, c: t.c, g: t.g, o: k, p: t.p.slice(k, k + 1000) })) return false;
    return true;
  }
  const soltar = () => { if (atual && atual.ido < atual.t.p.length && enviar(atual.t, atual.ido)) atual.ido = atual.t.p.length; };
  function parar() { if (!atual) return; soltar(); clearInterval(ritmo); atual = dedo = null; }
  function apagar() {
    parar();
    const ultimo = folha.tracos[folha.tracos.length - 1];
    if (!ultimo) return;
    folha.receber({ t: 'desfazer', a: 0, i: ultimo.i });
    const m = { t: 'desfazer', f: numero, i: ultimo.i };
    if (!mandar(m)) fila.push(m);
  }
  const ponto = (ev) => { const r = canvas.getBoundingClientRect(), lim = (n) => Math.min(1000, Math.max(0, Math.round(n * 1000))); return [lim((ev.clientX - r.left) / r.width), lim((ev.clientY - r.top) / r.height)]; };
  canvas.addEventListener('pointerdown', (ev) => {
    if (dedo !== null) return;
    ev.preventDefault();
    dedo = ev.pointerId;
    try { canvas.setPointerCapture(dedo); } catch { /* toque que já acabou */ }
    const i = Math.max(proximo, ...folha.tracos.map((t) => t.i + 1));
    proximo = i + 1;
    folha.receber({ t: 'traco', a: 0, i, c, g, o: 0, p: ponto(ev) });
    atual = { t: folha.tracos[folha.tracos.length - 1], ido: 0 };
    soltar();
    ritmo = setInterval(soltar, LOTE);
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== dedo) return;
    const passos = ev.getCoalescedEvents?.() ?? [];
    for (const x of passos.length ? passos : [ev]) {
      const { p, i } = atual.t, [px, py] = ponto(x);
      if (Math.hypot(px - p[p.length - 2], py - p[p.length - 1]) >= PASSO) folha.receber({ t: 'traco', a: 0, i, o: p.length, p: [px, py] });
    }
  });
  for (const fim of ['pointerup', 'pointercancel']) canvas.addEventListener(fim, (ev) => { if (ev.pointerId === dedo) parar(); });
  barra.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if ('apagar' in b.dataset) return void apagar();
    if (b.dataset.g) g = Number(b.dataset.g); else c = Number(b.dataset.c);
    marcar();
  });
  return {
    numero,
    get tracos() { return folha.tracos; },
    // Depois de uma queda, os traços daqui valem: o servidor recebe o que faltou.
    receber(m) {
      if (m.t !== 'tudo' || m.f !== numero) return;
      const daqui = folha.tracos, apagados = new Set(fila.map((x) => x.i));
      folha.receber({ t: 'tudo', tracos: [...m.tracos.filter((t) => !apagados.has(t.i) && !daqui.some((d) => d.i === t.i)), ...daqui] });
      if (atual) atual.t = folha.tracos.find((t) => t.i === atual.t.i);
    },
    reenviar() {
      while (fila.length && mandar(fila[0])) fila.shift();
      for (const t of folha.tracos) if (enviar(t, 0) && atual?.t === t) atual.ido = t.p.length;
    },
    fechar() { olho.disconnect(); parar(); folha.fechar(); },
  };
}
