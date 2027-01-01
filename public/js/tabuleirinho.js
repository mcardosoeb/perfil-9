// O tabuleiro de quem joga com um celular só: cobre a carta, para a mesa toda poder olhar.
// O mapa só existe enquanto está aberto, porque animação escondida também gasta.
import { animal } from './animais.js';
import { cenaDoPalpite, tirarCena } from './cenas.js';
import { criarMapa } from './mapa.js';
import { casas, esc, fichas, jogador, miniatura, resumo, vitorias } from './ui.js';
import { MODOS } from './modos.js';
import { comemorar, gravacao, tocar } from './som.js';

export function criarTabuleirinho(raiz) {
  let caixa = null, mapa = null, chave = '';

  function fechar() {
    if (!caixa) return;
    tirarCena();
    mapa.fechar();
    caixa.remove();
    caixa = mapa = null;
    chave = '';
  }
  function montar(nova) {
    if (caixa && chave === nova) return false;
    fechar();
    chave = nova;
    caixa = document.createElement('section');
    caixa.className = 'bolso';
    caixa.setAttribute('aria-label', 'Tabuleiro');
    caixa.innerHTML = '<div class="trilha"></div><div class="embaixo"></div>';
    raiz.append(caixa);
    mapa = criarMapa(caixa.firstChild);
    return true;
  }
  const embaixo = (html) => { caixa.querySelector('.embaixo').innerHTML = html; };
  const placar = (e) => `<ul class="placar">${e.jogadores.map((j, i) => `<li class="${i === e.vez && e.fase === 'pistas' ? 'da-vez' : ''}">${miniatura(j.cor)}<b>${esc(j.nome)}</b>${i === e.leitor && e.fase !== 'fim' ? '<i>lê</i>' : ''}${fichas(j)}<strong>${j.pos}</strong></li>`).join('')}</ul>`;

  return {
    fechar,
    // No meio da rodada: só a posição de cada um. A resposta não aparece aqui.
    abrir(e) {
      montar(`vendo ${e.rev}`);
      mapa.atualizar(e, null, null);
      embaixo(`${placar(e)}<button class="botao grande" data-t="fechar-tabuleiro">${e.fase === 'pistas' ? `Devolver a ${esc(e.jogadores[e.leitor].nome)}, que está lendo` : 'Fechar o tabuleiro'}</button>`);
    },
    // agora: a rodada acabou neste instante, e os bichos ainda vão andar.
    fimDaRodada(e, agora) {
      if (!montar(`${e.fase} ${e.rodada}`)) return;
      const { resultado: r } = e, certo = r.acertou && jogador(e, r.acertou);
      const pronto = () => {
        if (!caixa) return;
        if (e.fase !== 'fim') return embaixo(`<div class="resposta"><small>Era</small><h2>${esc(e.carta.resposta)}</h2></div>${resumo(e)}<button class="botao grande" data-a="proximaRodada">Próxima rodada</button>${desfazer(e)}`);
        const v = jogador(e, e.vencedor), ordem = [...e.jogadores].sort((a, b) => (b === v) - (a === v) || b.pos - a.pos);
        embaixo(`<div class="resposta"><small>A última era ${esc(e.carta.resposta)}</small><h2>${esc(v.nome)} venceu!</h2></div>
          <ol class="podio">${ordem.map((j) => `<li>${miniatura(j.cor)}<b>${esc(j.nome)}</b>${vitorias(e, j)}<span>${casas(j.pos)}</span>${(e.medalhas ?? []).filter((m) => m.ids.includes(j.id)).map((m) => `<em class="medalha"><span><b>${m.nome}</b> ${m.porque}</span></em>`).join('')}</li>`).join('')}</ol>
          <button class="botao grande" data-a="novoJogo">Novo jogo</button>${desfazer(e)}`);
        if (agora) {
          tocar('fim');
          comemorar(v.cor, 1);
          gravacao('palmas', { volume: 0.5, espera: 1.6 });
        }
        mapa.festejar(v.id, () => {});
      };
      mapa.atualizar(e, agora ? r.movimentos : null, agora ? pronto : null);
      if (!agora) return pronto();
      embaixo(`<div class="resposta"><small>Era</small><h2>${esc(e.carta.resposta)}</h2></div>${resumo(e)}`);
      if (!certo) return;
      const passos = r.movimentos.find((m) => m.motivo === 'acertou')?.passos;
      tocar('acertou');
      gravacao('mergulho', { volume: 0.5 });
      if (e.fase !== 'fim') comemorar(certo.cor, 0.5);
      cenaDoPalpite(caixa, { certo: true, bicho: animal(certo.cor), modo: MODOS[e.config.modo], titulo: MODOS[e.config.modo]?.certo() ?? 'Acertou!', texto: passos ? `${esc(certo.nome)} avança ${casas(passos)}` : esc(certo.nome) });
    },
  };
}
const desfazer = (e) => (e.podeDesfazer ? '<button class="discreto" data-a="desfazer">Desfazer</button>' : '');
