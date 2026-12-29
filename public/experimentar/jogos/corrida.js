import { bichoFeliz, bichoTriste, tocar } from '../js/som.js';
import { acao, bicho, esc, figura, pintar, vibrar } from '../js/util.js';

export const SONS = ['tique', 'cesto', 'papel', 'fogos', 'tecla'];
const METRO = 30, OLHO = 1050; // pixels por metro; onde fica o líder na tela

export function tv(no, { agora }) {
  no.innerHTML = '<div class="ceu"><div class="mata"></div></div><div class="chao"><div class="mundo"></div></div><div class="faixa"></div><p class="contagem"></p>';
  const mundo = no.querySelector('.mundo'), mata = no.querySelector('.mata'), faixa = no.querySelector('.faixa'), contagem = no.querySelector('.contagem');
  let g = null, quando = 0, corredores = [], pontos = [], xs = [], camera = 0, faixaAltura = 0, dito = '', ultimo = 0, cascas = '';
  function montar(estado) {
    ({ g } = estado);
    faixaAltura = 760 / estado.jogadores.length;
    const raia = (j) => j * faixaAltura, tam = Math.min(faixaAltura * 0.95, 190);
    mundo.innerHTML = `${estado.jogadores.map((_, j) => `<div class="raia ${j % 2 ? 'par' : ''}" style="top:${raia(j)}px;height:${faixaAltura}px"></div>`).join('')}
      <div class="chegada" style="left:${g.pista * METRO}px"></div>
      ${Array.from({ length: Math.floor(g.pista / 100) }, (_, i) => `<b class="metros" style="left:${(i + 1) * 100 * METRO}px">${g.pista - (i + 1) * 100} m</b>`).join('')}
      ${estado.jogadores.map((_, j) => g.obstaculos.map((o) => `<img class="obst" src="/experimentar/figuras/${o.tipo}.svg" alt="" style="left:${o.x * METRO}px;top:${raia(j) + faixaAltura - tam * 0.52}px;width:${tam * 0.48}px">`).join('') + g.bananas.map((x) => `<img class="premio" src="/experimentar/figuras/banana.svg" alt="" style="left:${x * METRO}px;top:${raia(j) + faixaAltura * 0.2}px;width:${tam * 0.36}px">`).join('')).join('')}
      <div class="cascas"></div>
      ${estado.jogadores.map((p, j) => `<div class="corredor" style="top:${raia(j) + faixaAltura - tam * 1.12}px;width:${tam * 0.82}px"><div class="salto"><div class="passo">${bicho(p.bicho)}</div></div><b>${esc(p.nome)}</b></div>`).join('')}`;
    faixa.innerHTML = `<i></i>${estado.jogadores.map((p) => `<span>${bicho(p.bicho)}</span>`).join('')}`;
    corredores = [...mundo.querySelectorAll('.corredor')];
    pontos = [...faixa.querySelectorAll('span')];
    xs = g.c.map((c) => c.x);
  }
  return {
    atualizar(estado) {
      if (!g) montar(estado);
      ({ g } = estado); quando = agora();
      g.c.forEach((c, j) => { corredores[j].classList.toggle('noar', c.ar); corredores[j].classList.toggle('tonto', c.tonto); corredores[j].classList.toggle('correndo', c.v > 1.5); });
      const html = g.cascas.map((k) => `<img class="obst casca" src="/experimentar/figuras/banana.svg" alt="" style="left:${k.x * METRO}px;top:${(k.pista + 1) * faixaAltura - 62}px;width:62px">`).join('');
      if (html !== cascas) { cascas = html; mundo.querySelector('.cascas').innerHTML = html; }
    },
    quadro(t) {
      if (!g) return;
      const dt = Math.min(0.1, Math.max(0, t - ultimo)); ultimo = t;
      const falta = Math.ceil(g.largada - t), texto = falta > 0 ? String(Math.min(3, falta)) : t < g.largada + 1 ? 'Já!' : '';
      if (texto !== dito) { dito = texto; contagem.textContent = texto; if (texto) tocar(texto === 'Já!' ? 'tambor' : 'tique'); }
      const passou = Math.min(0.3, t - quando);
      let lider = 0;
      xs = xs.map((x, j) => { const alvo = g.c[j].x + g.c[j].v * passou, novo = Math.max(x, x + (alvo - x) * Math.min(1, dt * 9)); lider = Math.max(lider, novo); return novo; });
      camera += (Math.max(-10, Math.min(g.pista - 24, lider - OLHO / METRO)) - camera) * Math.min(1, dt * 5 || 1);
      mundo.style.transform = `translate3d(${(-camera * METRO).toFixed(1)}px,0,0)`;
      mata.style.transform = `translate3d(${(-(camera * 7) % 480).toFixed(1)}px,0,0)`;
      // Quem fica para trás continua na beirada da tela, com a distância.
      xs.forEach((x, j) => { const preso = Math.max(x, camera + 1.5); corredores[j].style.transform = `translate3d(${(preso * METRO).toFixed(1)}px,0,0) translateX(-50%)`; corredores[j].classList.toggle('longe', x < camera + 1); pontos[j].style.transform = `translate3d(${(Math.min(1, x / g.pista) * 1560).toFixed(1)}px,0,0)`; });
    },
    evento(nome, d, { jogadores }) {
      if (nome === 'tropecou') { tocar('papel'); bichoTriste(jogadores[d.j].bicho, 0.5); }
      if (nome === 'jogou') tocar('cesto');
      if (nome === 'chegou') { tocar('fogos'); bichoFeliz(jogadores[d.j].bicho); corredores[d.j].querySelector('b').textContent = `${d.lugar}º ${jogadores[d.j].nome}`; }
    },
  };
}

export function celular(no, { mandar, agora }) {
  no.innerHTML = `<div class="andou"><i></i></div><p class="recado-corrida"></p><button type="button" class="pular" data-toque="pular">Pular</button><button type="button" class="banana" data-toque="banana"></button><button type="button" class="correr" data-toque="correr">Correr</button>`;
  // pointerdown e não click: cada dedo conta na hora, também com dois dedos.
  no.addEventListener('pointerdown', (ev) => { const b = ev.target.closest('[data-toque]'); if (!b || b.disabled) return; ev.preventDefault(); mandar({ tipo: b.dataset.toque }); vibrar(b.dataset.toque === 'correr' ? 8 : 25); b.classList.add('toque'); setTimeout(() => b.classList.remove('toque'), 70); });
  no.addEventListener('contextmenu', (ev) => ev.preventDefault());
  return {
    atualizar({ g, jogadores, eu }) {
      no.querySelector('.andou i').style.transform = `scaleX(${g.andou / 100})`;
      no.classList.toggle('pule', g.pule); no.classList.toggle('tonto', g.tonto);
      pintar(no.querySelector('.recado-corrida'), g.lugar ? `Você chegou em ${g.lugar}º lugar!` : g.tonto ? 'Tropeçou!' : g.pule ? 'Pule!' : agora() < g.largada ? 'Prepare o dedo…' : `Corra, ${esc(jogadores[eu].nome)}!`);
      const b = no.querySelector('.banana');
      b.disabled = !g.bananas;
      pintar(b, `${figura('banana')}<span>${g.bananas ? `Jogar casca (${g.bananas})` : 'Sem banana'}</span>`);
    },
    evento(nome) { if (nome === 'tropecou') vibrar(250); if (nome === 'casca') vibrar([60, 40, 60]); if (nome === 'chegou') vibrar([80, 50, 80, 50, 200]); },
  };
}
