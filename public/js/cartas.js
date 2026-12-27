// Tela do celular: a carta secreta e os botões do leitor.
import { abrirJanela, avisar, cadastro, carrinho, CATEGORIAS, confirmar, desenhar, esc, ICONES, jogador, resumo, trocarTema } from './ui.js';
import { conectar } from './conexao.js';
import { comoJogar } from './ajuda.js';
import { enviarJogador } from './tabuleiro.js';

export function abrirCartas(app, mesa, { sair, trocarMesa }) {
  app.innerHTML = `<div class="cartas"><header class="barra"><button class="redondo" data-t="sair" aria-label="Voltar ao início">${ICONES.voltar}</button>
    <strong>Mesa ${mesa}</strong><span class="ligacao"></span><button class="redondo" data-t="menu" aria-label="Menu">${ICONES.menu}</button></header><main></main></div>`;
  const raiz = app.firstChild, tela = raiz.querySelector('main'), ligacao = raiz.querySelector('.ligacao');
  let e = null, caiu = false;

  const conexao = conectar(mesa, 'cartas', {
    aoMudar(novo) {
      const mudouFase = e?.fase !== novo.fase;
      e = novo;
      pintar();
      if (mudouFase) tela.scrollTop = 0;
    },
    aoCair(v) { caiu = v; pintarLigacao(); },
    aoPerder() { avisar('Essa mesa não existe mais.'); trocarMesa(); },
  });

  function pintarLigacao() {
    const n = e?.conectados.tabuleiro ?? 0;
    ligacao.className = `ligacao ${caiu ? 'ruim' : n ? 'boa' : ''}`;
    ligacao.innerHTML = `<span>${caiu ? 'Sem internet' : n ? 'Tabuleiro conectado' : 'Sem tabuleiro'}</span>`;
  }

  const listaPistas = () => `<details class="todas" ${tela.querySelector('.todas')?.open ? 'open' : ''}><summary>Ver as 12 pistas</summary><ol>${e.carta.pistas.map((p, i) =>
    `<li class="${e.abertas.includes(i + 1) ? 'lida' : ''}">${esc(p)}</li>`).join('')}</ol></details>`;
  const desfazer = () => (e.podeDesfazer ? `<button class="discreto" data-a="desfazer">${ICONES.desfazer} Desfazer</button>` : '');

  function carta() {
    const leitor = e.jogadores[e.leitor], vez = e.jogadores[e.vez];
    const topo = `<div class="topo ${e.categoria}"><small>${CATEGORIAS[e.categoria]}</small><h1>${esc(e.carta.resposta)}</h1><p>Só você pode ver, ${esc(leitor.nome)}</p></div>`;
    if (e.fase === 'ultima') {
      return `${topo}<div class="meio"><h2>Última chance: quem acertou?</h2><div class="pilha">${e.jogadores.filter((_, i) => i !== e.leitor).map((j) =>
        `<button class="botao vazado com-carro" data-a="acertou" data-id="${j.id}">${carrinho(j)}${esc(j.nome)}</button>`).join('')}
        <button class="botao" data-a="ninguem">Ninguém acertou</button></div>${desfazer()}${listaPistas()}</div>`;
    }
    const atual = e.naVez.at(-1);
    if (e.podePalpitar) {
      const farol = e.naVez.length === 1 && vez.farois > 0 && e.abertas.length < 12;
      return `${topo}<div class="meio"><p class="instrucao">Leia em voz alta para ${esc(vez.nome)}</p>
        <blockquote><b>${atual}</b>${esc(e.carta.pistas[atual - 1])}</blockquote>
        ${farol ? `<button class="botao farol" data-a="usarFarol">${esc(vez.nome)} usou um farol</button>` : ''}${desfazer()}${listaPistas()}</div>
        <div class="rodape-acoes"><button class="botao errou" data-a="errou">Errou</button><button class="botao acertou" data-a="acertou">Acertou</button></div>`;
    }
    return `${topo}<div class="meio"><h2>${esc(vez.nome)} escolhe ${e.farolLigado ? 'mais um' : 'um'} número</h2><p class="fraco">O toque pode ser no tabuleiro ou aqui.</p>
      <div class="numeros">${e.carta.pistas.map((_, i) => `<button data-n="${i + 1}" ${e.abertas.includes(i + 1) ? 'disabled data-aberta' : ''}>${i + 1}</button>`).join('')}</div>
      ${e.abertas.length ? '' : '<button class="discreto" data-a="trocarCarta">Trocar esta carta</button>'}${desfazer()}${listaPistas()}</div>`;
  }

  function pintar() {
    pintarLigacao();
    const leitor = e.jogadores[e.leitor];
    let html;
    if (e.fase === 'cadastro') html = `<div class="meio">${cadastro(e)}</div>`;
    else if (e.fase === 'passar') {
      html = `<div class="passar">${carrinho(leitor)}<p>Passe o celular para</p><h1>${esc(leitor.nome)}</h1>
        <button class="botao grande" data-a="abrirCarta">Sou ${esc(leitor.nome)}, abrir a carta</button></div>`;
    } else if (e.fase === 'resultado' || e.fase === 'fim') {
      const fim = e.fase === 'fim';
      html = `<div class="topo ${e.categoria}"><small>Era</small><h1>${esc(e.carta.resposta)}</h1></div><div class="meio">
        ${fim ? `<h2>${esc(jogador(e, e.vencedor).nome)} venceu a partida</h2>` : ''}${resumo(e)}
        <button class="botao grande" data-a="${fim ? 'novoJogo' : 'proximaRodada'}">${fim ? 'Novo jogo' : 'Próxima rodada'}</button>${desfazer()}</div>`;
    } else if (!e.carta) {
      html = `<div class="passar">${carrinho(leitor)}<p>A carta está aberta em outro celular, com</p><h1>${esc(leitor.nome)}</h1>
        <button class="botao vazado" data-t="assumir">Ler neste celular</button></div>`;
    } else html = carta();
    desenhar(tela, html);
  }

  raiz.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.t === 'sair') return sair();
    if (!e) return;
    if (b.dataset.n) return conexao.agir('abrirPista', { numero: Number(b.dataset.n) });
    if (b.dataset.a) return conexao.agir(b.dataset.a, { ...(b.dataset.id && { id: Number(b.dataset.id) }), ...(b.dataset.casas && { casas: Number(b.dataset.casas) }) });
    if (b.dataset.t === 'assumir') {
      const nome = esc(e.jogadores[e.leitor].nome);
      return confirmar('Mostrar a resposta aqui?', `Só confirme se este celular está com ${nome}.`, `Sou ${nome}`, () => conexao.agir('assumirCarta'));
    }
    if (b.dataset.t === 'menu') {
      abrirJanela('Menu', `<div class="pilha"><button class="botao vazado" data-j="regras">Como jogar</button><button class="botao vazado" data-j="tema">Dia ou noite</button>
        ${e.fase === 'cadastro' ? '' : '<button class="botao vazado" data-j="novo">Novo jogo</button>'}<button class="botao vazado" data-j="mesa">Trocar de mesa</button></div>`, (j) => ({
        regras: comoJogar, tema: trocarTema, mesa: trocarMesa,
        novo: () => confirmar('Novo jogo?', 'A partida atual acaba aqui. Os jogadores continuam cadastrados.', 'Novo jogo', () => conexao.agir('novoJogo')),
      })[j]());
    }
  });
  raiz.addEventListener('submit', (ev) => enviarJogador(ev, conexao));
  return () => conexao.fechar();
}
