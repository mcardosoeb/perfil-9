// O tabuleiro, em SVG: 20 teclas em volta do disco vermelho, o anel azul que mostra o tempo e o botão do meio.
// A espessura das peças é a mesma forma repetida para baixo, para o relevo apontar sempre para o mesmo lado.
import { LETRAS } from './regras.js';

const C = 500, PASSOS = 10; // o anel azul apaga em 10 pedaços
const ponto = (r, graus) => { const a = (graus - 90) * Math.PI / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)].map((n) => n.toFixed(1)).join(' '); };
const setor = (r1, r2, a, b) => `M${ponto(r2, a)}A${r2} ${r2} 0 0 1 ${ponto(r2, b)}L${ponto(r1, b)}A${r1} ${r1} 0 0 0 ${ponto(r1, a)}Z`;
const relevo = (forma, altura, passo = 2) => Array.from({ length: Math.ceil(altura / passo) }, (_, i) => `<g transform="translate(0 ${altura - i * passo})">${forma}</g>`).join('');

const TECLA = 'M435 14Q437 4 449 4H551Q563 4 565 14L557 108Q555 124 539 124H461Q445 124 443 108Z';

function tecla(letra, i) {
  const giro = -i * 360 / LETRAS.length, forma = (cor) => `<path d="${TECLA}" transform="rotate(${giro} ${C} ${C})" fill="${cor}"/>`;
  const [x, y] = ponto(430, giro).split(' ');
  return `<g class="tecla" data-letra="${letra}" role="button" tabindex="0" aria-label="Letra ${letra}">
    <g class="lado">${relevo(forma('#b9bfc7'), 20)}</g>
    <g class="topo">${forma('#fdfdfd')}<path d="${TECLA}" transform="rotate(${giro} ${C} ${C}) translate(50 7) scale(.9)" fill="url(#brilho)"/>
    <text x="${x}" y="${y}" data-giro="${giro}" dy=".36em">${letra}</text></g></g>`;
}

export function montarRoda(caixa) {
  const calco = (a, cor) => `<path d="${setor(150, 296, a - 13, a + 13)}" fill="${cor}" stroke="${cor}" stroke-width="16" stroke-linejoin="round"/>`;
  const pinos = [36, 108, 180, 252, 324].map((a) => a - 36);
  const pedacos = Array.from({ length: PASSOS }, (_, i) => `<path class="pedaco" d="${setor(192, 268, i * 36, (i + 1) * 36 + 0.4)}"/>`).join('');
  caixa.innerHTML = `<svg viewBox="0 0 1000 1030" role="group" aria-label="Roda de letras">
    <defs>
      <radialGradient id="disco" cx=".42" cy=".34" r=".75"><stop offset="0" stop-color="#f2453b"/><stop offset=".6" stop-color="#df231d"/><stop offset="1" stop-color="#c81a17"/></radialGradient>
      <linearGradient id="brilho" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#eceff2"/></linearGradient>
      <radialGradient id="miolo" cx=".42" cy=".34" r=".8"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e3e7eb"/></radialGradient>
      <radialGradient id="chao"><stop offset=".82" stop-color="#5a636e" stop-opacity=".34"/><stop offset="1" stop-color="#5a636e" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="${C}" cy="528" rx="500" ry="500" fill="url(#chao)"/>
    ${relevo(`<circle cx="${C}" cy="${C}" r="392" fill="#8f1210"/>`, 24, 6)}
    <circle cx="${C}" cy="${C}" r="392" fill="#b81713"/>
    <g class="teclas">${LETRAS.map(tecla).join('')}</g>
    ${relevo(`<circle cx="${C}" cy="${C}" r="366" fill="#a81512"/>`, 12, 3)}
    <circle cx="${C}" cy="${C}" r="366" fill="url(#disco)"/>
    <circle cx="${C}" cy="${C}" r="361" fill="none" stroke="#ff7a6e" stroke-opacity=".5" stroke-width="3"/>
    <circle cx="${C}" cy="${C}" r="230" fill="none" stroke="#8f1210" stroke-width="86"/>
    <circle cx="${C}" cy="${C + 3}" r="230" fill="none" stroke="#143f7c" stroke-width="76"/>
    <g class="anel">${pedacos}</g>
    ${pinos.map((a) => { const f = (cor) => `<path d="${setor(186, 274, a + 36 - 5, a + 36 + 5)}" fill="${cor}" stroke="${cor}" stroke-width="6" stroke-linejoin="round"/>`; return `${relevo(f('#0f3f8a'), 12, 3)}${f('#3b8cf0')}`; }).join('')}
    ${pinos.map((a) => `${relevo(calco(a, '#8f1210'), 16)}${calco(a, '#ee3a31')}`).join('')}
    <circle cx="${C}" cy="${C + 6}" r="158" fill="#a81512"/>
    <g class="botao" role="button" tabindex="0">
      <g class="lado">${relevo(`<circle cx="${C}" cy="${C}" r="146" fill="#b3bac3"/>`, 26, 3)}</g>
      <g class="topo"><circle cx="${C}" cy="${C}" r="146" fill="#fff"/><circle cx="${C}" cy="${C + 3}" r="136" fill="url(#miolo)"/>
        <text class="grande" x="${C}" y="${C - 12}" dy=".36em"></text><text class="pequeno" x="${C}" y="${C + 84}"></text></g>
    </g>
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
    escrever(texto, legenda) {
      if (grande.textContent !== texto) grande.textContent = texto;
      if (pequeno.textContent !== legenda) pequeno.textContent = legenda;
      grande.classList.toggle('palavra', texto.length > 2);
      botao.setAttribute('aria-label', `${texto} ${legenda}`.trim());
    },
  };
}
