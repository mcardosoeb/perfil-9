// Animais em miniatura: os personagens da família sobre uma base colorida. Base em 0,0.
const olhos = (x, y, r = 2.6) => `<g class="olhos"><g fill="#1a1c2c"><circle cx="${-x}" cy="${y}" r="${r}"/><circle cx="${x}" cy="${y}" r="${r}"/></g><g fill="#fff"><circle cx="${-x + 0.9}" cy="${y - 0.9}" r=".9"/><circle cx="${x + 0.9}" cy="${y - 0.9}" r=".9"/></g></g>`;
const e = (cx, cy, rx, ry, cor, mais = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${cor}" ${mais}/>`;
const p = (d, cor, mais = '') => `<path d="${d}" fill="${cor}" ${mais}/>`;
const linha = (d, cor = '#1a1c2c', l = 1.5) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${l}" stroke-linecap="round" stroke-linejoin="round"/>`;
const giro = (g, x, y) => `transform="rotate(${g} ${x} ${y})"`;

const parte = (nome, dentro) => `<g class="${nome}">${dentro}</g>`;
const escala = (t, dentro) => `<g transform="${t}">${dentro}</g>`;

// Luke e Lua são o mesmo cachorro com pelagens diferentes; o traço separa o pelo claro do fundo.
const pitbull = ({ pelo, sombra, pata, mancha, coleira, traco, medalha }) => `<g stroke="${traco}" stroke-width="1.1">${e(0, -14, 17, 14, pelo)}${e(-10, -3.5, 6, 4, pata)}${e(10, -3.5, 6, 4, pata)}</g>` + p('M-9 -22Q0 -28 9 -22 10 -8 0 -3 -10 -8 -9 -22Z', mancha) +
  p('M-14 -24Q0 -15 14 -24L13 -19Q0 -10 -13 -19Z', coleira) + medalha +
  `<g stroke="${traco}" stroke-width="1.1">${p('M-16 -45Q-22 -55 -13 -55 -8 -54 -7 -49Z', sombra)}${p('M16 -45Q22 -55 13 -55 8 -54 7 -49Z', sombra)}${p('M-18 -38Q-18 -53 0 -53 18 -53 18 -38 18 -24 0 -24 -18 -24 -18 -38Z', pelo)}</g>` +
  p('M-3 -53H3L4 -40Q10 -36 10 -31 6 -24 0 -24 -6 -24 -10 -31 -10 -36 -4 -40Z', mancha) + olhos(9.5, -41, 2.7) + p('M-4.5 -38Q0 -40 4.5 -38 3 -33 0 -33 -3 -33 -4.5 -38Z', '#2b2f36') + linha('M0 -33V-31M-9 -30Q-4 -26 0 -30 4 -26 9 -30', '#4a3b34', 1.5);

const viraLata = ({ pelo, rabo, orelha, dobra, pata, peito, testa, focinho, coleira }) => parte('rabo', linha('M11 -7Q23 -9 20 -23', rabo, 5)) + e(0, -15, 13, 14, pelo) + e(0, -13, 7.5, 11, peito) + e(-7, -3, 5.4, 3.7, pata) + e(7, -3, 5.4, 3.7, pata) +
  p('M-14 -42Q-20 -56 -13 -57 -6 -55 -4 -48Z', orelha) + p('M14 -42Q20 -56 13 -57 6 -55 4 -48Z', orelha) + p('M-15 -51Q-20 -50 -19 -41 -14 -43 -11 -48Z', dobra) +
  e(0, -38, 15, 13.5, pelo) + p('M-4 -51Q0 -46 4 -51 4 -40 8 -33 0 -24 -8 -33 -4 -40 -4 -51Z', testa) + e(0, -31, 8, 6.2, focinho) + olhos(7.5, -39, 2.8) + e(0, -34.5, 3.4, 2.4, '#2a1a12') + p('M-3 -28Q0 -20 3 -28Z', '#e8637a') + linha('M0 -32V-29M-5 -30Q-2 -27 0 -29 2 -27 5 -30', '#5a3416', 1.4) + p('M-11 -25Q0 -18 11 -25L10 -21Q0 -15 -10 -21Z', coleira) + e(0, -18.5, 2.4, 2.4, '#e9ecef');

// Pelo comprido: uma elipse com a borda em cachos.
const CONTORNO = 'stroke="#6d6f7a" stroke-width=".8"';
const tufos = (cx, cy, rx, ry, n, cor, mais = '') => {
  const ponto = (i, r) => `${(cx + Math.sin((Math.PI * i) / n) * rx * r).toFixed(1)} ${(cy + Math.cos((Math.PI * i) / n) * ry * r).toFixed(1)}`;
  return p(`M${ponto(0, 0.98)}${Array.from({ length: n }, (_, i) => `Q${ponto(2 * i + 1.3, 1.32)} ${ponto(2 * i + 2, 0.98)}`).join('')}Z`, cor, mais);
};

export const ANIMAIS = {
  vermelho: { nome: 'Arara', cor: '#d8402f', arte: () =>
    p('M-5 -10L-9 2 0 -2 9 2 5 -10Z', '#2766c4') + e(0, -20, 13, 15, '#dc3527') +
    parte('asa', e(-12, -19, 5, 12, '#f5bd2b', giro(12, -12, -19)) + e(-13, -14, 4, 9, '#2766c4', giro(14, -13, -14))) +
    parte('asa direita', e(12, -19, 5, 12, '#f5bd2b', giro(-12, 12, -19)) + e(13, -14, 4, 9, '#2766c4', giro(-14, 13, -14))) +
    e(0, -39, 13, 12, '#e8402f') + p('M-4 -51Q-6 -58 -1 -56 1 -61 4 -52Z', '#dc3527') +
    e(-6.5, -39, 5.5, 6, '#fff3e6') + e(6.5, -39, 5.5, 6, '#fff3e6') + olhos(6, -40) +
    p('M-5 -37Q0 -42 5 -37 5 -29 0 -26 -4 -30 -5 -37Z', '#2b2d3a') + p('M-3.5 -37Q0 -40 3 -37 1 -34 -2 -34Z', '#5b5e70') },
  azul: { nome: 'Luke', cor: '#3978b8', arte: () => pitbull({ pelo: '#8f5630', sombra: '#663a1e', pata: '#a86c40', mancha: '#f3e6d6', coleira: '#2b2f36', traco: '#5a3219',
    medalha: '<g fill="#e9ecef"><circle cx="-8" cy="-18" r="1.3"/><circle cx="0" cy="-15.5" r="1.3"/><circle cx="8" cy="-18" r="1.3"/></g>' }) },
  branco: { nome: 'Lua', cor: '#e07a9f', arte: () => pitbull({ pelo: '#fbf8f3', sombra: '#f0bfc4', pata: '#fff', mancha: '#f6e6e0', coleira: '#c8446f', traco: '#b9aca2',
    medalha: p('M1.5 -19A4.2 4.2 0 1 0 4 -12.5 4.8 4.8 0 0 1 1.5 -19Z', '#f5b81f', 'stroke="#a87407" stroke-width=".6"') }) },
  amarelo: { nome: 'Flora', cor: '#f5b81f', arte: () => viraLata({ pelo: '#d79a50', rabo: '#c98a42', orelha: '#b87432', dobra: '#9c5d24', pata: '#e8b878', peito: '#fff1da', testa: '#f7dcb0', focinho: '#fff1da', coleira: '#4a5d2a' }) },
  turquesa: { nome: 'Bob', cor: '#2fa8a0', arte: () => viraLata({ pelo: '#5e371b', rabo: '#53300f', orelha: '#40230f', dobra: '#2f190a', pata: '#7d4e2b', peito: '#83532f', testa: '#6f4322', focinho: '#94623a', coleira: '#d8402f' }) },
  cinza: { nome: 'Billy', cor: '#dfe5e4', arte: () =>
    parte('rabo', linha('M12 -8Q24 -12 21 -27', '#2b2c33', 7) + tufos(20.5, -27, 5, 6, 8, '#fff')) + tufos(0, -15, 15.5, 14.5, 15, '#2b2c33', CONTORNO) + tufos(0, -14, 8, 11, 10, '#fff') + tufos(-8, -3, 6, 4, 8, '#fff') + tufos(8, -3, 6, 4, 8, '#fff') +
    p('M-9 -24Q0 -17 9 -24L8 -20Q0 -14 -8 -20Z', '#3978b8') + tufos(0, -38, 17, 14, 17, '#2b2c33', CONTORNO) +
    tufos(-17.5, -39, 5, 10, 8, '#17181d', giro(12, -17.5, -39)) + tufos(17.5, -39, 5, 10, 8, '#17181d', giro(-12, 17.5, -39)) +
    p('M-3 -50L0 -46 3 -50Q3 -42 7 -36L-7 -36Q-3 -42 -3 -50Z', '#fff') + tufos(0, -31, 9, 6.5, 11, '#fff') + '<g fill="#fff"><circle cx="-7.5" cy="-40" r="3.6"/><circle cx="7.5" cy="-40" r="3.6"/></g>' + olhos(7.5, -40, 2.7) +
    tufos(0, -51.5, 6, 4, 6, '#2b2c33') + e(0, -34.5, 3.4, 2.4, '#17181d') + p('M-3 -29Q0 -21 3 -29Z', '#e8637a') + linha('M0 -32V-30M-5 -31Q-2 -28 0 -30 2 -28 5 -31', '#3b3c44', 1.4) },
  laranja: { nome: 'Estela', cor: '#e8822a', arte: () =>
    escala('translate(-2 0) scale(.9)', parte('rabo atras', linha('M-19 -17Q-27 -22 -25 -31', '#b8692b', 4)) + p('M-17 -9h6v9h-7ZM8 -9h6v9H7Z', '#a75d24') + p('M-21 -17Q-21 -25 -12 -25H11Q19 -25 19 -16 19 -6 11 -6H-13Q-21 -6 -21 -17Z', '#c97a35') + p('M-12 -8h6v8h-7ZM13 -8h6v8h-7Z', '#c97a35') + e(-2, -8, 13, 3, '#e3a566') +
    p('M8 -20L9 -38 21 -36 19 -16Z', '#c97a35') + p('M8 -22Q14 -17 21 -20L20 -25Q14 -22 8 -26Z', '#4a5d2a') + e(12, -43, 11, 10, '#c97a35') + p('M15 -47Q29 -45 29 -39 28 -34 16 -35Z', '#dd9a55') + e(28, -42, 2.8, 2.3, '#2a1a12') + linha('M17 -36Q23 -35 27 -37', '#7a431a', 1.3) +
    e(3, -38, 5, 11, '#9a521e', giro(10, 3, -38)) + parte('olhos', e(16, -46, 2.3, 2.6, '#1a1c2c') + e(16.8, -46.9, 0.8, 0.8, '#fff'))) },
  // Mimi é pequenininho: o mesmo desenho dos outros, em escala menor.
  marinho: { nome: 'Mimi', cor: '#2f4374', arte: () =>
    escala('scale(.8)', parte('rabo', linha('M9 -6Q25 -4 23 -19 21 -29 27 -33', '#7f8792', 5) + linha('M25.5 -30L27 -33', '#fff', 5)) + `<g stroke="#646b76" stroke-width="1">${e(0, -13, 11.5, 13, '#949ca7')}</g>` + e(0, -11, 6.5, 10.5, '#fff') + e(-6, -2.8, 4.8, 3.3, '#fff', CONTORNO) + e(6, -2.8, 4.8, 3.3, '#fff', CONTORNO) +
    `<g stroke="#646b76" stroke-width="1">${p('M-16 -40L-16 -61Q-15 -63 -13 -61L-3 -50Z', '#949ca7')}${p('M16 -40L16 -61Q15 -63 13 -61L3 -50Z', '#949ca7')}${e(0, -38, 18, 14.5, '#949ca7')}</g>` + p('M-13.5 -48L-13.5 -57 -6.5 -50Z', '#f2b3bd') + p('M13.5 -48L13.5 -57 6.5 -50Z', '#f2b3bd') +
    linha('M0 -51V-46M-5 -50.5L-4 -46.5M5 -50.5L4 -46.5', '#6b727d', 1.8) + p('M0 -45Q3 -37 10 -33 12 -24.5 0 -24 -12 -24.5 -10 -33 -3 -37 0 -45Z', '#fff') + parte('olhos', e(-8, -39, 4.6, 5, '#b9d66b') + e(8, -39, 4.6, 5, '#b9d66b')) + olhos(8, -39, 3) +
    p('M-2.5 -34.5H2.5L0 -31.7Z', '#e8798c') + linha('M0 -31.7V-30M-4 -30Q-2 -27.5 0 -30 2 -27.5 4 -30', '#646b76', 1.3) + linha('M-12 -33L-22 -35M-12 -30.5L-22 -29.5M12 -33L22 -35M12 -30.5L22 -29.5', '#646b76', 0.9) + p('M-9 -25Q0 -20 9 -25L8.5 -21.5Q0 -16.5 -8.5 -21.5Z', '#d8402f') + e(0, -18.5, 2.3, 2.3, '#f5b81f')) },
  roxo: { nome: 'Sapo', cor: '#7a52b0', arte: () =>
    p('M-14 -10Q-26 -10 -23 0H-9ZM14 -10Q26 -10 23 0H9Z', '#4c9440') + e(0, -13, 17, 13, '#62ad4e') + e(0, -9, 11, 9, '#e9f0b4') + p('M-10 -8l-5 8h9ZM10 -8l5 8H6Z', '#56a045') + e(-10, -42, 7, 7.5, '#62ad4e') + e(10, -42, 7, 7.5, '#62ad4e') + e(0, -29, 20, 13, '#6cb957') + e(-10, -43, 5, 5.5, '#fff9d8') + e(10, -43, 5, 5.5, '#fff9d8') + olhos(10, -43, 2.9) + linha('M-15 -28Q0 -17 15 -28', '#2f6128', 1.9) + e(-3, -33, 1, 0.8, '#2f6128') + e(3, -33, 1, 0.8, '#2f6128') + e(-14, -31, 2.7, 1.8, '#f0a0a0') + e(14, -31, 2.7, 1.8, '#f0a0a0') + e(-1, -19, 2, 1.4, '#4c9440') + e(8, -37, 1.7, 1.2, '#4c9440') },
  verde: { nome: 'Jacaré', cor: '#4f9a3a', arte: () =>
    escala('scale(.88)', linha('M-12 -9Q-30 -10 -25 -25 -20 -35 -13 -27 -11 -21 -17 -21', '#5f9b3c', 5.5) + p('M-13 -6l-6 6h8ZM6 -6l8 6H5Z', '#4b8030') + e(-1, -11, 16, 8.5, '#79b54a') + p('M4 -15L6 -36 20 -33 14 -8Z', '#79b54a') + p('M9 -10L13 -32 19 -31 14 -8Z', '#dcecA0') +
    e(-9, -13, 2.4, 2, '#3f7028') + e(-2, -15, 2.4, 2, '#3f7028') + e(3, -10, 2, 1.7, '#3f7028') + p('M5 -21l-5-2 4-3-4-3 5-2-2-4 5-1Z', '#f0b83a') +
    p('M2 -42Q4 -54 14 -53 28 -48 30 -41 29 -34 17 -34 4 -34 2 -42Z', '#86c255') + linha('M14 -38Q22 -36 29 -40', '#3f7028', 1.4) + parte('olhos', e(14, -46, 4.6, 4.8, '#fff6c8') + e(15, -46, 1.7, 3.4, '#1a1c2c')) + e(27, -44, 0.9, 0.8, '#2f5520')) },
};

// Onde ficam os olhos e a boca, para as lágrimas e o bocejo.
const ROSTO = { vermelho: [[-6, 6], -36, 0, -29], azul: [[-9.5, 9.5], -38, 0, -29], branco: [[-9.5, 9.5], -38, 0, -29], amarelo: [[-7.5, 7.5], -36, 0, -28], turquesa: [[-7.5, 7.5], -36, 0, -28], cinza: [[-7.5, 7.5], -37, 0, -28], laranja: [[12.5], -38, 17, -32], marinho: [[-6.5, 6.5], -28, 0, -22.5], roxo: [[-10, 10], -37, 0, -24], verde: [[12.5], -36, 20, -33] };
export const DE_PERFIL = ['laranja', 'verde'];
export const CACHORROS = ['azul', 'branco', 'amarelo', 'turquesa', 'cinza', 'laranja'];

// "corpo" é movido por mapa.js enquanto o bicho anda; "jeito" é animado pelo CSS (dança, choro, sono).
export function animal(cor) {
  const a = ANIMAIS[cor], [olhosX, y, bx, by] = ROSTO[cor];
  return `<g class="base"><ellipse cy="4" rx="23" ry="8" fill="#0003"/><path d="M-21 -1v4a21 7 0 0 0 42 0v-4Z" fill="${a.cor}"/><path d="M-21 -1v4a21 7 0 0 0 42 0v-4Z" fill="#0002"/><ellipse cy="-1" rx="21" ry="7" fill="${a.cor}"/></g><g class="corpo"><g class="jeito">${a.arte()}<ellipse class="bocejo" cx="${bx}" cy="${by}" rx="4.500" ry="5.500"/><g class="lagrimas">${olhosX.map((x) => `<path d="M${x} ${y}q4.500 6 0 8.500-4.500-2.500 0-8.500Z"/><path d="M${x} ${y}q4.500 6 0 8.500-4.500-2.500 0-8.500Z"/>`).join('')}</g></g></g>`;
}
export const miniatura = (cor, classe = '') => `<svg class="miniatura ${classe}" viewBox="-28 -62 56 76" aria-hidden="true">${animal(cor)}</svg>`;
