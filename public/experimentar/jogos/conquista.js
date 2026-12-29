import { bichoFeliz, tocar } from '../js/som.js';
import { acao, bicho, esc, pintar, plural, vibrar } from '../js/util.js';
import { CAIXA, CIDADES } from './conquista-mapa.js';

export const SONS = ['carimbo', 'tambor', 'tecla', 'tempo'];
const CORES = ['#d8402f', '#2f7fd0', '#f0b21d', '#2e9a55', '#8a4fc4', '#e8762a'], SEM = '#e7e0cc';
const LETRA = 'ABCD';

export function tv(no) {
  no.innerHTML = `<div class="mapa"><svg viewBox="${CAIXA[0] - 14} ${CAIXA[1] - 14} ${CAIXA[2] + 28} ${CAIXA[3] + 28}" aria-hidden="true"><g class="terras">${CIDADES.map((c, i) => `<path data-c="${i}" d="${c.d}" fill="${SEM}"/>`).join('')}</g><g class="nomes-mapa">${CIDADES.map((c) => `<circle cx="${c.x}" cy="${c.y}" r="4.500"/><text x="${c.x}" y="${c.y + (['Paranaguá', 'Londrina'].includes(c.nome) ? -9 : 19)}" text-anchor="${c.x < 60 ? 'start' : c.x > 600 ? 'end' : 'middle'}">${c.nome}</text>`).join('')}</g></svg></div><section class="quadro"></section><ul class="povos"></ul>`;
  const terras = [...no.querySelectorAll('.terras path')];
  return {
    atualizar({ g, jogadores }) {
      g.donos.forEach((d, c) => { terras[c].setAttribute('fill', d === null ? SEM : CORES[d]); });
      const certa = g.certa !== undefined;
      pintar(no.querySelector('.quadro'), `<p class="qual">Pergunta ${g.numero} de ${g.total}${g.passo === 'pergunta' ? `<span data-ate="${g.ate}"></span>` : ''}</p>` + (g.passo === 'tomar'
        ? `<h2>${g.tomam.length || g.tomadas.length ? 'Hora de conquistar' : 'Ninguém acertou'}</h2><ul class="tomadas">${g.tomadas.map((t) => `<li><i style="background:${CORES[t.j]}"></i>${esc(jogadores[t.j].nome)} tomou ${CIDADES[t.c].nome}${t.de === null ? '' : ` de ${esc(jogadores[t.de].nome)}`}</li>`).join('')}${g.tomam.map((j) => `<li class="falta"><i style="background:${CORES[j]}"></i>${esc(jogadores[j].nome)} está escolhendo…</li>`).join('')}</ul>`
        : `<h2>${esc(g.pergunta)}</h2><ol class="opcoes">${g.opcoes.map((o, i) => `<li class="${certa ? (i === g.certa ? 'certa' : 'apagada') : ''}"><b>${LETRA[i]}</b>${esc(o)}${certa ? `<span>${g.respostas.map((r, j) => (r === i ? bicho(jogadores[j].bicho) : '')).join('')}</span>` : ''}</li>`).join('')}</ol>`));
      pintar(no.querySelector('.povos'), jogadores.map((p, j) => `<li style="--povo:${CORES[j]}" class="${g.passo === 'pergunta' && g.responderam[j] ? 'foi' : ''}">${bicho(p.bicho)}<b>${esc(p.nome)}</b><strong>${g.donos.filter((d) => d === j).length}</strong></li>`).join(''));
    },
    evento(nome, d, { jogadores }) {
      if (nome === 'respondeu') tocar('tecla');
      if (nome === 'resposta') tocar(d.acertos ? 'sobe' : 'tempo');
      if (nome !== 'tomou') return;
      tocar('tambor', { volume: 0.7 }); bichoFeliz(jogadores[d.j].bicho, 0.6);
      terras[d.c].animate?.([{ opacity: 0.1 }, { opacity: 1 }, { opacity: 0.3 }, { opacity: 1 }], 900);
    },
  };
}

export function celular(no) {
  no.innerHTML = '<section class="folha-sul"></section>';
  return {
    atualizar({ g, jogadores, eu }) {
      const cabeca = `<header style="--povo:${CORES[eu]}"><b>${plural(g.cidades, 'cidade', 'cidades')}</b>${g.passo === 'resposta' ? '' : `<span data-ate="${g.ate}"></span>`}</header>`;
      const acertei = g.minha === g.certa && g.minha !== null;
      pintar(no.firstElementChild, cabeca + (g.passo === 'pergunta' || g.passo === 'resposta'
        ? `<h2>${esc(g.pergunta)}</h2><div class="alternativas">${g.opcoes.map((o, r) => `<button type="button" ${acao({ tipo: 'responder', r })} class="${g.minha === r ? 'minha' : ''} ${g.certa === r ? 'certa' : ''}" ${g.minha !== null || g.passo === 'resposta' ? 'disabled' : ''}><b>${LETRA[r]}</b>${esc(o)}</button>`).join('')}</div><p>${g.passo === 'resposta' ? (acertei ? 'Acertou! Já vai escolher uma cidade.' : 'Não foi dessa vez.') : g.minha !== null ? 'Resposta guardada. Espere os outros.' : ''}</p>`
        : g.alvos.length ? `<h2>Que cidade você toma?</h2><div class="alternativas">${g.alvos.map((c) => `<button type="button" ${acao({ tipo: 'tomar', c })}><i style="background:${g.donos[c] === null ? SEM : CORES[g.donos[c]]}"></i>${CIDADES[c].nome}<small>${g.donos[c] === null ? 'sem dono' : esc(jogadores[g.donos[c]].nome)}</small></button>`).join('')}</div>`
          : `<h2>${g.tomei !== null ? `${CIDADES[g.tomei].nome} é sua!` : acertei ? 'Todas as cidades que você podia tomar estão protegidas.' : 'Segure as pontas!'}</h2><p>Olhe a TV: os outros estão escolhendo.</p>`));
    },
    evento(nome) { vibrar(nome === 'certo' ? [50, 40, 50] : 180); },
  };
}
