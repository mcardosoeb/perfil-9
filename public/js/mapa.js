// O tabuleiro: uma trilha que cruza o Rio Paraná nas Sete Quedas, desenhada para caber no espaço que houver.
import { animal } from './animais.js';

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
  const vaos = Array.from({ length: linhas - 1 }, (_, l) => H - 64 - (l + 0.5) * vao).reverse();
  return { pts, total, em, trecho, vaos, inteiro: pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('') };
}

// Peças do cenário, com a base em 0,0. O tamanho vem de quem coloca.
const PECAS = {
  araucaria: '<ellipse class="chao" cx="5" cy="1" rx="20" ry="6"/><path fill="#6d4a30" d="M-3 1L-2 -50H2L4 1Z"/><g fill="url(#pinho)"><path d="M0 -44Q-26 -40 -30 -58 -20 -52 0 -52 20 -52 30 -58 26 -40 0 -44Z"/><path d="M0 -54Q-20 -51 -23 -66 -14 -61 0 -61 14 -61 23 -66 20 -51 0 -54Z"/></g><g fill="#2c6b44"><circle cx="-29" cy="-58" r="6"/><circle cx="29" cy="-58" r="6"/><circle cx="-22" cy="-67" r="5"/><circle cx="22" cy="-67" r="5"/><ellipse cy="-66" rx="9" ry="5"/></g>',
  arvore: '<ellipse class="chao" cx="5" cy="1" rx="22" ry="7"/><path fill="#7d5636" d="M-4 1L-3 -20H3L5 1Z"/><circle cx="0" cy="-34" r="20" fill="url(#copa)"/><circle cx="-13" cy="-25" r="12" fill="url(#copa)"/><circle cx="13" cy="-26" r="13" fill="url(#copa)"/><circle cx="-6" cy="-41" r="7" fill="#fff" opacity=".13"/>',
  palmeira: '<ellipse class="chao" cx="7" cy="1" rx="20" ry="6"/><path fill="none" stroke="#9a714a" stroke-width="6" stroke-linecap="round" d="M0 0Q-5 -22 4 -44"/><g fill="url(#pinho)"><path d="M4 -46Q-14 -62 -26 -42 -12 -50 4 -46Z"/><path d="M4 -46Q22 -64 34 -44 19 -51 4 -46Z"/><path d="M4 -46Q-10 -44 -16 -24 -5 -36 4 -46Z"/><path d="M4 -46Q19 -44 24 -25 14 -37 4 -46Z"/><path d="M4 -46Q0 -66 16 -70 12 -56 4 -46Z"/></g>',
  pedra: '<ellipse class="chao" cx="4" cy="1" rx="19" ry="5"/><path fill="url(#rocha)" d="M-17 0Q-19 -13 -7 -17 4 -22 12 -13 19 -8 16 0Z"/><path fill="#fff" opacity=".18" d="M-10 -11Q-4 -17 5 -15 -2 -12 -6 -7Z"/>',
  moita: '<ellipse class="chao" cx="3" cy="1" rx="21" ry="5"/><path fill="url(#copa)" d="M-20 0Q-24 -12 -13 -14 -9 -24 2 -20 12 -24 16 -13 24 -10 19 0Z"/>',
  barraca: '<ellipse class="chao" cx="4" cy="2" rx="42" ry="8"/><path fill="#6d7f3f" d="M-36 0L-24 -30H20L36 0Z"/><path fill="#55652f" d="M-36 0L-24 -30 -10 0Z"/><path fill="#3a4620" d="M-29 0L-24 -19 -17 0Z"/><g fill="#8b9b52"><path d="M-8 -26q8 -4 13 2t-6 7-11-3ZM12 -13q8 -3 11 3t-8 5-9-4Z"/></g><g fill="#4a5829"><path d="M-3 -10q7 -4 10 1t-6 5-7-3ZM11 -26q6 -2 8 2t-6 3-5-3Z"/></g><circle cx="7" cy="-15" r="5.5" fill="#fff"/><path fill="#c0322a" d="M5.5 -19h3v2.500H11v3H8.500V-11h-3v-2.500H3v-3h2.500Z"/>',
  jipe: '<ellipse class="chao" cx="2" cy="2" rx="38" ry="7"/><path fill="#5f7136" d="M-33 -6V-20H-10L-4 -33H16V-20H30Q34 -19 34 -14V-6Z"/><path fill="#a9d3d8" d="M-1 -30L-6 -20H6V-30Z"/><path fill="#495829" d="M-33 -12H34V-6H-33Z"/><path fill="none" stroke="#495829" stroke-width="2.5" d="M16 -33V-20M-30 -20V-29H-12"/><g fill="#22261b"><circle cx="-20" cy="-4" r="8.5"/><circle cx="21" cy="-4" r="8.5"/></g><g fill="#a5ad8e"><circle cx="-20" cy="-4" r="3.5"/><circle cx="21" cy="-4" r="3.5"/></g><path fill="#fff" d="M11 -18l1.5 3.2 3.5.4-2.6 2.3.7 3.5-3.1-1.7-3.1 1.7.7-3.5-2.6-2.3 3.5-.4Z"/><circle cx="32" cy="-15" r="2.2" fill="#ffe28a"/>',
  torre: '<ellipse class="chao" cx="5" cy="1" rx="24" ry="6"/><path fill="none" stroke="#7b5a38" stroke-width="3.5" d="M-15 0L-10 -42M15 0L10 -42M-14 -8L11 -34M14 -8L-11 -34M-13 -21H13"/><path fill="#8d6a43" d="M-17 -46H17V-40H-17Z"/><path fill="#a98253" d="M-15 -56H15V-46H-15Z"/><path stroke="#7b5a38" stroke-width="2.5" d="M-14 -56V-68M14 -56V-68"/><path fill="#5f7136" d="M-21 -66L0 -80 21 -66Z"/><path fill="#495829" d="M0 -80L21 -66H6Z"/>',
  mastro: '<ellipse class="chao" cx="3" cy="1" rx="13" ry="4"/><path fill="#c9ccc0" d="M-1.5 0V-72H1.500V0Z"/><circle cy="-73" r="2.8" fill="#f5b81f"/><path fill="#1f8a45" d="M2 -70Q15 -74 24 -69T44 -69V-43Q33 -40 24 -44T2 -44Z"/><path fill="#f7cf2e" d="M23 -67L40 -57 23 -47 6 -57Z"/><circle cx="23" cy="-57" r="6.5" fill="#21468b"/><path fill="none" stroke="#fff" stroke-width="1.5" d="M17 -58Q23 -60 29 -55"/><path fill="#8d8f80" d="M-7 0h14v-5h-14Z"/>',
  sacos: '<ellipse class="chao" cx="2" cy="2" rx="30" ry="5"/><g fill="#c7ab74" stroke="#8f7645" stroke-width="1.3"><rect x="-28" y="-9" width="19" height="10" rx="5"/><rect x="-9" y="-9" width="19" height="10" rx="5"/><rect x="10" y="-9" width="19" height="10" rx="5"/><rect x="-19" y="-18" width="19" height="10" rx="5"/><rect x="0" y="-18" width="19" height="10" rx="5"/></g>',
};
const ALTURAS = { araucaria: 66, arvore: 46, palmeira: 58, pedra: 14, moita: 18, barraca: 28, jipe: 30, torre: 74, mastro: 70, sacos: 14 };
const LARGURAS = { araucaria: 20, barraca: 34, jipe: 33, sacos: 27, torre: 16, mastro: 22 };
const MATA = ['arvore', 'araucaria', 'moita', 'arvore', 'palmeira', 'araucaria', 'pedra', 'arvore', 'moita'];
const TONS = `<defs>
  <radialGradient id="copa" cx=".35" cy=".25" r=".85"><stop offset="0" stop-color="#93bb55"/><stop offset=".55" stop-color="#5a8a3e"/><stop offset="1" stop-color="#335f34"/></radialGradient>
  <linearGradient id="pinho" x1="0" x2="1"><stop offset="0" stop-color="#5c9a55"/><stop offset="1" stop-color="#245b40"/></linearGradient>
  <linearGradient id="rocha" x1="0" x2=".5" y2="1"><stop offset="0" stop-color="#a37a62"/><stop offset="1" stop-color="#5e4238"/></linearGradient>
  <linearGradient id="queda" x1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ed2dc"/><stop offset=".35" stop-color="#e2f6f8"/><stop offset="1" stop-color="#fff"/></linearGradient>
  <radialGradient id="clareira"><stop offset="0" class="clara"/><stop offset="1" class="clara" stop-opacity="0"/></radialGradient></defs>`;

// O Rio Paraná desce pelo meio e cai em sete saltos, repartidos entre os degraus de pedra.
function rioParana(L, H, vaos, r) {
  const meio = (y) => L * 0.5 + Math.sin(y / 150) * L * 0.035, meia = L * 0.2;
  const margens = (folga) => {
    let a = '', b = '';
    for (let y = -20; y <= H + 20; y += 20) {
      const w = meia + folga + Math.sin(y / 38) * 9;
      a += `${a ? 'L' : 'M'}${(meio(y) - w).toFixed(1)} ${y}`;
      b = `L${(meio(y) + w).toFixed(1)} ${y}${b}`;
    }
    return `${a}${b}Z`;
  };
  let correnteza = '', degraus = '';
  for (let i = 0; i < H / 9; i++) {
    const y = r() * H, x = meio(y) + (r() * 2 - 1) * meia * 0.86;
    correnteza += `M${x.toFixed()} ${y.toFixed()}q8 -5 16 0t16 0`;
  }
  const porVao = vaos.map((_, i) => Math.floor(7 / vaos.length) + (i < 7 % vaos.length ? 1 : 0));
  vaos.forEach((y, i) => {
    const n = porVao[i], a = meio(y) - meia - 16, b = meio(y) + meia + 16, alto = y - 29, base = y + 25;
    let topo = '', fundo = '';
    for (let k = 0; k <= 16; k++) {
      const x = a + ((b - a) * k) / 16;
      topo += `${k ? 'L' : 'M'}${x.toFixed(1)} ${(alto + r() * 7).toFixed(1)}`;
      fundo = `L${x.toFixed(1)} ${(base + r() * 9).toFixed(1)}${fundo}`;
    }
    degraus += `<path fill="url(#rocha)" d="${topo}${fundo}Z"/>`;
    for (let k = 0; k < 9; k++) degraus += `<path fill="#00000026" d="M${(a + r() * (b - a)).toFixed()} ${(alto + 8 + r() * 28).toFixed()}h${(12 + r() * 20).toFixed()}l-4 6h-10Z"/>`;
    const passo = (b - a - 24) / n;
    for (let k = 0; k < n; k++) {
      const w = passo * (0.56 + r() * 0.16), x = a + 12 + passo * (k + 0.5) - w / 2;
      let fios = '', espuma = '';
      for (let t = 0.14; t < 0.95; t += 0.16) fios += `M${(x + w * t).toFixed(1)} ${alto + 6}v${(38 + r() * 12).toFixed()}`;
      for (let t = 0; t <= 1.01; t += 11 / w) espuma += `<circle cx="${(x + w * t).toFixed(1)}" cy="${(base + 3 + r() * 5).toFixed(1)}" r="${(8 + r() * 5).toFixed(1)}"/>`;
      degraus += `<path fill="url(#queda)" d="M${x.toFixed(1)} ${alto - 3}q${(w / 2).toFixed(1)} -5 ${w.toFixed(1)} 0l4 ${base - alto + 6}h-${(w + 8).toFixed(1)}Z"/><path class="fios" d="${fios}"/><g class="espuma">${espuma}</g>`;
    }
  });
  return { meio, meia, arte: `<path class="margem" d="${margens(13)}"/><path class="rio" d="${margens(0)}"/><path class="ondas" d="${correnteza}"/>${degraus}` };
}

// Mata do oeste do Paraná nas margens, com um acampamento militar.
function cenario(L, H, { pts, vaos }) {
  const r = sorteador(4177);
  const rio = rioParana(L, H, vaos, r);
  let gramado = '', capim = '';
  for (let i = 0; i < 9; i++) gramado += `<ellipse cx="${(r() * L).toFixed()}" cy="${(r() * H).toFixed()}" rx="${(130 + r() * 150).toFixed()}" ry="${(70 + r() * 80).toFixed()}" fill="url(#clareira)"/>`;
  for (let i = 0; i < 150; i++) capim += `M${(r() * L).toFixed()} ${(r() * H).toFixed()}l-3 -7m3 7v-9m0 9l3 -7`;
  const postas = [];
  const tentar = (nome, vezes, esc, lado) => {
    const alto = ALTURAS[nome] * esc, largo = (LARGURAS[nome] ?? 13) * esc;
    for (let i = 0; i < vezes; i++) {
      const x = r() * L, y = r() * (H + 40);
      if (lado && ((x < L / 2) !== (lado < 0) || x < largo + 6 || x > L - largo - 6 || y < alto + 12 || y > H - 8)) continue; // militares sempre inteiros
      if (Math.abs(rio.meio(y) - x) < rio.meia + 24 + largo) continue;
      if (postas.some((o) => Math.hypot(o.x - x, (o.y - y) * 1.6) < o.largo + largo + 5)) continue;
      if (pts.some(([a, b]) => Math.hypot(Math.max(0, Math.abs(a - x) - largo), Math.max(0, b - y, y - alto - b)) < 45)) continue;
      postas.push({ nome, x, y, esc, largo });
      return;
    }
  };
  [['mastro', -1], ['torre', 1], ['barraca', -1], ['jipe', 1], ['sacos', -1], ['barraca', 1], ['jipe', -1], ['sacos', 1]].forEach(([n, lado]) => {
    for (const esc of [0.95, 0.8, 0.66, 0.55]) { const antes = postas.length; tentar(n, 500, esc, lado); if (postas.length > antes) break; }
  });
  for (let i = 0; i < 110; i++) tentar(MATA[i % MATA.length], 50, 0.66 + r() * 0.34);
  postas.sort((a, b) => a.y - b.y);
  return `${TONS}<rect class="grama" width="${L}" height="${H}"/>${gramado}<path class="capim" d="${capim}"/><g>${rio.arte}</g>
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
      const d = dist(n), p = via.em(d), ponta = n === 0 || n === config.casas;
      chao += `<path class="casa ${ponta ? 'ponta' : `f${n % 5}`}" d="${via.trecho(d - passo / 2 + 2, d + passo / 2 - 2)}"/>`;
      const onde = `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`;
      if (ponta) marcas += `<text class="ponta-texto" transform="${onde}" y="6">${n ? 'Missão' : 'Base'}</text>`;
      else marcas += `<text class="numero" transform="${onde}" y="${passo < 44 ? 6 : 8}" font-size="${passo < 44 ? 17 : 24}">${n}</text>`;
    }
    svg.setAttribute('viewBox', `0 0 ${L} ${H}`);
    svg.innerHTML = `${cenario(L, H, via)}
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
      if (e.config.casas !== config?.casas) { config = { casas: e.config.casas }; pintar(); }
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
