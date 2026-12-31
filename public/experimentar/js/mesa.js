// Jogos de um aparelho só: os nomes de quem joga, guardados no aparelho, e o botão de começar.
import { marcarPartida } from '/js/jogou.js';
import { bichoDe } from './um.js';
import { manterAcesa, avisar, bicho, esc, guardar, lembrar, pintar } from './util.js';
import { calar, carregar } from './som.js';

const EXEMPLOS = ['Ana', 'Beto', 'Clara', 'Davi', 'Elisa', 'Felipe', 'Gabi', 'Hugo'];

export function mesa(app, jogo, modulo, capa) {
  let nomes = lembrar('nomes', []);
  carregar(modulo.SONS ?? []);
  function cadastro() {
    calar();
    capa();
    const no = app.querySelector('#mesa');
    no.innerHTML = `<h2>Quem vai jogar</h2><ul class="nomes"></ul><form class="novo"><input name="nome" maxlength="14" placeholder="Nome" aria-label="Nome de quem vai jogar" autocomplete="off" autocapitalize="words"><button>Incluir</button></form><div class="pilha"></div>`;
    const mostrar = () => {
      guardar('nomes', nomes);
      const falta = jogo.min - nomes.length;
      pintar(no.querySelector('.nomes'), nomes.map((n, i) => `<li>${jogo.um ? bicho(bichoDe(i)) : ''}${esc(n)}<button type="button" data-tira="${i}" aria-label="Tirar ${esc(n)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></li>`).join(''));
      pintar(no.querySelector('.pilha'), `<button type="button" class="forte comecar" ${falta > 0 ? 'disabled' : ''}>${falta > 0 ? `Inclua mais ${falta === 1 ? 'uma pessoa' : `${falta} pessoas`}` : 'Começar'}</button>${falta > 0 && !jogo.pronto ? '<button type="button" class="exemplo">Completar com nomes de exemplo</button>' : ''}`);
    };
    no.querySelector('form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const campo = ev.target.nome, nome = campo.value.replace(/\s+/g, ' ').trim();
      if (!nome) return;
      if (nomes.some((n) => n.toLowerCase() === nome.toLowerCase())) return avisar('Já há alguém com esse nome.');
      if (nomes.length >= jogo.max) return avisar(`São no máximo ${jogo.max} pessoas.`);
      nomes = [...nomes, nome];
      campo.value = '';
      mostrar();
    });
    no.addEventListener('click', (ev) => {
      const tira = ev.target.closest('[data-tira]');
      if (tira) { nomes = nomes.filter((_, i) => i !== Number(tira.dataset.tira)); mostrar(); }
      if (ev.target.closest('.exemplo')) { for (const n of EXEMPLOS) if (nomes.length < jogo.min && !nomes.includes(n)) nomes = [...nomes, n]; mostrar(); }
      if (ev.target.closest('.comecar')) jogar();
    });
    mostrar();
  }
  function jogar() {
    manterAcesa();
    if (jogo.pronto) marcarPartida('jogo');
    scrollTo(0, 0);
    app.className = 'partida';
    app.innerHTML = '<button type="button" class="parar" aria-label="Sair da partida"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><section class="cena"></section>';
    let fechar = null;
    const sair = () => { fechar?.(); fechar = null; cadastro(); };
    app.querySelector('.parar').addEventListener('click', sair);
    fechar = modulo.jogar(app.querySelector('.cena'), { nomes: nomes.slice(0, jogo.max), sair, denovo() { fechar?.(); jogar(); } });
  }
  cadastro();
}
