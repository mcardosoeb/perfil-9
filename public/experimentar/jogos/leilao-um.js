// Leilão com um celular só. Lance secreto pediria passar o aparelho a todos em cada baú; aqui só o espião o recebe,
// e o pregão é aberto, com o celular no meio da mesa. O que cada baú faz continua nas regras de sempre.
import regras from '../regras/leilao.js';
import { criarPartida, fim, passePara, pessoas, vozes } from '../js/um.js';
import { bicho, esc, guardar, lembrar, vibrar } from '../js/util.js';
import { conta, DENTRO, lembrarMico, moedas, oQueTem, peca, sons, SONS as DO_PREGAO, vistos } from './leilao.js';

export const SONS = [...DO_PREGAO, 'palmas'];
const BATIDA = 2200; // ms entre um chamado do martelo e o próximo
const CHAMADOS = ['Quem dá mais?', 'Dou-lhe uma…', 'Dou-lhe duas…'];

export function jogar(no, { nomes, sair, denovo }) {
  const gente = pessoas(nomes);
  let espera = 0, acabou = false;
  vozes(gente);
  const p = criarPartida(regras, gente, {
    vistos: vistos(),
    aoEvento(nome, d, soMeu) { if (!soMeu && nome !== 'lance') { sons(nome, gente[d.j]?.bicho); vibrar(nome === 'bomba' ? 400 : 60); } },
    aoAcabar(placar) { acabou = true; terminar(placar); },
  });
  const { g } = p;
  const toque = (s, f) => no.querySelector(s)?.addEventListener('click', f);

  function espiar() {
    const espiao = gente[g.espia];
    no.className = 'cena';
    no.innerHTML = `<p class="qual">Baú ${g.numero} de ${g.baus.length}</p>${passePara(espiao, 'Só essa pessoa pode espiar o que há dentro.', `Sou ${esc(espiao.nome)}, espiar`)}`;
    toque('.segue', () => {
      no.innerHTML = `<div class="espiada"><h2>Só você sabe o que tem no baú</h2>${oQueTem(p.privado(g.espia).g.espia)}</div><button type="button" class="grande segue">Esconder e pôr na mesa</button>`;
      toque('.segue', pregao);
    });
  }

  function pregao() {
    let lance = 0, dono = null, chamado = 0;
    const dados = gente.map(() => 0); // o último lance de cada um: é o que o ímã leva
    no.className = 'cena pregao-um';
    no.innerHTML = `<header><p class="qual">Baú ${g.numero} de ${g.baus.length}</p><p><b>${esc(gente[g.espia].nome)}</b> espiou. Dá para confiar?</p></header>
      <div class="caixa">${peca('bau-fechado', 'fechado')}<div class="valor" role="status"></div></div>
      <div class="compradores n${gente.length}">${gente.map((x, j) => `<button type="button" data-j="${j}">${bicho(x.bicho)}<b>${esc(x.nome)}</b><span>${peca('moeda')}${g.moedas[j]}</span></button>`).join('')}</div>
      <button type="button" class="ninguem">Ninguém quer este baú</button>`;
    const valor = no.querySelector('.valor');
    const mostrar = () => {
      valor.innerHTML = dono === null ? '<h2>Quem dá mais?</h2><p>Toque no seu nome para dar 1 moeda.</p>' : `<strong>${lance}</strong><p>de ${esc(gente[dono].nome)}</p><h2>${CHAMADOS[chamado]}</h2>`;
      for (const b of no.querySelectorAll('[data-j]')) { const j = Number(b.dataset.j); b.classList.toggle('na-frente', j === dono); b.disabled = j !== dono && g.moedas[j] <= lance; }
      no.querySelector('.ninguem').hidden = dono !== null;
    };
    const chamar = () => { espera = setTimeout(() => { chamado += 1; if (chamado === CHAMADOS.length) return vender(); sons('lance'); mostrar(); chamar(); }, BATIDA); };
    // Os lances vão para as regras de uma vez, e o baú abre.
    function vender() { clearTimeout(espera); gente.forEach((_, j) => p.agir(j, { tipo: 'lance', v: dados[j] })); p.passar(0); abrir(); }
    no.querySelector('.compradores').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-j]'), j = Number(b?.dataset.j);
      if (!b || j === dono || g.moedas[j] <= lance) return;
      lance += 1; dono = j; dados[j] = lance; chamado = 0;
      clearTimeout(espera); vibrar(15); sons('lance'); mostrar(); chamar();
    });
    toque('.ninguem', vender);
    mostrar();
  }

  function abrir() {
    const { efeito, vencedor } = g, dono = vencedor === null ? null : gente[vencedor], mico = efeito.mico;
    no.className = 'cena aberto bau-um';
    const texto = dono ? `<p>${esc(dono.nome)} levou por ${moedas(g.lances[vencedor])}</p><h2>${esc(conta(efeito, dono.nome))}</h2>` : `<p>Ninguém deu lance</p><h2>${efeito.que === 'ouro' ? `Tinha ${moedas(efeito.valor)} aqui dentro!` : `Escaparam: era ${{ bomba: 'uma bomba', ima: 'um ímã', mico: 'um mico' }[efeito.que]}!`}</h2>`;
    no.innerHTML = `<div class="vitrine"><div class="bauzao"><div class="abertura">${peca('bau-aberto')}<div class="de-dentro">${peca(DENTRO[efeito.que])}</div>${peca('bau-aberto', 'frente')}</div></div></div>${texto}
      ${mico ? `<p class="mico">${esc(mico)}</p><p>Os outros julgam: pagou ou fugiu?</p><div class="juiz"><button type="button" data-v="1">Pagou!</button><button type="button" data-v="">Fugiu</button></div>` : `${bolsas()}${adiante()}`}`;
    if (mico) lembrarMico(mico);
    if (!mico) return toque('.segue', seguir);
    no.querySelector('.juiz').addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (!b || g.passo === 'depois') return;
      p.encerrarEtapa(); // do baú aberto para o mico
      for (let j = 0; j < gente.length; j++) p.agir(j, { tipo: 'voto', sim: Boolean(b.dataset.v) });
      no.innerHTML = `${peca('mico', 'premio')}<h2>${esc(conta(g.efeito, dono.nome))}</h2>${bolsas()}${adiante()}`;
      toque('.segue', seguir);
    });
  }
  const bolsas = () => `<ul class="bolsas">${gente.map((x, j) => `<li>${bicho(x.bicho)}<b>${esc(x.nome)}</b><span>${peca('moeda')}${g.moedas[j]}</span></li>`).join('')}</ul>`;
  const adiante = () => `<button type="button" class="grande segue">${g.numero < g.baus.length ? 'Próximo baú' : 'Ver quem ganhou'}</button>`;
  function seguir() { p.encerrarEtapa(); if (!acabou) espiar(); }

  function terminar(placar) {
    const [r] = placar, novo = r.v > (lembrar('recorde.leilao')?.v ?? 0);
    if (novo) guardar('recorde.leilao', { v: r.v, nome: gente[r.j].nome });
    fim(no, gente, placar, { obs: novo ? `Novo recorde deste celular: ${moedas(r.v)}` : '', denovo, sair });
  }
  espiar();
  return () => clearTimeout(espera);
}
