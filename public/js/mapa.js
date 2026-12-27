// O tabuleiro: uma estrada vista de cima, desenhada para caber no espaço que houver.
import { carro } from './ui.js';

const LARGURA = 1000, ALTURA_MINIMA = 560;
const DESENHOS = {
  posto: '<path d="M-7 9V-8h9V9M-9 9H4M2 -2h3q2 0 2 2v4q0 2 2 2t2-2v-7l-3-3M-4 -5h3" />',
  buraco: '<path fill="#101214" d="M-13 0q1-7 7-6 4-4 9-1 8-1 9 5 1 6-6 6-4 4-9 1-9 1-10-5Z"/>',
  farol: '<path d="M-9 -7q9 0 9 7t-9 7q-3-7 0-14ZM4 -5l6-2M4 0h7M4 5l6 2"/>',
  carona: '<path d="M-6 9v-9h3l3-8q4 0 3 4l-1 4h5q3 0 2 3l-2 5q-1 2-3 2h-7M-9 0v9"/>',
};

function sorteador(semente) { return () => (semente = (semente * 16807) % 2147483647) / 2147483647; }

function tracar(L, H) {
  const linhas = Math.max(3, Math.round((H - 20) / 172));
  const vao = (H - 128) / (linhas - 1), raio = vao / 2;
  const x0 = 56 + raio, x1 = L - 56 - raio;
  const pts = [];
  for (let l = 0; l < linhas; l++) {
    const y = H - 64 - l * vao, ida = l % 2 === 0;
    const a = l === 0 ? 62 : x0, b = l === linhas - 1 ? 62 : x0;
    const ini = ida ? a : x1, fim = ida ? (l === linhas - 1 ? L - 62 : x1) : b;
    for (let i = 0; i <= 160; i++) {
      const t = i / 160;
      pts.push([ini + (fim - ini) * t, y + Math.sin(t * Math.PI * 2) * Math.sin(t * Math.PI) * 15 * (l % 2 ? 1 : -1)]);
    }
    if (l < linhas - 1) for (let i = 1; i < 60; i++) {
      const g = (i / 60) * Math.PI;
      pts.push([(ida ? x1 : x0) + Math.sin(g) * raio * (ida ? 1 : -1), y - raio + Math.cos(g) * raio]);
    }
  }
  const soma = [0];
  for (let i = 1; i < pts.length; i++) soma.push(soma[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = soma.at(-1);
  function em(d) {
    d = Math.min(Math.max(d, 0), total);
    let a = 0, b = soma.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; soma[m] <= d ? (a = m) : (b = m); }
    const t = (d - soma[a]) / (soma[b] - soma[a] || 1);
    const [p, q] = [pts[a], pts[b]];
    return { x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t, ang: Math.atan2(q[1] - p[1], q[0] - p[0]) };
  }
  const trecho = (d0, d1) => {
    let s = '';
    for (let i = 0; i <= 12; i++) { const p = em(d0 + ((d1 - d0) * i) / 12); s += `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }
    return s;
  };
  return { pts, total, em, trecho, inteiro: pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('') };
}

function paisagem(L, H, pts) {
  const r = sorteador(4177);
  let campos = '', altos = '';
  for (let i = 0; i < 16; i++) {
    campos += `<rect class="campo c${i % 3}" x="${(r() * L - 90).toFixed()}" y="${(r() * H - 60).toFixed()}" width="${(150 + r() * 190).toFixed()}" height="${(100 + r() * 130).toFixed()}" rx="10" transform="rotate(${(r() * 16 - 8).toFixed(1)} ${L / 2} ${H / 2})"/>`;
  }
  const postos = [];
  for (let i = 0; i < 900 && postos.length < 62; i++) {
    const x = r() * L, y = r() * H, casa = postos.length % 11 === 5, folga = casa ? 70 : 54;
    if (pts.some((p) => Math.hypot(p[0] - x, p[1] - y) < folga) || postos.some((p) => Math.hypot(p[0] - x, p[1] - y) < (casa ? 46 : 27))) continue;
    postos.push([x, y]);
    const s = 9 + r() * 8;
    altos += casa
      ? `<g transform="translate(${x.toFixed()} ${y.toFixed()}) rotate(${(r() * 90).toFixed()})"><rect class="sombra" x="-14" y="-9" width="34" height="26" rx="2"/><rect class="telhado" x="-17" y="-13" width="34" height="26" rx="2"/><path class="cumeeira" d="M-17 0h34"/></g>`
      : `<g transform="translate(${x.toFixed()} ${y.toFixed()})"><circle class="sombra" cx="3" cy="4" r="${s.toFixed(1)}"/><circle class="copa" r="${s.toFixed(1)}"/><circle class="luz" cx="-${(s * 0.25).toFixed(1)}" cy="-${(s * 0.25).toFixed(1)}" r="${(s * 0.55).toFixed(1)}"/></g>`;
  }
  return campos + '\u0000' + altos;
}

export function criarMapa(caixa) {
  caixa.innerHTML = '<svg class="mapa" role="img" aria-label="Tabuleiro"></svg>';
  const svg = caixa.firstChild;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const carros = new Map(); // id -> { g, p, lat, lon, esc, alvo }
  let via, passo, config, fila = [], quadro = 0, antes = 0, aoParar = null;

  const dist = (p) => 44 + p * passo;

  function pintar() {
    if (!config) return;
    const { width, height } = caixa.getBoundingClientRect();
    if (!width || !height) return;
    // Espaço muito largo: a estrada alarga em vez de sobrar borda.
    const L = Math.round(Math.max(LARGURA, (ALTURA_MINIMA * width) / height));
    const H = Math.round(Math.min(1400, (L * height) / width));
    via = tracar(L, H);
    passo = (via.total - 88) / config.casas;
    const [campos, altos] = paisagem(L, H, via.pts).split('\u0000');
    let chao = '', riscos = '', marcas = '';
    for (let n = 1; n <= config.casas; n++) {
      const d = dist(n), p = via.em(d), corte = via.em(d - passo / 2);
      const nx = -Math.sin(corte.ang) * 34, ny = Math.cos(corte.ang) * 34;
      riscos += `M${(corte.x + nx).toFixed(1)} ${(corte.y + ny).toFixed(1)}L${(corte.x - nx).toFixed(1)} ${(corte.y - ny).toFixed(1)}`;
      const tipo = config.especiais[n];
      if (tipo) {
        chao += `<path class="casa ${tipo}" d="${via.trecho(d - passo / 2, d + passo / 2)}"/>`;
        marcas += `<g class="marca ${tipo}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(1.35)">${DESENHOS[tipo]}</g>`;
      } else if (n < config.casas) {
        marcas += `<text x="${p.x.toFixed(1)}" y="${(p.y + 6.5).toFixed(1)}" class="numero">${n}</text>`;
      }
    }
    const xadrez = (d) => {
      let s = '';
      for (let i = 0; i < 2; i++) for (let k = 0; k < 6; k++) {
        const p = via.em(d + i * 11);
        const g = (p.ang * 180) / Math.PI;
        s += `<rect x="0" y="${-34 + k * 11.3}" width="11" height="11.3" fill="${(i + k) % 2 ? '#fff' : '#16181b'}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${g.toFixed(1)})"/>`;
      }
      return s;
    };
    svg.setAttribute('viewBox', `0 0 ${L} ${H}`);
    svg.innerHTML = `<rect class="terra" width="${L}" height="${H}"/>${campos}
      <path class="acostamento" d="${via.inteiro}"/><path class="faixa" d="${via.inteiro}"/><path class="asfalto" d="${via.inteiro}"/>
      ${chao}<path class="riscos" d="${riscos}"/>${marcas}${xadrez(dist(0) + passo / 2 - 24)}${xadrez(dist(config.casas) - passo / 2)}
      ${altos}<g class="carros"></g>`;
    const camada = svg.querySelector('.carros');
    for (const c of carros.values()) { camada.append(c.g); posicionar(c); }
  }

  function posicionar(c) {
    if (!via) return;
    const p = via.em(dist(c.p) + c.lon);
    const x = p.x - Math.sin(p.ang) * c.lat, y = p.y + Math.cos(p.ang) * c.lat, g = (p.ang * 180) / Math.PI;
    c.g.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${g.toFixed(2)}) scale(${c.esc.toFixed(3)})`);
    // A letra fica sempre em pé, mesmo com o carro virado.
    c.g.querySelector('.carro-letra').setAttribute('transform', `rotate(${(-g).toFixed(2)} -4 0)`);
  }

  // Reparte a faixa entre os carros que vão parar na mesma casa.
  function arrumar() {
    const casas = new Map();
    for (const c of carros.values()) casas.set(c.destino, [...(casas.get(c.destino) ?? []), c]);
    for (const grupo of casas.values()) {
      const n = grupo.length, faixas = n === 1 ? 1 : n <= 4 ? 2 : 4;
      grupo.forEach((c, i) => {
        const colunas = Math.ceil(n / faixas);
        c.alvo = {
          lat: (i % faixas - (faixas - 1) / 2) * (faixas === 4 ? 17 : 32),
          lon: (Math.floor(i / faixas) - (colunas - 1) / 2) * (faixas === 4 ? -30 : -44),
          esc: faixas === 4 ? 0.68 : n > 2 ? 0.95 : n === 2 ? 1.15 : 1.35,
        };
      });
    }
  }

  function andar(agora) {
    const dt = Math.min(0.05, (agora - antes) / 1000 || 0.016);
    antes = agora;
    let mexeu = false;
    const passoAtual = fila[0];
    if (passoAtual) {
      const c = carros.get(passoAtual.id), falta = passoAtual.ate - c.p, v = 6.5 * dt;
      if (Math.abs(falta) <= v) { c.p = passoAtual.ate; fila.shift(); } else c.p += Math.sign(falta) * v;
      mexeu = true;
    }
    for (const c of carros.values()) {
      for (const k of ['lat', 'lon', 'esc']) {
        const f = c.alvo[k] - c[k];
        if (Math.abs(f) > 0.01) { c[k] += f * Math.min(1, dt * 8); mexeu = true; } else c[k] = c.alvo[k];
      }
      posicionar(c);
    }
    if (!fila.length && aoParar) { const f = aoParar; aoParar = null; f(); }
    quadro = mexeu ? requestAnimationFrame(andar) : 0;
  }

  const olho = new ResizeObserver(() => pintar());
  olho.observe(caixa);

  return {
    atualizar(e, movimentos, pronto) {
      const nova = JSON.stringify([e.config.casas, e.especiais]);
      if (nova !== config?.chave) { config = { chave: nova, casas: e.config.casas, especiais: e.especiais }; pintar(); }
      for (const [id, c] of carros) if (!e.jogadores.some((j) => j.id === id)) { c.g.remove(); carros.delete(id); }
      let novos = false;
      for (const j of e.jogadores) {
        let c = carros.get(j.id);
        if (!c) {
          const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          g.classList.add('carro');
          g.innerHTML = `<path class="feixe" d="M20 -7L92 -30V30L20 7Z"/>${carro(j.cor, j.nome[0]?.toUpperCase())}`;
          c = { g, p: movimentos?.find((m) => m.id === j.id)?.de ?? j.pos, lat: 0, lon: 0, esc: 1 };
          carros.set(j.id, c);
          svg.querySelector('.carros')?.append(g);
          novos = true;
        }
        c.destino = j.pos;
        c.g.classList.toggle('da-vez', ['pistas'].includes(e.fase) && e.jogadores[e.vez]?.id === j.id);
      }
      arrumar();
      if (novos) for (const c of carros.values()) Object.assign(c, c.alvo);
      fila = [];
      if (movimentos) for (const m of movimentos) {
        fila.push({ id: m.id, ate: m.para });
        if (m.final !== m.para) fila.push({ id: m.id, ate: m.final });
      }
      for (const j of e.jogadores) if (!fila.some((f) => f.id === j.id) && carros.get(j.id).p !== j.pos) fila.push({ id: j.id, ate: j.pos });
      aoParar = pronto ?? null;
      // Partida nova: os carros já aparecem na largada, sem voltar de ré pela estrada.
      if (calmo.matches || e.fase === 'cadastro') {
        for (const c of carros.values()) Object.assign(c, c.alvo, { p: c.destino });
        fila = [];
      }
      antes = performance.now();
      if (!quadro) quadro = requestAnimationFrame(andar);
    },
    fechar() { olho.disconnect(); cancelAnimationFrame(quadro); },
  };
}
