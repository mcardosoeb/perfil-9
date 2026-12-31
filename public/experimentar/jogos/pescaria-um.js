// Pescaria com um celular só: um pescador de cada vez. O rio da TV aparece em cima, e os controles de sempre embaixo.
import regras from '../regras/pescaria.js';
import { criarPartida, fim, lista, passePara, pessoas, vozes } from '../js/um.js';
import { esc, guardar, lembrar } from '../js/util.js';
import { celular, kg, peixe, SONS as DO_RIO, tv } from './pescaria.js';
import { PESCA } from './pescaria-dados.js';

export const SONS = [...DO_RIO, 'palmas'];
const TEMPO = 60;

export function jogar(no, { nomes, sair, denovo }) {
  const gente = pessoas(nomes), feitos = [];
  let parar = () => {};
  vozes(gente);
  const ordem = () => [...feitos].sort((a, b) => b.v - a.v);

  function chamar(i) {
    no.className = 'cena';
    no.innerHTML = passePara(gente[i], `São ${TEMPO} segundos de pesca.`, 'Começar a pescar') + (i ? lista(gente, ordem()) : '');
    no.querySelector('.segue').addEventListener('click', () => pescar(i));
  }
  function pescar(i) {
    no.className = 'cena pesca-um';
    no.innerHTML = '<div class="rio"><div class="palco"></div></div><div class="dentro"></div>';
    const [rio, controles] = no.children, palco = rio.firstChild, eu = [gente[i]];
    // O barco fica no meio do palco de 1920 x 1080. Um pedaço do céu e os lados sobram, para ele aparecer maior.
    const ajustar = () => { const k = Math.max(rio.clientHeight / 800, rio.clientWidth / 1920); palco.style.transform = `translate(${rio.clientWidth / 2 - 960 * k}px, ${rio.clientHeight - 1080 * k}px) scale(${k})`; };
    ajustar();
    addEventListener('resize', ajustar);
    let cena = null, dedo = null;
    const p = criarPartida(regras, eu, {
      duracao: TEMPO,
      aoEvento(nome, d, soMeu) { (soMeu ? dedo : cena)?.evento(nome, d, { jogadores: eu }); },
      aoAcabar([r]) {
        parar();
        feitos.push({ j: i, v: r.v, valor: r.valor, balde: r.balde, maior: r.maior });
        i + 1 < gente.length ? recolher(i) : terminar();
      },
    });
    cena = tv(palco);
    const mostrar = () => { cena.atualizar(p.publico()); dedo.atualizar(p.privado(0)); };
    dedo = celular(controles, { mandar(acao) { p.agir(0, acao); mostrar(); } });
    const parado = p.correr(mostrar);
    parar = () => { parado(); removeEventListener('resize', ajustar); parar = () => {}; };
    mostrar();
  }
  // O dedo ainda está no botão quando o tempo acaba: a tela seguinte espera um pouco para aceitar toque.
  function recolher(i) {
    const { valor, balde } = feitos.at(-1);
    no.className = 'cena chega-agora';
    no.innerHTML = `<h1>Tempo!</h1><p>${esc(gente[i].nome)} pescou <b>${valor}</b>.</p><div class="cesto">${balde.map(peixe).join('')}</div><button type="button" class="grande segue">Próximo pescador</button>`;
    no.querySelector('.segue').addEventListener('click', () => chamar(i + 1));
  }
  function terminar() {
    const melhor = feitos.filter((f) => f.maior).sort((a, b) => b.maior.kg - a.maior.kg)[0], antes = lembrar('recorde.pescaria');
    let obs = '';
    if (melhor) {
      const r = { id: melhor.maior.id, kg: melhor.maior.kg, nome: gente[melhor.j].nome }, novo = r.kg > (antes?.kg ?? 0);
      if (novo) guardar('recorde.pescaria', r);
      obs = `${novo ? 'Novo recorde deste celular' : 'Maior peixe'}: ${PESCA[r.id].nome} de ${kg(r.kg)}, de ${esc(r.nome)}`;
    }
    fim(no, gente, ordem(), { obs, denovo, sair });
    no.classList.add('chega-agora');
  }
  chamar(0);
  return () => parar();
}
