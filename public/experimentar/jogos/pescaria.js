import { bichoFeliz, tocar } from '../js/som.js';
import { acao, bicho, esc, figura, pintar, plural, vibrar } from '../js/util.js';
import { PESCA } from './pescaria-dados.js';

export const SONS = ['mergulho', 'agua', 'sineta', 'rasgo'];
const kg = (v) => `${v.toFixed(1).replace('.', ',')} kg`;

// Peixe de lado, olhando para a esquerda, em 200 x 100.
export function peixe(id) {
  const p = PESCA[id];
  if (p.figura) return figura(p.figura, 'peixe');
  const a = 30 * (p.alto ?? 1), pintas = p.pintas ? [[60, 40], [78, 34], [96, 38], [114, 36], [70, 52], [90, 50], [110, 50], [128, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#33383a"/>`).join('') : '';
  return `<svg class="peixe" viewBox="0 0 200 100" aria-hidden="true"><path d="M146 50L190 ${50 - a}Q178 50 190 ${50 + a}Z" fill="${p.nadadeira}"/><path d="M70 ${54 - a}Q100 ${36 - a} 124 ${58 - a}Z" fill="${p.nadadeira}"/><path d="M8 52Q40 ${50 - a * 1.25} 92 ${50 - a}Q132 ${50 - a * 0.6} 156 50Q132 ${50 + a * 0.6} 92 ${50 + a}Q40 ${50 + a * 1.2} 8 52Z" fill="${p.corpo}"/><path d="M8 52Q40 ${50 - a * 1.25} 92 ${50 - a}Q132 ${50 - a * 0.6} 156 50Q90 ${50 - a * 0.35} 8 52Z" fill="${p.dorso}"/>${pintas}<path d="M74 58l22 ${a * 0.6} -4-${a * 0.7}Z" fill="${p.nadadeira}"/><path d="M50 ${50 - a * 0.7}Q60 50 50 ${50 + a * 0.7}" fill="none" stroke="#0004" stroke-width="3"/><circle cx="30" cy="46" r="6" fill="#fff"/><circle cx="29" cy="46" r="3.4" fill="#16181c"/>${p.bigode ? '<path d="M12 56Q0 66 4 80M16 58Q14 72 24 82" fill="none" stroke="#33383a" stroke-width="2.500"/>' : ''}</svg>`;
}

export function tv(no) {
  const nadam = [['lambari', 430, 90, 19, 0], ['pacu', 610, 170, 31, -9], ['dourado', 690, 210, 24, -15], ['piapara', 520, 130, 27, -20], ['pintado', 800, 250, 38, -6], ['lambari', 460, 80, 17, -12], ['jau', 870, 300, 52, -30]];
  no.innerHTML = `<div class="tarde"><i class="solzinho"></i><div class="margem"></div></div><div class="rio"></div>${nadam.map(([id, y, w, s, d]) => `<div class="nada" style="top:${y}px;width:${w}px;animation-duration:${s}s;animation-delay:${d}s">${peixe(id)}</div>`).join('')}
    <div class="barcos"></div><div class="topo-rio"><span class="hora"></span><p class="maior"></p></div>`;
  const barcos = no.querySelector('.barcos');
  let feito = false;
  return {
    atualizar({ g, jogadores }) {
      const passo = 1920 / jogadores.length;
      if (!feito) {
        feito = true;
        barcos.innerHTML = jogadores.map((p, j) => `<div class="barco" style="left:${passo * (j + 0.5)}px;--vao:${Math.min(300, passo - 12)}px"><div class="linha"><i></i></div><div class="anzol"></div><div class="casco">${bicho(p.bicho)}<svg viewBox="0 0 200 60" aria-hidden="true"><path d="M4 6H196Q184 54 150 56H50Q16 54 4 6Z" fill="${j % 2 ? '#c9502a' : '#e9b949'}"/><path d="M4 6H196L193 18H7Z" fill="#fff"/></svg></div><div class="quem"><b>${esc(p.nome)}</b><span></span></div><div class="peguei"></div></div>`).join('');
      }
      g.p.forEach((p, j) => {
        const b = barcos.children[j], naAgua = p.fase !== 'pronto', fundo = naAgua ? (70 + p.fundo * 480) * (1 - p.puxado * 0.9) : 0;
        b.dataset.fase = p.fase;
        b.querySelector('.linha').style.transform = `scaleY(${(fundo / 560).toFixed(3)})`;
        b.querySelector('.anzol').style.transform = `translate(-50%, ${fundo.toFixed(0)}px)`;
        pintar(b.querySelector('.anzol'), p.fase === 'fisgou' ? '<b>!</b>' : p.fase === 'briga' ? '<i class="sombra"></i>' : naAgua ? '<i class="boia"></i>' : '');
        pintar(b.querySelector('.quem span'), kg(p.total));
      });
      pintar(no.querySelector('.hora'), `<span data-ate="${g.ate}" data-minutos></span>`);
      pintar(no.querySelector('.maior'), g.maior ? `Maior até agora: ${PESCA[g.maior.id].nome} de ${kg(g.maior.kg)}, de ${esc(jogadores[g.maior.j].nome)}` : 'Quem pega o primeiro?');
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
  no.innerHTML = '<header class="balde"></header><div class="agua-celular"><div class="medidor" hidden><i></i><b></b></div><div class="puxada" hidden><i></i></div><p class="diz"></p><div class="trofeu"></div></div><button type="button" class="acao"></button>';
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
      pintar($('.balde'), `<b>${kg(g.total)}</b><span data-ate="${g.ate}" data-minutos></span>`);
      medidor.hidden = !['pronto', 'briga'].includes(g.fase); puxada.hidden = g.fase !== 'briga';
      if (antes !== g.fase && g.fase === 'pronto') medidor.querySelector('i').style.transform = 'scaleY(0)';
      if (g.fase === 'pronto') { medidor.classList.remove('perigo'); medidor.querySelector('b').textContent = 'Fundo'; }
      pintar($('.diz'), { pronto: g.aviso || 'Segure o botão e solte na profundidade que quiser.', espera: 'Espere a fisgada. Não puxe antes!', fisgou: 'Fisgou! Agora!', briga: 'Segure para puxar. Solte se a linha ficar vermelha.' }[g.fase]);
      pintar(botao, { pronto: 'Lançar', espera: 'Fisgar', fisgou: 'Fisgar!', briga: 'Puxar' }[g.fase]);
    },
    evento(nome, d) {
      if (nome === 'fisgou') vibrar([120, 60, 120]);
      if (nome === 'pegou') $('.trofeu').innerHTML = `${peixe(d.id)}<b>${PESCA[d.id].nome}</b>`;
    },
  };
}
