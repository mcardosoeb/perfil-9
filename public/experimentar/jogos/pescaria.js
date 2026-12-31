import { bichoFeliz, tocar } from '../js/som.js';
import { bicho, esc, guardar, lembrar, pintar, vibrar } from '../js/util.js';
import { PESCA } from './pescaria-dados.js';

export const SONS = ['mergulho', 'sineta', 'rasgo'];
export const kg = (v) => `${v.toFixed(1).replace('.', ',')} kg`;
const peca = (nome, classe = '') => `<img class="${classe}" src="/experimentar/pecas/pescaria/${nome}.webp" alt="" draggable="false">`;
export const peixe = (id) => peca(id, 'peixe');
for (const nome of ['sombra', 'anzol', 'boia', ...Object.keys(PESCA)]) new Image().src = `/experimentar/pecas/pescaria/${nome}.webp`; // para não piscar na primeira fisgada

// O maior peixe já pego nesta TV, por gente de verdade. Fica só no aparelho.
const recorde = () => lembrar('recorde.pescaria');
const contar = (r) => `${PESCA[r.id].nome} de ${kg(r.kg)}, de ${esc(r.nome)}`;
export const espera = () => (recorde() ? `<p class="recorde">Recorde desta TV: ${contar(recorde())}</p>` : '');

export function resultado(no, { fim, jogadores }) {
  const { maior } = fim[0];
  no.querySelectorAll('.degrau').forEach((d, i) => { d.insertAdjacentHTML('beforeend', `<div class="cesto">${fim[i].balde.map(peixe).join('')}</div>`); });
  if (!maior) return;
  const dono = jogadores[maior.j], r = { id: maior.id, kg: maior.kg, nome: dono.nome }, novo = !dono.robo && r.kg > (recorde()?.kg ?? 0);
  if (novo) guardar('recorde.pescaria', r);
  no.insertAdjacentHTML('beforeend', `<p class="obs">${novo ? 'Novo recorde desta TV' : 'Maior peixe'}: ${contar(r)}</p>`);
}

const PONTA = 118; // altura da ponta da vara sobre a água
export function tv(no) {
  const nadam = [['lambari', 610, 92, 23, 0], ['pacu', 690, 150, 37, -9], ['dourado', 740, 190, 29, -15], ['piapara', 640, 130, 33, -26], ['pintado', 790, 240, 45, -6], ['traira', 730, 150, 35, -20], ['jau', 840, 290, 58, -34]];
  no.innerHTML = `${nadam.map(([id, y, w, s, d]) => `<div class="nada" style="top:${y}px;width:${w}px;animation-duration:${s}s;animation-delay:${d}s">${peixe(id)}</div>`).join('')}
    <div class="barcos"></div><div class="topo-rio"><span class="hora"></span><p class="maior"></p></div>`;
  const barcos = no.querySelector('.barcos');
  let feito = false;
  return {
    atualizar({ g, jogadores }) {
      const passo = 1920 / jogadores.length;
      if (!feito) {
        feito = true;
        barcos.innerHTML = jogadores.map((p, j) => `<div class="barco" style="left:${passo * (j + 0.5)}px;--vao:${Math.min(300, passo - 12)}px"><div class="linha"><i></i></div>${peca('boia', 'boia')}<div class="anzol"></div><div class="casco">${peca('vara', 'vara')}${bicho(p.bicho)}${peca(j % 2 ? 'barco-amarelo' : 'barco-vermelho', 'bote')}</div><div class="quem"><div><b>${esc(p.nome)}</b><span></span></div></div><div class="peguei"></div></div>`).join('');
      }
      g.p.forEach((p, j) => {
        const b = barcos.children[j], naAgua = p.fase !== 'pronto', fundo = naAgua ? PONTA + (60 + p.fundo * 380) * (1 - p.puxado * 0.9) : 46;
        b.dataset.fase = p.fase;
        b.querySelector('.linha').style.transform = `scaleY(${(fundo / 560).toFixed(3)})`;
        b.querySelector('.anzol').style.transform = `translateY(${fundo.toFixed(0)}px)`;
        pintar(b.querySelector('.anzol'), p.fase === 'briga' ? peca('sombra', 'sombra') : `${peca('anzol')}${p.fase === 'fisgou' ? '<b>!</b>' : ''}`);
        pintar(b.querySelector('.quem span'), kg(p.total));
      });
      pintar(no.querySelector('.hora'), `<span data-ate="${g.ate}" data-minutos></span>`);
      pintar(no.querySelector('.maior'), g.maior ? `Maior até agora: ${contar({ ...g.maior, nome: jogadores[g.maior.j].nome })}` : 'Quem pega o primeiro?');
    },
    evento(nome, d, { jogadores }) {
      if (nome === 'lancou') tocar('mergulho', { volume: 0.5 });
      if (nome === 'fisgou') tocar('sineta', { volume: 0.6 });
      if (nome === 'arrebentou') tocar('rasgo');
      if (nome !== 'pegou') return;
      const p = barcos.children[d.j].querySelector('.peguei');
      p.innerHTML = `<div>${peixe(d.id)}<b>${PESCA[d.id].nome}</b>${d.kg ? `<span>${kg(d.kg)}</span>` : ''}</div>`;
      setTimeout(() => { p.innerHTML = ''; }, 2600);
      if (d.kg) bichoFeliz(jogadores[d.j].bicho, 0.6); else tocar('mergulho');
    },
  };
}

export function celular(no, { mandar }) {
  no.innerHTML = '<header class="balde"></header><div class="agua-celular"><div class="medidor" hidden><i></i><b></b></div><div class="puxada" hidden><i></i></div><p class="diz"></p><div class="trofeu"></div><div class="cesto"></div></div><button type="button" class="acao"></button>';
  const $ = (s) => no.querySelector(s), botao = $('.acao'), medidor = $('.medidor'), puxada = $('.puxada');
  let g = null, segura = false, forca = 0, desde = 0, briga = null, ultimo = performance.now(), avisou = 0, vivo = true;
  const soltar = () => {
    if (!segura) return;
    segura = false;
    if (g.fase === 'pronto' && desde) { mandar({ tipo: 'lancar', forca }); vibrar(30); }
    desde = 0;
  };
  botao.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    try { botao.setPointerCapture(ev.pointerId); } catch { /* toque sintético */ }
    segura = true;
    if (g.fase === 'pronto') { desde = performance.now(); $('.trofeu').innerHTML = ''; }
    if (g.fase === 'espera' || g.fase === 'fisgou') { mandar({ tipo: 'fisgar' }); segura = false; }
  });
  for (const t of ['pointerup', 'pointercancel']) botao.addEventListener(t, soltar);
  botao.addEventListener('contextmenu', (ev) => ev.preventDefault());

  function quadro(agora) {
    if (!no.isConnected && !vivo) return;
    vivo = no.isConnected;
    const dt = Math.min(0.1, (agora - ultimo) / 1000); ultimo = agora;
    if (g?.fase === 'pronto' && desde) { const c = ((agora - desde) / 1600) % 2; forca = c > 1 ? 2 - c : c; medidor.querySelector('i').style.transform = `scaleY(${forca})`; medidor.querySelector('b').textContent = forca > 0.75 ? 'No fundo' : forca > 0.4 ? 'No meio' : 'No raso'; }
    if (briga && !briga.fim) {
      briga.onda += dt * (1.6 + briga.forca);
      const tranco = Math.max(0, Math.sin(briga.onda)) * briga.forca;
      if (segura) { briga.tensao += dt * (0.2 + tranco * 0.62); briga.p += dt * (0.3 / (0.55 + briga.forca * 0.5)); } else { briga.tensao -= dt * 0.85; briga.p -= dt * 0.045 * briga.forca; }
      briga.tensao = Math.max(0, briga.tensao); briga.p = Math.max(0, briga.p);
      medidor.querySelector('i').style.transform = `scaleY(${Math.min(1, briga.tensao)})`;
      medidor.classList.toggle('perigo', briga.tensao > 0.7);
      medidor.querySelector('b').textContent = briga.tensao > 0.7 ? 'Solte!' : 'Linha';
      puxada.querySelector('i').style.transform = `scaleX(${Math.min(1, briga.p)})`;
      if (briga.tensao > 0.7 && segura) vibrar(20);
      if (agora - avisou > 250) { avisou = agora; mandar({ tipo: 'puxado', p: briga.p }); }
      if (briga.tensao >= 1 || briga.p >= 1) { briga.fim = true; const ok = briga.p >= 1; setTimeout(() => mandar({ tipo: 'fim', ok }), Math.max(0, 1500 - (agora - briga.desde))); vibrar(ok ? [60, 40, 60] : 300); }
    }
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);

  return {
    atualizar(e) {
      const antes = g?.fase;
      ({ g } = e);
      if (g.fase === 'briga' && briga?.id !== g.briga) { briga = { id: g.briga, forca: g.forca, tensao: 0, p: 0, onda: 0, desde: performance.now() }; segura = false; }
      if (g.fase !== 'briga') briga = null;
      no.dataset.fase = g.fase;
      pintar($('.cesto'), g.balde.slice(-7).map(peixe).join(''));
      pintar($('.balde'), `${peca('balde')}<b>${kg(g.total)}</b><span data-ate="${g.ate}" data-minutos></span>`);
      medidor.hidden = !['pronto', 'briga'].includes(g.fase); puxada.hidden = g.fase !== 'briga';
      if (antes !== g.fase && g.fase === 'pronto') medidor.querySelector('i').style.transform = 'scaleY(0)';
      if (g.fase === 'pronto') { medidor.classList.remove('perigo'); medidor.querySelector('b').textContent = 'Fundo'; }
      pintar($('.diz'), { pronto: g.aviso || 'Segure o botão e solte na profundidade que quiser.', espera: 'Espere a fisgada. Não puxe antes!', fisgou: 'Fisgou! Agora!', briga: 'Segure para puxar. Solte se a linha ficar vermelha.' }[g.fase]);
      pintar(botao, { pronto: 'Lançar', espera: 'Fisgar', fisgou: 'Fisgar!', briga: 'Puxar' }[g.fase]);
    },
    evento(nome, d) {
      if (nome === 'fisgou') vibrar([120, 60, 120]);
      if (nome === 'pegou') $('.trofeu').innerHTML = `${peixe(d.id)}`;
    },
  };
}
