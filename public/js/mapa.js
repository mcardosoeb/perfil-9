// O tabuleiro: uma trilha colorida por dentro da floresta, desenhada para caber no espaço que houver.
import { animal, DESENHOS } from './ui.js';

const LARGURA = 1000, ALTURA_MINIMA = 560;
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

// Peças do cenário, com a base em 0,0. O tamanho vem de quem coloca.
const PECAS = {
  arvore: '<ellipse class="chao" cx="5" cy="1" rx="22" ry="7"/><path fill="#8a5a36" d="M-4 1L-3 -20H3L5 1Z"/><circle cx="0" cy="-34" r="20" fill="url(#copa)"/><circle cx="-13" cy="-25" r="12" fill="url(#copa)"/><circle cx="13" cy="-26" r="13" fill="url(#copa)"/><circle cx="-6" cy="-41" r="7" fill="#fff" opacity=".16"/>',
  pinheiro: '<ellipse class="chao" cx="5" cy="1" rx="18" ry="6"/><path fill="#7a4d2e" d="M-3 1V-10H3V1Z"/><path fill="url(#pinho)" d="M0 -62L13 -40H7L18 -24H9L21 -7Q0 -1 -21 -7L-9 -24H-18L-7 -40H-13Z"/><path fill="#fff" opacity=".13" d="M0 -62L-13 -40H-7L-18 -24H-9L-21 -7Q-14 -4 -6 -4Z"/>',
  palmeira: '<ellipse class="chao" cx="7" cy="1" rx="20" ry="6"/><path fill="none" stroke="#a9774a" stroke-width="6" stroke-linecap="round" d="M0 0Q-5 -22 4 -44"/><g fill="url(#pinho)"><path d="M4 -46Q-14 -62 -26 -42 -12 -50 4 -46Z"/><path d="M4 -46Q22 -64 34 -44 19 -51 4 -46Z"/><path d="M4 -46Q-10 -44 -16 -24 -5 -36 4 -46Z"/><path d="M4 -46Q19 -44 24 -25 14 -37 4 -46Z"/><path d="M4 -46Q0 -66 16 -70 12 -56 4 -46Z"/></g><circle cx="2" cy="-43" r="3.5" fill="#7c4a26"/><circle cx="8" cy="-42" r="3.5" fill="#8f5a30"/>',
  pedra: '<ellipse class="chao" cx="4" cy="1" rx="19" ry="5"/><path fill="url(#rocha)" d="M-17 0Q-19 -13 -7 -17 4 -22 12 -13 19 -8 16 0Z"/><path fill="#fff" opacity=".28" d="M-10 -11Q-4 -17 5 -15 -2 -12 -6 -7Z"/>',
  moita: '<ellipse class="chao" cx="3" cy="1" rx="21" ry="5"/><path fill="url(#copa)" d="M-20 0Q-24 -12 -13 -14 -9 -24 2 -20 12 -24 16 -13 24 -10 19 0Z"/><g fill="#ff8fa8"><circle cx="-10" cy="-8" r="2.4"/><circle cx="2" cy="-13" r="2.4"/><circle cx="11" cy="-6" r="2.4"/></g>',
  cogumelo: '<ellipse class="chao" cx="3" cy="1" rx="13" ry="4"/><path fill="#fff1dc" d="M-4 0Q-3 -8 -4 -13H4Q3 -8 5 0Z"/><path fill="#e0483c" d="M-14 -11Q-12 -26 0 -26 12 -26 14 -11 0 -7 -14 -11Z"/><g fill="#fff"><circle cx="-6" cy="-16" r="2.3"/><circle cx="2" cy="-21" r="2.5"/><circle cx="8" cy="-14" r="2"/></g>',
  flores: '<g stroke="#3f8a45" stroke-width="1.8"><path d="M-9 0V-9M0 0V-13M9 0V-8"/></g><g fill="#ffd34d"><circle cx="-9" cy="-10" r="4"/></g><circle cx="0" cy="-14" r="4.5" fill="#ff7fae"/><circle cx="9" cy="-9" r="4" fill="#fff"/><g fill="#d98a18"><circle cx="-9" cy="-10" r="1.5"/><circle cx="0" cy="-14" r="1.7"/><circle cx="9" cy="-9" r="1.5"/></g>',
  barraca: '<ellipse class="chao" cx="4" cy="2" rx="36" ry="8"/><path fill="#f3a93a" d="M-32 0L-4 -40 32 0Z"/><path fill="#d97f22" d="M-4 -40L32 0H14Z"/><path fill="#5a3320" d="M-14 0L-4 -26 6 0Z"/><path fill="#ffd88a" d="M-14 0L-4 -26 -6 0Z"/>',
  fogueira: '<ellipse class="chao" cy="1" rx="17" ry="5"/><path stroke="#7a4d2e" stroke-width="5" stroke-linecap="round" d="M-11 -1L11 -6M11 -1L-11 -6"/><path fill="#ff8a2b" d="M-9 -6Q-11 -17 0 -28 11 -17 9 -6Z"/><path fill="#ffd84a" d="M-4.5 -6Q-6 -13 0 -19 6 -13 4.5 -6Z"/>',
  tronco: '<ellipse class="chao" cx="2" cy="2" rx="25" ry="5"/><path fill="#96653c" d="M-20 -13H16V1H-20Z"/><ellipse cx="17" cy="-6" rx="5" ry="7" fill="#e2bd8b"/><ellipse cx="17" cy="-6" rx="2.5" ry="3.8" fill="none" stroke="#a8783f" stroke-width="1.3"/><ellipse cx="-20" cy="-6" rx="5" ry="7" fill="#7f5330"/><path fill="#6fb04f" d="M-14 -14Q-5 -19 4 -13V-10H-14Z"/>',
};
const MATA = ['arvore', 'pinheiro', 'arvore', 'moita', 'palmeira', 'pinheiro', 'pedra', 'arvore', 'cogumelo', 'flores', 'moita', 'tronco'];
const TONS = `<defs>
  <radialGradient id="copa" cx=".35" cy=".25" r=".85"><stop offset="0" stop-color="#8fd062"/><stop offset=".55" stop-color="#4fa14a"/><stop offset="1" stop-color="#2c7440"/></radialGradient>
  <linearGradient id="pinho" x1="0" x2="1"><stop offset="0" stop-color="#57ab5f"/><stop offset="1" stop-color="#1f6b4a"/></linearGradient>
  <linearGradient id="rocha" x1="0" x2=".6" y2="1"><stop offset="0" stop-color="#d3d6dc"/><stop offset="1" stop-color="#868c9c"/></linearGradient>
  <linearGradient id="agua" x1="0" x2="1"><stop offset="0" class="agua-1"/><stop offset="1" class="agua-2"/></linearGradient>
  <radialGradient id="clareira"><stop offset="0" class="clara"/><stop offset="1" class="clara" stop-opacity="0"/></radialGradient></defs>`;

// Gramado, rio (a trilha passa por cima, como ponte) e a mata nos vãos.
function cenario(L, H, pts) {
  const r = sorteador(90817);
  const rio = (y) => L * 0.63 + Math.sin(y / 105) * 46 + Math.sin(y / 47) * 10;
  let curso = '', ondas = '', gramado = '';
  for (let y = -20; y <= H + 20; y += 14) curso += `${curso ? 'L' : 'M'}${rio(y).toFixed(1)} ${y}`;
  for (let y = 12; y < H; y += 34) ondas += `M${(rio(y) - 12 + r() * 14).toFixed(1)} ${y}q6 -5 12 0`;
  for (let i = 0; i < 9; i++) gramado += `<ellipse cx="${(r() * L).toFixed()}" cy="${(r() * H).toFixed()}" rx="${(130 + r() * 150).toFixed()}" ry="${(70 + r() * 80).toFixed()}" fill="url(#clareira)"/>`;
  let capim = '';
  for (let i = 0; i < 150; i++) capim += `M${(r() * L).toFixed()} ${(r() * H).toFixed()}l-3 -7m3 7v-9m0 9l3 -7`;

  const livre = (x, y, alto, largo) => Math.abs(rio(y) - x) > 34 + largo
    && !pts.some(([a, b]) => Math.abs(a - x) < 46 + largo && b > y - alto - 44 && b < y + 48 && Math.hypot(a - x, Math.max(0, b - y, y - alto - b)) < 47);
  const postas = [];
  const tentar = (nome, vezes, esc) => {
    const alto = { arvore: 40, pinheiro: 44, palmeira: 50, barraca: 34, pedra: 12, moita: 14, cogumelo: 18, flores: 10, fogueira: 20, tronco: 10 }[nome] * esc;
    const largo = (nome === 'barraca' ? 30 : 12) * esc;
    for (let i = 0; i < vezes; i++) {
      const x = r() * L, y = r() * (H + 30);
      if (postas.some((o) => Math.hypot(o.x - x, (o.y - y) * 1.6) < o.largo + largo + 7) || !livre(x, y, alto, largo)) continue;
      postas.push({ nome, x, y, esc, largo });
      return;
    }
  };
  for (const nome of ['barraca', 'fogueira', 'barraca']) tentar(nome, 400, 0.95);
  for (let i = 0; i < 110; i++) tentar(MATA[i % MATA.length], 60, 0.72 + r() * 0.38);
  postas.sort((a, b) => a.y - b.y);
  return `${TONS}<rect class="grama" width="${L}" height="${H}"/>${gramado}<path class="capim" d="${capim}"/>
    <path class="margem" d="${curso}"/><path class="rio" d="${curso}"/><path class="ondas" d="${ondas}"/>
    ${postas.map((o) => `<g transform="translate(${o.x.toFixed()} ${o.y.toFixed()}) scale(${o.esc.toFixed(2)})">${PECAS[o.nome]}</g>`).join('')}`;
}

export function criarMapa(caixa) {
  caixa.innerHTML = '<svg class="mapa" role="img" aria-label="Tabuleiro"></svg>';
  const svg = caixa.firstChild;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const peoes = new Map(); // id -> { g, p, lat, lon, esc, alvo }
  let via, passo, config, fila = [], quadro = 0, antes = 0, aoParar = null;

  const dist = (p) => 44 + p * passo;

  function pintar() {
    if (!config) return;
    const { width, height } = caixa.getBoundingClientRect();
    if (!width || !height) return;
    // Espaço muito largo: a trilha alarga em vez de sobrar borda.
    const L = Math.round(Math.max(LARGURA, (ALTURA_MINIMA * width) / height));
    const H = Math.round(Math.min(1400, (L * height) / width));
    via = tracar(L, H);
    passo = (via.total - 88) / config.casas;
    let chao = '', marcas = '';
    for (let n = 0; n <= config.casas; n++) {
      const d = dist(n), p = via.em(d), tipo = config.especiais[n], ponta = n === 0 || n === config.casas;
      chao += `<path class="casa ${tipo ? 'especial' : ponta ? 'ponta' : `f${n % 5}`}" d="${via.trecho(d - passo / 2 + 2, d + passo / 2 - 2)}"/>`;
      const onde = `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`;
      if (tipo) marcas += `<path class="marca ${tipo}" transform="${onde} scale(${passo < 55 ? 1.4 : 1.7})" d="${DESENHOS[tipo]}"/>`;
      else if (ponta) marcas += `<text class="ponta-texto" transform="${onde}" y="6">${n ? 'Fim' : 'Início'}</text>`;
      else marcas += `<text class="numero" transform="${onde}" y="8">${n}</text>`;
    }
    svg.setAttribute('viewBox', `0 0 ${L} ${H}`);
    svg.innerHTML = `${cenario(L, H, via.pts)}
      <path class="sombra-trilha" d="${via.inteiro}"/><path class="borda" d="${via.inteiro}"/>${chao}${marcas}<g class="peoes"></g>`;
    ordenar();
    for (const c of peoes.values()) posicionar(c);
  }

  // Quem está mais embaixo na tela fica na frente.
  function ordenar() {
    const camada = svg.querySelector('.peoes');
    if (camada) camada.append(...[...peoes.values()].sort((a, b) => altura(a) - altura(b)).map((c) => c.g));
  }
  const altura = (c) => { const p = via.em(dist(c.p) + c.lon); return p.y + Math.cos(p.ang) * c.lat; };

  function posicionar(c) {
    if (!via) return;
    const p = via.em(dist(c.p) + c.lon), pulo = Math.sin((c.p % 1) * Math.PI) * 22;
    const x = p.x - Math.sin(p.ang) * c.lat, y = p.y + Math.cos(p.ang) * c.lat + 14 * c.esc - pulo;
    c.g.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${c.esc.toFixed(3)})`);
  }

  // Reparte a faixa entre os peões que vão parar na mesma casa.
  function arrumar() {
    const casas = new Map();
    for (const c of peoes.values()) casas.set(c.destino, [...(casas.get(c.destino) ?? []), c]);
    for (const grupo of casas.values()) {
      const n = grupo.length, faixas = n === 1 ? 1 : n <= 4 ? 2 : 4;
      grupo.forEach((c, i) => {
        const colunas = Math.ceil(n / faixas);
        c.alvo = {
          lat: (i % faixas - (faixas - 1) / 2) * (faixas === 4 ? 17 : 32),
          lon: (Math.floor(i / faixas) - (colunas - 1) / 2) * -Math.min(faixas === 4 ? 32 : 58, passo * (faixas === 4 ? 0.3 : 0.5)),
          esc: faixas === 4 ? 0.52 : n > 2 ? 0.66 : n === 2 ? 0.86 : 1.05,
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
      const c = peoes.get(passoAtual.id), falta = passoAtual.ate - c.p, v = 6.5 * dt;
      if (Math.abs(falta) <= v) { c.p = passoAtual.ate; fila.shift(); } else c.p += Math.sign(falta) * v;
      mexeu = true;
    }
    for (const c of peoes.values()) {
      for (const k of ['lat', 'lon', 'esc']) {
        const f = c.alvo[k] - c[k];
        if (Math.abs(f) > 0.01) { c[k] += f * Math.min(1, dt * 8); mexeu = true; } else c[k] = c.alvo[k];
      }
      posicionar(c);
    }
    if (!mexeu) ordenar();
    if (!fila.length && aoParar) { const f = aoParar; aoParar = null; f(); }
    quadro = mexeu ? requestAnimationFrame(andar) : 0;
  }

  const olho = new ResizeObserver(() => pintar());
  olho.observe(caixa);

  return {
    atualizar(e, movimentos, pronto) {
      const nova = JSON.stringify([e.config.casas, e.especiais]);
      if (nova !== config?.chave) { config = { chave: nova, casas: e.config.casas, especiais: e.especiais }; pintar(); }
      for (const [id, c] of peoes) if (!e.jogadores.some((j) => j.id === id)) { c.g.remove(); peoes.delete(id); }
      let novos = false;
      for (const j of e.jogadores) {
        let c = peoes.get(j.id);
        if (!c) {
          const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          g.classList.add('peao');
          g.innerHTML = animal(j.cor);
          c = { g, p: movimentos?.find((m) => m.id === j.id)?.de ?? j.pos, lat: 0, lon: 0, esc: 1 };
          peoes.set(j.id, c);
          svg.querySelector('.peoes')?.append(g);
          novos = true;
        }
        c.destino = j.pos;
        c.g.classList.toggle('da-vez', ['pistas'].includes(e.fase) && e.jogadores[e.vez]?.id === j.id);
      }
      arrumar();
      if (novos) for (const c of peoes.values()) Object.assign(c, c.alvo);
      fila = [];
      if (movimentos) for (const m of movimentos) {
        fila.push({ id: m.id, ate: m.para });
        if (m.final !== m.para) fila.push({ id: m.id, ate: m.final });
      }
      for (const j of e.jogadores) if (!fila.some((f) => f.id === j.id) && peoes.get(j.id).p !== j.pos) fila.push({ id: j.id, ate: j.pos });
      aoParar = pronto ?? null;
      // Partida nova: os peões já aparecem na largada, sem voltar pela trilha.
      if (calmo.matches || e.fase === 'cadastro') {
        for (const c of peoes.values()) Object.assign(c, c.alvo, { p: c.destino });
        fila = [];
      }
      antes = performance.now();
      if (!quadro) quadro = requestAnimationFrame(andar);
    },
    fechar() { olho.disconnect(); cancelAnimationFrame(quadro); },
  };
}
