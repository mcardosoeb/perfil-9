import { bichoTriste, tocar } from '../js/som.js';
import { acao, bicho, esc, figura, pintar, plural, vibrar } from '../js/util.js';

export const SONS = ['carimbo', 'papel', 'sino', 'fogos', 'rasgo', 'tecla'];
const LETRAS = 'ABCDEF', casa = (c) => `${LETRAS[c % 6]}${Math.floor(c / 6) + 1}`;
const DESENHO = { mata: 'deciduous-tree', coqueiro: 'palm-tree', pedra: 'rock' };
const NOME = { praia: 'Praia', mata: 'Mata', pedra: 'Pedras', coqueiro: 'Coqueiros' };
const lote = (t, cavada, mais = '') => `<div class="lote ${t} ${cavada ? 'cavada' : ''}">${cavada ? '<i class="buraco"></i>' : DESENHO[t] ? figura(DESENHO[t]) : ''}${mais}</div>`;

export function tv(no) {
  no.innerHTML = `<div class="ilha"><div class="colunas">${[...LETRAS].map((l) => `<b>${l}</b>`).join('')}</div><div class="linhas">${[1, 2, 3, 4, 5, 6].map((l) => `<b>${l}</b>`).join('')}</div><div class="areia"></div></div><aside><h2 class="titulo-mapa"></h2><ul class="piratas"></ul></aside>`;
  return {
    atualizar({ g, jogadores }) {
      const aqui = (c) => g.passo === 'revela' ? g.resultado.filter((r) => r.casa === c) : [];
      pintar(no.querySelector('.areia'), g.terreno.map((t, c) => {
        const r = aqui(c), que = r[0]?.que;
        const achado = que && que !== 'nada' ? figura({ tesouro: 'crown', moeda: 'coin', armadilha: 'mouse-trap' }[que], 'achado') : '';
        return lote(t, g.cavadas.includes(c), r.length ? `<div class="cavando">${r.map(({ j }) => bicho(jogadores[j].bicho)).join('')}${achado}</div>` : '');
      }).join(''));
      pintar(no.querySelector('.titulo-mapa'), g.passo === 'revela' ? (g.resultado.some((r) => r.que === 'tesouro') ? `Acharam o ${g.achados ? 'segundo' : 'primeiro'} tesouro!` : 'Todo mundo cavando…') : `Rodada ${g.rodada} de ${g.rodadas} <span data-ate="${g.ate}"></span><small>${g.achados ? 'Falta um tesouro. As pistas são novas.' : 'São dois tesouros, um de cada vez.'}</small>`);
      const oque = (j) => { const r = g.resultado.find((x) => x.j === j); return r && { tesouro: `Achou o tesouro! +${r.ouro}`, moeda: `Achou moedas, +${r.ouro}`, armadilha: `Caiu na armadilha de ${jogadores[r.dona]?.nome}!`, nada: `Cavou em ${casa(r.casa)}: nada` }[r.que]; };
      pintar(no.querySelector('.piratas'), jogadores.map((p, j) => `<li class="${g.prontos[j] ? 'pronto' : ''}">${bicho(p.bicho)}<div><b>${esc(p.nome)}</b><p>${g.passo === 'revela' ? esc(oque(j) ?? '…') : g.falas[j] ? `“${esc(g.falas[j])}”` : g.preso[j] ? 'Preso: perde esta vez.' : g.prontos[j] ? 'Já escolheu.' : 'Pensando…'}</p></div><strong>${figura('coin')}${g.ouro[j]}</strong></li>`).join(''));
    },
    evento(nome, d, { jogadores }) {
      if (nome === 'escolheu') tocar('carimbo', { volume: 0.5 });
      if (nome === 'falou') tocar('papel', { volume: 0.6 });
      if (nome === 'cavou') tocar('rasgo', { volume: 0.7 });
      if (nome === 'armadilha') tocar('sino');
      if (nome === 'tesouro') { tocar('fogos'); tocar('palmas'); }
    },
  };
}

export function celular(no, { mandar }) {
  no.innerHTML = '<section class="pergaminho"></section><section class="mapinha"></section><div class="confirma"></div><section class="contar"></section>';
  let modo = 'cavar', alvo = null, g = null, rodada = 0;
  const $ = (s) => no.querySelector(s);
  no.addEventListener('click', (ev) => {
    const m = ev.target.closest('[data-modo]'), c = ev.target.closest('[data-casa]');
    if (m) { modo = m.dataset.modo; desenhar(); }
    if (c) { alvo = Number(c.dataset.casa); vibrar(12); desenhar(); }
    if (ev.target.closest('.vai')) mandar({ tipo: 'escolher', modo, casa: alvo });
    if (ev.target.closest('.fala-ja')) mandar({ tipo: 'falar', sim: $('[name=sim]').value === '1', lugar: $('[name=lugar]').value });
  });
  function desenhar() {
    const escolhe = g.passo === 'escolha' && !g.preso && !g.escolha, r = g.resultado[0];
    pintar($('.pergaminho'), `<header><b>${figura('coin')} ${g.ouro}</b><span>Rodada ${g.rodada}</span>${g.passo === 'escolha' ? `<span data-ate="${g.ate}"></span>` : ''}</header><p class="pista">${esc(g.sabe[0])}</p>${g.sabe.slice(1).slice(-4).map((s) => `<p>${esc(s)}</p>`).join('')}`);
    pintar($('.mapinha'), g.terreno.map((t, c) => `<button type="button" data-casa="${c}" class="${c === (g.escolha?.casa ?? alvo) ? 'alvo' : ''}" aria-label="${casa(c)}, ${NOME[t]}" ${g.cavadas.includes(c) || !escolhe ? 'disabled' : ''}>${lote(t, g.cavadas.includes(c), `<small>${casa(c)}</small>${g.minhas.includes(c) ? figura('mouse-trap', 'minha') : ''}`)}</button>`).join(''));
    pintar($('.confirma'), g.passo === 'revela' ? `<p>${r ? { tesouro: `Você achou o tesouro! +${r.ouro}`, moeda: `Moedas! +${r.ouro}`, armadilha: 'Armadilha! Você perde a próxima vez.', nada: 'Nada aqui. Veja a dica nova lá em cima.' }[r.que] : 'Olhe a TV.'}</p>` : g.preso ? '<p>Você caiu na armadilha e perde esta vez. Mas ainda pode falar.</p>' : g.escolha ? `<p>${g.escolha.modo === 'cavar' ? 'Você vai cavar em' : 'Armadilha escondida em'} ${casa(g.escolha.casa)}. Espere os outros.</p>`
      : `<div class="modos"><button type="button" data-modo="cavar" aria-pressed="${modo === 'cavar'}">${figura('pick')}Cavar</button><button type="button" data-modo="armadilha" aria-pressed="${modo === 'armadilha'}" ${g.restam ? '' : 'disabled'}>${figura('mouse-trap')}Armadilha (${g.restam})</button></div><button type="button" class="vai" ${alvo === null || g.cavadas.includes(alvo) ? 'disabled' : ''}>${alvo === null ? 'Toque numa casa do mapa' : `${modo === 'cavar' ? 'Cavar em' : 'Esconder em'} ${casa(alvo)}`}</button>`);
    if (g.passo !== 'escolha') pintar($('.contar'), '');
    else if (g.falou) pintar($('.contar'), `<p>Você disse para todos: “${esc(g.falou)}”</p>`);
    else pintar($('.contar'), `<h2>Contar para todos</h2><p>Verdade ou mentira, você escolhe.</p><div class="frase-feita"><select name="sim" aria-label="Está ou não está"><option value="1">O tesouro está</option><option value="0">O tesouro não está</option></select><select name="lugar" aria-label="Lugar">${g.lugares.map(([id, t]) => `<option value="${id}">${t}</option>`).join('')}</select><button type="button" class="fala-ja">Falar</button></div>`);
  }
  return {
    atualizar(e) { ({ g } = e); if (g.rodada !== rodada) { rodada = g.rodada; alvo = null; modo = 'cavar'; } desenhar(); },
    evento(nome) { if (nome === 'tesouro') vibrar([80, 50, 80, 50, 200]); else if (nome === 'armadilha') vibrar(300); else vibrar(40); },
  };
}
