// O tabuleiro: a descida das Sete Quedas em sete patamares, do alto do rio até a base, no espaço que houver.
import { animal } from './animais.js';

const LARGURA = 1000, ALTURA_MINIMA = 560;
function sorteador(semente) { return () => (semente = (semente * 16807) % 2147483647) / 2147483647; }

// Tudo em fração da largura e da altura. Cada patamar tem sua forma, e a queda é a única ligação com o seguinte.
const PATAMARES = [
  [[.13, .085], [.058, .15], [.06, .25], [.14, .305], [.235, .285], [.275, .205]],
  [[.415, .315], [.425, .225], [.5, .165], [.585, .205], [.605, .305]],
  [[.735, .3], [.765, .195], [.86, .15], [.94, .22], [.945, .345], [.88, .435], [.765, .465]],
  [[.6, .515], [.535, .465], [.485, .53], [.45, .605], [.385, .56]],
  [[.25, .545], [.165, .475], [.07, .515], [.05, .63], [.075, .75], [.165, .8], [.255, .765]],
  [[.415, .84], [.455, .76], [.52, .81], [.565, .87], [.61, .8]],
  [[.735, .93], [.85, .945], [.94, .88], [.935, .765], [.85, .7], [.765, .775]],
];
// Queda que chega em cada patamar (x, topo, fundo) e, no meio, por onde a água segue até a próxima.
const QUEDAS = [[.2, -.03, .055], [.345, .225, .335], [.665, .36, .44], [.668, .53, .605], [.325, .625, .7], [.338, .83, .9], [.672, .87, .95]];
const LEITOS = [[.29, .1], [.5, .375], [.69, .5], [.5, .68], [.32, .77], [.5, .93], [.69, 1]];

function curva(pontos) {
  const r = [];
  const em = (i) => pontos[Math.min(Math.max(i, 0), pontos.length - 1)];
  for (let i = 0; i < pontos.length - 1; i++) {
    const [a, b, c, d] = [em(i - 1), em(i), em(i + 1), em(i + 2)];
    for (let k = 0; k < 16; k++) {
      const t = k / 16;
      r.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3)));
    }
  }
  return [...r, pontos.at(-1)];
}
const riscar = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');

// Reparte as casas entre os patamares conforme o comprimento de cada um.
function tracar(L, H, casas) {
  const real = ([x, y]) => [x * L, y * H];
  const trilhas = PATAMARES.map((p) => curva(p.map(real)));
  const quedas = QUEDAS.map(([x, a, b]) => ({ x: x * L, topo: a * H, fundo: b * H }));
  const leitos = quedas.map((q, i) => {
    const s = quedas[i + 1];
    return curva([[q.x, q.fundo], real(LEITOS[i]), s ? [s.x, s.topo] : [L * 0.69, H + 60]]);
  });
  const medidas = trilhas.map((t) => {
    const soma = [0];
    for (let i = 1; i < t.length; i++) soma.push(soma[i - 1] + Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]));
    return soma;
  });
  const quantas = trilhas.map(() => 2);
  for (let falta = casas + 1 - 14; falta > 0; falta--) {
    let maior = 0;
    medidas.forEach((m, i) => { if (m.at(-1) / quantas[i] > medidas[maior].at(-1) / quantas[maior]) maior = i; });
    quantas[maior] += 1;
  }
  let passo = Infinity;
  const pontos = trilhas.flatMap((t, i) => {
    const soma = medidas[i], cada = soma.at(-1) / (quantas[i] - 1);
    passo = Math.min(passo, cada);
    return Array.from({ length: quantas[i] }, (_, n) => {
      const d = cada * n, a = Math.min(Math.max(soma.findIndex((s) => s >= d - 0.01), 1), t.length - 1);
      const f = (d - soma[a - 1]) / (soma[a] - soma[a - 1]);
      return { x: t[a - 1][0] + (t[a][0] - t[a - 1][0]) * f, y: t[a - 1][1] + (t[a][1] - t[a - 1][1]) * f, patamar: i };
    });
  });
  return { trilhas, quedas, leitos, pontos, raio: Math.min(39, passo * 0.46) };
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

// Patamar de pedra com topo de mata, visto do alto: o mesmo contorno repetido para baixo faz o paredão.
const PAREDAO = [[1, '#40302a'], [0.82, '#5e4438'], [0.62, '#7a5a49'], [0.42, '#694c3f'], [0.24, '#8f6c56']];
function patamar(i, trilha, leito, fundura, r) {
  let ondas = '';
  for (let k = 2; k < leito.length - 2; k += 2) ondas += `M${(leito[k][0] - 6 + (r() * 2 - 1) * 14).toFixed(1)} ${(leito[k][1] + (r() * 2 - 1) * 15).toFixed(1)}q4 -4 8 0t8 0`;
  const contorno = `<g id="patamar-${i}"><path fill="none" d="${riscar(trilha)}" stroke-width="112"/><path d="${riscar([...trilha, ...[...leito].reverse()])}Z" stroke-width="20"/><path fill="none" d="${riscar(leito)}" stroke-width="96"/></g>`;
  return `<defs>${contorno}</defs><g class="patamar"><g class="sombra"><use href="#patamar-${i}" x="10" y="${(fundura + 14).toFixed()}"/></g>
    <g class="paredao">${PAREDAO.map(([f, cor]) => `<g fill="${cor}" stroke="${cor}"><use href="#patamar-${i}" y="${(fundura * f).toFixed(1)}"/></g>`).join('')}</g>
    <g class="beira"><use href="#patamar-${i}"/></g><g class="topo t${i % 3}"><use href="#patamar-${i}" transform="translate(0 -5)"/></g>
    <path class="leito-margem" d="${riscar(leito)}"/><path class="leito" d="${riscar(leito)}"/><path class="correnteza" d="${ondas}"/></g>`;
}

function queda({ x, topo, fundo }, larga, r) {
  const a = x - larga / 2, alto = fundo - topo;
  let fios = '', espuma = '';
  for (let t = 0.12; t < 0.95; t += 0.15) fios += `M${(a + larga * t).toFixed(1)} ${(topo + 5).toFixed(1)}v${(alto * (0.6 + r() * 0.3)).toFixed(1)}`;
  for (let t = -0.06; t <= 1.07; t += 0.14) espuma += `<circle cx="${(a + larga * t).toFixed(1)}" cy="${(fundo + r() * 7).toFixed(1)}" r="${(7 + r() * 6).toFixed(1)}"/>`;
  return `<g class="salto"><path fill="url(#queda)" d="M${a.toFixed(1)} ${topo.toFixed(1)}q${larga / 2} -9 ${larga} 0l4 ${alto.toFixed(1)}h-${larga + 8}Z"/><path class="fios" d="${fios}"/><g class="espuma">${espuma}</g></g>`;
}

// Sete patamares na mata do oeste do Paraná, com a base militar no último.
function cenario(L, H, { trilhas, quedas, leitos }) {
  const r = sorteador(4177), escala = Math.min(1.1, Math.max(0.62, H / 1000));
  let gramado = '', capim = '';
  for (let i = 0; i < 9; i++) gramado += `<ellipse cx="${(r() * L).toFixed()}" cy="${(r() * H).toFixed()}" rx="${(130 + r() * 150).toFixed()}" ry="${(70 + r() * 80).toFixed()}" fill="url(#clareira)"/>`;
  for (let i = 0; i < 150; i++) capim += `M${(r() * L).toFixed()} ${(r() * H).toFixed()}l-3 -7m3 7v-9m0 9l3 -7`;
  const ocupado = [...trilhas.flat().map((p) => [p, 44]), ...leitos.flat().map((p) => [p, 30]),
    ...quedas.flatMap((q) => [0, 0.5, 1].map((t) => [[q.x, q.topo + (q.fundo - q.topo) * t], 40]))];
  const postas = [];
  // Procura lugar livre perto de um ponto (toques militares) ou em qualquer parte (mata).
  const tentar = (nome, vezes, esc, perto) => {
    const alto = ALTURAS[nome] * esc, largo = (LARGURAS[nome] ?? 13) * esc;
    for (let i = 0; i < vezes; i++) {
      const x = perto ? perto[0] * L + (r() * 2 - 1) * 90 : r() * L, y = perto ? perto[1] * H + (r() * 2 - 1) * 80 * escala : r() * (H + 40);
      if (perto && (x < largo + 6 || x > L - largo - 6 || y < alto + 8 || y > H - 6)) continue; // militares sempre inteiros
      if (postas.some((o) => Math.hypot(o.x - x, (o.y - y) * 1.6) < o.largo + largo + 4)) continue;
      if (ocupado.some(([[a, b], folga]) => Math.hypot(Math.max(0, Math.abs(a - x) - largo), Math.max(0, b - y, y - alto - b)) < folga)) continue;
      postas.push({ nome, x, y, esc, largo });
      return true;
    }
    return false;
  };
  for (const [nome, ...perto] of [['mastro', .86, .86], ['barraca', .85, .84], ['torre', .84, .33], ['jipe', .85, .32], ['barraca', .15, .66], ['sacos', .15, .7], ['jipe', .15, .62], ['sacos', .17, .22], ['mastro', .75, .09], ['sacos', .52, .3]]) {
    [1, 0.85, 0.7, 0.56].some((esc) => tentar(nome, 160, esc, perto));
  }
  for (let i = 0; i < 90; i++) tentar(MATA[i % MATA.length], 40, 0.6 + r() * 0.34);
  postas.sort((a, b) => a.y - b.y);
  return `${TONS}<rect class="grama" width="${L}" height="${H}"/>${gramado}<path class="capim" d="${capim}"/>
    ${trilhas.map((t, i) => patamar(i, t, leitos[i], 46 * escala, r)).join('')}${quedas.map((q) => queda(q, 58, r)).join('')}
    ${postas.map((o) => `<g class="peca" transform="translate(${o.x.toFixed()} ${o.y.toFixed()}) scale(${o.esc.toFixed(2)})">${PECAS[o.nome]}</g>`).join('')}`;
}

export function criarMapa(caixa) {
  caixa.innerHTML = '<svg class="mapa" role="img" aria-label="Tabuleiro"></svg>';
  const svg = caixa.firstChild;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const peoes = new Map(); // id -> { g, p, lat, lon, esc, alvo }
  let via, config, fila = [], quadro = 0, antes = 0, aoParar = null;

  // Entre duas casas o bicho vai em linha reta; na queda, desce por ela.
  function lugar(p) {
    const a = via.pontos[Math.floor(p)], b = via.pontos[Math.ceil(p)], t = p % 1;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, pulo: Math.sin(t * Math.PI) * (a.patamar === b.patamar ? 22 : 46) };
  }

  function pintar() {
    if (!config) return;
    const { width, height } = caixa.getBoundingClientRect();
    if (!width || !height) return;
    // Espaço muito largo: o cenário alarga em vez de sobrar borda.
    const L = Math.round(Math.max(LARGURA, (ALTURA_MINIMA * width) / height));
    const H = Math.round(Math.min(1400, (L * height) / width));
    via = tracar(L, H, config.casas);
    const { raio } = via;
    const pedras = via.pontos.map(({ x, y }, n) => {
      const ponta = n === 0 || n === config.casas, r = ponta ? Math.max(raio, 26) : raio;
      return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="lado" r="${r.toFixed(1)}" cy="5"/><circle class="casa ${n === config.casas ? 'ponta base-final' : ponta ? 'ponta' : `f${n % 5}`}" r="${r.toFixed(1)}"/>
        ${ponta ? `<text class="ponta-texto" y="5">${n ? 'Base' : 'Início'}</text>` : `<text class="numero" y="${(raio * 0.33).toFixed(1)}" font-size="${(raio * 0.92).toFixed(1)}">${n}</text>`}</g>`;
    }).join('');
    svg.setAttribute('viewBox', `0 0 ${L} ${H}`);
    svg.innerHTML = `${cenario(L, H, via)}${via.trilhas.map((t) => `<path class="passagem" d="${riscar(t)}"/>`).join('')}${pedras}<g class="peoes"></g>`;
    ordenar();
    for (const c of peoes.values()) posicionar(c);
  }

  // Quem está mais embaixo na tela fica na frente.
  function ordenar() {
    const camada = svg.querySelector('.peoes');
    if (camada) camada.append(...[...peoes.values()].sort((a, b) => altura(a) - altura(b)).map((c) => c.g));
  }
  const altura = (c) => lugar(c.p).y + c.lat;

  function posicionar(c) {
    if (!via) return;
    const { x, y, pulo } = lugar(c.p);
    c.g.setAttribute('transform', `translate(${(x + c.lon).toFixed(2)} ${(y + c.lat + 13 * c.esc - pulo).toFixed(2)}) scale(${c.esc.toFixed(3)})`);
  }

  // Reparte a pedra entre os bichos que vão parar na mesma casa.
  function arrumar() {
    const casas = new Map();
    for (const c of peoes.values()) casas.set(c.destino, [...(casas.get(c.destino) ?? []), c]);
    for (const grupo of casas.values()) {
      const n = grupo.length, colunas = n <= 3 ? n : Math.ceil(n / 2), linhas = Math.ceil(n / colunas);
      grupo.forEach((c, i) => {
        const linha = Math.floor(i / colunas), nesta = linha ? n - colunas : colunas;
        c.alvo = {
          lon: (i % colunas - (nesta - 1) / 2) * (n <= 3 ? 36 : 30),
          lat: (linha - (linhas - 1) / 2) * 32,
          esc: n === 1 ? 0.95 : n <= 3 ? 0.72 : 0.58,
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
