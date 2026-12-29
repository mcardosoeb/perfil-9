// O tabuleiro: as peças são imagens que o dono gerou (pasta pecas); as letras, o tempo e os textos são desenhados por cima.
// As teclas de 'tecla-azul' e 'tecla-baixa' são a mesma peça, tingida.
import { LETRAS } from './regras.js';

const C = 500, R_DISCO = 388, R_TECLA = 429, L = 119, A = 140; // raio do disco, do meio das teclas e tamanho da tecla
const CALCOS = 5, POR_VAO = 2, FOLGA = 11.5; // o anel azul aparece entre os calços; cada vão apaga em 2 pedaços
const PASSOS = CALCOS * POR_VAO;
const peca = (nome) => new URL(`pecas/${nome}.webp`, import.meta.url).href;
const ponto = (r, graus) => { const a = (graus - 90) * Math.PI / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)].map((n) => n.toFixed(1)).join(' '); };
const setor = (r1, r2, a, b) => `M${ponto(r2, a)}A${r2} ${r2} 0 0 1 ${ponto(r2, b)}L${ponto(r1, b)}A${r1} ${r1} 0 0 0 ${ponto(r1, a)}Z`;
const imagem = (nome, x, y, w, h, mais = '') => `<image href="${peca(nome)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" ${mais}/>`;

function tecla(letra, { x, y, giro = 0, l = L, a = A }) {
  const face = (nome) => imagem(nome, x - l / 2, y - a / 2, l, a, `class="${nome}"`), giros = `transform="rotate(${giro} ${x} ${y})"`;
  // A sombra cai sempre para baixo da tela; por isso o deslocamento fica fora do giro.
  return `<g class="tecla" data-letra="${letra}" role="button" tabindex="0" aria-label="Letra ${letra}">
    <g class="sombra" transform="translate(3 9)"><g ${giros}>${imagem('sombra', x - l * 0.594, y - a * 0.579, l * 1.188, a * 1.158)}</g></g>
    <g class="topo"><g ${giros}>${face('tecla')}${face('tecla-azul')}${face('tecla-baixa')}</g>
    <text x="${x}" y="${y}" data-giro="${giro}" dy=".36em" style="font-size:${Math.round(Math.min(l, a) * 0.62)}px">${letra}</text></g></g>`;
}
const emCirculo = (r, n, i, mais) => { const giro = -i * 360 / n, [x, y] = ponto(r, giro).split(' ').map(Number); return { x, y, giro, ...mais }; };

// As telas. Cada uma diz o tamanho do quadro, onde fica cada tecla e onde fica o disco com o botão ([x, y, escala]).
// 'roda' é a do brinquedo, para o tablet no meio da mesa. As outras têm teclas maiores e letras de pé, para aparelho pequeno.
const TELAS = {
  roda: () => ({ quadro: [1000, 1020], disco: [C, C, 1], onde: (i) => emCirculo(R_TECLA, LETRAS.length, i) }),
  // Duas voltas: A a N por fora, O a V por dentro, no sentido do relógio.
  voltas: () => ({ quadro: [1000, 1010], disco: [C, C, 0.8], liso: true, onde: (i) => (i < 13 ? emCirculo(412, 13, -i, { l: 156, a: 152 }) : emCirculo(249, 7, 13 - i, { l: 150, a: 148 })) }),
  teclado: (deitado) => ({ quadro: deitado ? [1580, 780] : [1000, 1350], disco: deitado ? [1290, 385, 0.72] : [500, 1060, 0.72],
    onde: (i) => ({ x: 100 + (i % 5) * 200, y: 97 + Math.floor(i / 5) * 191, l: 188, a: 180 }) }),
  // Letras em volta da tela, no sentido do relógio; a carta e o nome ficam dentro (.dentro, no CSS).
  borda: (deitado) => {
    const [c, f] = deitado ? [7, 5] : [5, 7];
    const casas = [...Array.from({ length: c }, (_, i) => [i, 0]), ...Array.from({ length: f - 2 }, (_, i) => [c - 1, i + 1]), ...Array.from({ length: c }, (_, i) => [c - 1 - i, f - 1]), ...Array.from({ length: f - 2 }, (_, i) => [0, f - 2 - i])];
    return { quadro: [c * 200, f * 200 + 10], disco: deitado ? [895, 500, 0.74] : [500, 900, 0.74], onde: (i) => ({ x: 100 + casas[i][0] * 200, y: 100 + casas[i][1] * 200, l: 186, a: 186 }) };
  },
};

export function montarRoda(caixa, tela = 'roda', deitado = false) {
  const { quadro, disco: [dx, dy, escala], liso, onde } = TELAS[tela](deitado), noDisco = `transform="translate(${dx} ${dy}) scale(${escala}) translate(${-C} ${-C})"`;
  const [r1, r2, folga] = liso ? [172, 207, 1.5] : [238, 289, FOLGA];
  const vao = 360 / CALCOS, passo = (vao - 2 * folga) / POR_VAO;
  const pedacos = Array.from({ length: PASSOS }, (_, i) => {
    const a = Math.floor(i / POR_VAO) * vao + folga + (i % POR_VAO) * passo;
    return `<path class="pedaco" d="${setor(r1, r2, a, a + passo + (i % POR_VAO ? 0 : 0.3))}"/>`;
  }).join('');
  caixa.innerHTML = `<svg viewBox="0 0 ${quadro.join(' ')}" class="${tela === 'roda' ? '' : 'pequena'}" role="group" aria-label="Roda de letras">
    <defs><radialGradient id="chao"><stop offset=".78" stop-color="#3a424c" stop-opacity=".38"/><stop offset="1" stop-color="#3a424c" stop-opacity="0"/></radialGradient></defs>
    ${liso ? `<circle cx="${C}" cy="${C}" r="496" fill="#c51c17"/><circle cx="${C}" cy="${C}" r="488" fill="#dc2a22"/>` : ''}
    <g ${noDisco}>${liso ? `<circle cx="${C}" cy="${C}" r="207" fill="#1d6fd8"/>` : `<ellipse cx="${C + 4}" cy="${C + 20}" rx="500" ry="498" fill="url(#chao)" ${tela === 'roda' ? '' : 'opacity="0"'}/>${imagem('disco', C - R_DISCO, C - R_DISCO, R_DISCO * 2, R_DISCO * 2)}`}<g class="anel">${pedacos}</g></g>
    <g class="teclas">${LETRAS.map((l, i) => tecla(l, onde(i))).join('')}</g>
    <g ${noDisco}>
    <g class="botao" role="button" tabindex="0">
      <circle cx="${C + 3}" cy="${C + 12}" r="170" fill="url(#chao)"/>
      <g class="topo">${imagem('botao', C - 162, C - 162, 324, 324)}
        <text class="grande" x="${C}" y="${C - 14}" dy=".36em"></text><text class="pequeno" x="${C}" y="${C + 76}"></text></g>
    </g></g>
  </svg>`;
  const svg = caixa.firstElementChild, teclas = new Map([...svg.querySelectorAll('.tecla')].map((t) => [t.dataset.letra, t]));
  const pedacosEl = [...svg.querySelectorAll('.pedaco')], botao = svg.querySelector('.botao');
  const grande = botao.querySelector('.grande'), pequeno = botao.querySelector('.pequeno');
  return {
    svg, teclas, botao,
    // Letras viradas para quem está em volta da mesa, ou todas de pé.
    virar(emVolta) {
      for (const t of svg.querySelectorAll('.tecla text')) {
        const giro = Number(t.dataset.giro);
        t.setAttribute('transform', emVolta ? `rotate(${giro + 180} ${t.getAttribute('x')} ${t.getAttribute('y')})` : '');
      }
    },
    tempo(parte) { const acesos = Math.ceil(parte * PASSOS - 1e-6); pedacosEl.forEach((p, i) => p.classList.toggle('apagado', i < PASSOS - acesos)); },
    escrever(texto, legenda, curta = legenda) {
      if (tela !== 'roda') legenda = curta;
      if (grande.textContent !== texto) grande.textContent = texto;
      if (pequeno.textContent !== legenda) pequeno.textContent = legenda;
      grande.classList.toggle('palavra', texto.length > 2);
      botao.setAttribute('aria-label', `${texto} ${legenda}`.trim());
    },
  };
}
