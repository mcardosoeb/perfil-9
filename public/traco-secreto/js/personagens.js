// As ferramentas vivas da oficina: corpo de papel branco, contorno de tinta preta e a cor do time.
export const TIPOS = { lapis: 'Lápis', pincel: 'Pincel', giz: 'Giz', carimbo: 'Carimbo' };
const P = '#17131a';
const linha = (d, extra = '') => `<path d="${d}" fill="none" stroke="${P}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const forma = (d, cor = '#fff') => `<path d="${d}" fill="${cor}" stroke="${P}" stroke-width="8" stroke-linejoin="round"/>`;

// rosto: centro do rosto; topo: onde senta o boné; ombro: de onde saem os braços; pe: onde começam as pernas.
const CORPOS = {
  lapis: {
    rosto: [100, 124], topo: [100, 78, 62], ombro: [66, 134, 156], pe: 206,
    arte: (cor) => `${forma('M66 80L100 14L134 80Z', '#fff')}<path d="M88 38L100 14L112 38Q100 46 88 38Z" fill="${P}"/>
      ${forma('M66 80Q77 90 88 80Q100 90 112 80Q123 90 134 80V188H66Z', cor)}<path d="M80 92H120V160H80Z" fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round"/>
      ${forma('M66 184H134V206Q134 212 126 212H74Q66 212 66 206Z', '#fff')}`,
  },
  pincel: {
    rosto: [100, 144], topo: [100, 84, 66], ombro: [68, 132, 164], pe: 206,
    arte: (cor) => `${forma('M66 78C60 48 82 44 84 12C98 24 100 20 108 6C114 26 140 42 134 78Z', cor)}
      ${forma('M62 78H138V104H62Z', '#fff')}${linha('M62 91H138', 'stroke-width="5"')}
      ${forma('M68 104H132V178Q132 212 100 212Q68 212 68 178Z', '#fff')}`,
  },
  giz: {
    rosto: [100, 122], topo: [100, 66, 74], ombro: [58, 142, 150], pe: 206,
    arte: (cor) => `${forma('M58 74Q62 48 92 54Q112 38 142 62V196Q142 212 126 212H74Q58 212 58 196Z', '#fff')}
      <path d="M62 172H138V194Q138 208 126 208H74Q62 208 62 194Z" fill="${cor}"/>${linha('M58 170H142', 'stroke-width="6"')}
      <circle cx="42" cy="66" r="6" fill="${cor}"/><circle cx="156" cy="44" r="8" fill="${cor}"/><circle cx="28" cy="88" r="4" fill="${cor}"/>`,
  },
  carimbo: {
    rosto: [100, 138], topo: [100, 40, 58], ombro: [44, 156, 158], pe: 206,
    arte: (cor) => `${forma('M84 92V72Q66 62 70 42Q76 20 100 20Q124 20 130 42Q134 62 116 72V92Z', cor)}
      ${forma('M44 108Q44 92 60 92H140Q156 92 156 108V180H44Z', '#fff')}${forma('M34 180H166V212H34Z', cor)}`,
  },
};

function rosto([x, y], humor) {
  const olhos = humor === 'feliz' ? linha(`M${x - 28} ${y - 4}q9 -13 18 0M${x + 10} ${y - 4}q9 -13 18 0`, 'stroke-width="7"')
    : `<circle cx="${x - 17}" cy="${y - 7}" r="7.5" fill="${P}"/><circle cx="${x + 17}" cy="${y - 7}" r="7.5" fill="${P}"/><circle cx="${x - 14.5}" cy="${y - 10}" r="2.6" fill="#fff"/><circle cx="${x + 19.5}" cy="${y - 10}" r="2.6" fill="#fff"/>`;
  const boca = {
    feliz: `<path d="M${x - 15} ${y + 9}H${x + 15}Q${x + 13} ${y + 30} ${x} ${y + 30}Q${x - 13} ${y + 30} ${x - 15} ${y + 9}Z" fill="${P}"/>`,
    triste: `${linha(`M${x - 11} ${y + 23}q11 -13 22 0`, 'stroke-width="6"')}${linha(`M${x - 29} ${y - 20}l14 -7M${x + 29} ${y - 20}l-14 -7`, 'stroke-width="5"')}`,
    normal: linha(`M${x - 11} ${y + 13}q11 11 22 0`, 'stroke-width="6"'),
  }[humor];
  return olhos + boca;
}

function enfeitar(enfeite, { rosto: [x, y], topo: [tx, ty, tl] }, cor) {
  const m = tl / 2;
  return {
    oculos: `<g fill="none" stroke="${P}" stroke-width="6"><circle cx="${x - 18}" cy="${y - 7}" r="15"/><circle cx="${x + 18}" cy="${y - 7}" r="15"/><path d="M${x - 3} ${y - 8}q3 -4 6 0"/></g>`,
    bone: forma(`M${tx - m} ${ty}Q${tx - m} ${ty - 38} ${tx} ${ty - 38}Q${tx + m} ${ty - 38} ${tx + m} ${ty}H${tx + m + 26}Q${tx + m + 28} ${ty + 12} ${tx + m + 12} ${ty + 12}H${tx - m}Z`, cor),
    laco: `${forma(`M${tx + m - 8} ${ty + 4}l-28 -17v34ZM${tx + m - 8} ${ty + 4}l28 -17v34Z`, cor)}<circle cx="${tx + m - 8}" cy="${ty + 4}" r="8" fill="#fff" stroke="${P}" stroke-width="6"/>`,
    bigode: `<path d="M${x} ${y + 7}Q${x - 12} ${y - 1} ${x - 20} ${y + 8}Q${x - 26} ${y + 14} ${x - 33} ${y + 7}Q${x - 28} ${y + 25} ${x - 13} ${y + 20}Q${x - 4} ${y + 18} ${x} ${y + 11}Q${x + 4} ${y + 18} ${x + 13} ${y + 20}Q${x + 28} ${y + 25} ${x + 33} ${y + 7}Q${x + 26} ${y + 14} ${x + 20} ${y + 8}Q${x + 12} ${y - 1} ${x} ${y + 7}Z" fill="${P}"/>`,
  }[enfeite] ?? '';
}

export function personagem({ tipo, enfeite = '', time = 0 }, humor = 'normal') {
  const c = CORPOS[tipo], cor = `var(--time${time})`, [esq, dir, y] = c.ombro;
  const bracos = {
    feliz: `M${esq} ${y}Q${esq - 34} ${y - 14} ${esq - 28} ${y - 56}M${dir} ${y}Q${dir + 34} ${y - 14} ${dir + 28} ${y - 56}`,
    triste: `M${esq} ${y}Q${esq - 18} ${y + 14} ${esq - 14} ${y + 42}M${dir} ${y}Q${dir + 18} ${y + 14} ${dir + 14} ${y + 42}`,
    normal: `M${esq} ${y}Q${esq - 26} ${y + 14} ${esq - 26} ${y - 14}M${dir} ${y}Q${dir + 20} ${y + 16} ${dir + 16} ${y + 40}`,
  }[humor];
  return `<svg class="personagem" viewBox="0 -14 200 262" aria-hidden="true">${linha(`${bracos}M84 ${c.pe}V236H68M116 ${c.pe}V236H132`)}${c.arte(cor)}${rosto(c.rosto, humor)}${enfeitar(enfeite, c, cor)}
    ${humor === 'triste' ? `<path d="M${c.rosto[0] + 27} ${c.rosto[1] + 2}q-9 14 0 17q9 -3 0 -17Z" fill="${cor}" stroke="${P}" stroke-width="4"/>` : ''}</svg>`;
}
