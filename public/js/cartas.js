// Tela do celular: a carta secreta e os botões do leitor.
// um: este é o único aparelho da mesa. O tabuleiro abre por cima da carta, no fim da rodada ou quando alguém pede.
import { acaoDoBotao, abrirJanela, avisar, botaoPular, cadastro, miniatura, nomeDaSala, CATEGORIAS, confirmar, desenhar, esc, foiPulada, ICONES, jogador, iconeCategoria, pularCarta, quandoAcabarTempo, relogio, resumo, surpresa, tamanhoLetra, trocarTema, vibrar, zerarVistas } from './ui.js';
import { conectar } from './conexao.js';
import { abrirPalavras, comecar } from './palavras.js';
import { comoJogar } from './ajuda.js';
import { abrirRecado } from './recado.js';
import { criarCelularDistante } from './distancia.js';
import { tocarNosLares } from './lares.js';
import { criarTabuleirinho } from './tabuleirinho.js';
import { alternarSom, chorar, destravarSom, ligado, tocar } from './som.js';

export function abrirCartas(app, mesa, { sair, trocarSala, um = false }) {
  app.innerHTML = `<div class="cartas"><header class="barra"><button class="redondo" data-t="sair" aria-label="Voltar ao início">${ICONES.voltar}</button>
    <strong class="codigo"></strong>${um ? '<button class="ver-tabuleiro" data-t="tabuleiro" hidden>Tabuleiro</button>' : '<span class="ligacao"></span>'}<button class="redondo" data-t="menu" aria-label="Menu">${ICONES.menu}</button></header><main></main></div>`;
  const raiz = app.firstChild, tela = raiz.querySelector('main'), ligacao = raiz.querySelector('.ligacao');
  let e = null, caiu = false, fecharPalavras = null, donoDasPalavras = null;
  tamanhoLetra();
  quandoAcabarTempo(() => { vibrar([200, 80, 200]); if (um) tocar('tempo'); });
  const tabuleiro = um ? criarTabuleirinho(raiz) : null;
  if (um) raiz.addEventListener('pointerdown', destravarSom, { once: true });

  const conexao = conectar(mesa, 'cartas', {
    aoMudar(novo) {
      const mudouFase = e?.fase !== novo.fase;
      if (e && novo.abertas.length > e.abertas.length) vibrar();
      else if (e && mudouFase) vibrar([30, 60, 30]);
      if (foiPulada(e, novo)) avisar('Carta pulada. Esta é a nova.');
      const antes = e;
      e = novo;
      desenhar(raiz.querySelector('.codigo'), nomeDaSala(e));
      pintar();
      if (mudouFase) tela.scrollTop = 0;
      if (um) mostrarTabuleiro(antes);
    },
    aoCair(v) { caiu = v; pintarLigacao(); },
    aoPerder() { avisar('Essa sala não existe mais.'); trocarSala(); },
  });

  const distante = criarCelularDistante({ raiz, tela, mesa, conexao });

  // O fim da rodada é no tabuleiro, à vista de todos. Nas outras horas ele só abre pelo botão.
  function mostrarTabuleiro(antes) {
    const { fase } = e, acabou = fase === 'resultado' || fase === 'fim';
    raiz.querySelector('.ver-tabuleiro').hidden = fase === 'cadastro' || acabou || e.config.distancia;
    if (e.config.distancia || fase === 'cadastro') return tabuleiro.fechar();
    if (acabou) return tabuleiro.fimDaRodada(e, Boolean(antes) && antes.fase !== fase && antes.rodada === e.rodada);
    if (antes && antes.rev !== e.rev) tabuleiro.fechar();
    const errou = antes?.podePalpitar && !e.podePalpitar && e.abertas.length === antes.abertas.length && e.rodada === antes.rodada && e.puladas === antes.puladas;
    if (errou) chorar(antes.jogadores[antes.vez].cor);
  }

  function pintarLigacao() {
    if (um) return;
    const n = e?.conectados.tabuleiro ?? 0;
    ligacao.className = `ligacao ${caiu ? 'ruim' : n ? 'boa' : ''}`;
    ligacao.innerHTML = `<span>${caiu ? 'Sem internet' : n ? 'Tabuleiro conectado' : 'Sem tabuleiro'}</span>`;
  }

  const listaPistas = () => `<details class="todas" ${tela.querySelector('.todas')?.open ? 'open' : ''}><summary>Ver a carta inteira</summary><ol>${e.carta.pistas.map((p, i) =>
    `<li class="${e.abertas.includes(i + 1) ? 'lida' : ''}">${p ? esc(p) : '<em>Ordem do dia</em>'}</li>`).join('')}</ol></details>`;
  const desfazer = () => (e.podeDesfazer ? `<button class="discreto" data-a="desfazer">${ICONES.desfazer} Desfazer</button>` : '');

  // Palpite fora da vez: um botão para cada jogador que tem ficha.
  const comFicha = (menos) => (e.abertas.length ? e.jogadores.filter((j, i) => j.fichas && i !== e.leitor && j !== menos).map((j) =>
    `<button class="botao vazado com-peao" data-a="pedirFicha" data-id="${j.id}">${miniatura(j.cor)}${esc(j.nome)} usa a ficha de palpite</button>`).join('') : '');

  function carta() {
    const leitor = e.jogadores[e.leitor], vez = e.jogadores[e.vez];
    const topo = `<div class="topo ${e.categoria}"><small>${iconeCategoria(e.categoria)}${CATEGORIAS[e.categoria]}</small><h1>${esc(e.carta.resposta)}</h1><p>${e.palavraDe ? `Palavra que você cadastrou, ${esc(leitor.nome)}` : `Só você pode ver, ${esc(leitor.nome)}`}</p></div>`;
    if (e.surpresa) return `${topo}<div class="meio">${surpresa(e)}${desfazer()}</div>`;
    const atual = e.naVez.at(-1);
    if (e.fichaDe) {
      const quem = jogador(e, e.fichaDe);
      return `${topo}<div class="meio"><div class="chamada">${miniatura(quem.cor)}<h2>${esc(quem.nome)} usa a ficha</h2><p>Qual é a resposta? Se errar, perde só a ficha, e a rodada continua de onde estava.</p></div>
        ${relogio(e)}<button class="discreto" data-a="guardarFicha">Desistir e guardar a ficha</button>${listaPistas()}</div>
        <div class="rodape-acoes"><button class="botao errou" data-t="ficha-nao">Errou</button><button class="botao acertou" data-t="ficha-sim">Acertou</button></div>`;
    }
    if (e.podePalpitar) {
      return `${topo}<div class="meio"><p class="instrucao">Leia em voz alta para ${esc(vez.nome)}</p>
        <blockquote><b>${atual}</b>${esc(e.carta.pistas[atual - 1])}</blockquote>${relogio(e)}
        ${comFicha(vez)}${botaoPular}${desfazer()}${listaPistas()}</div>
        <div class="rodape-acoes"><button class="botao errou" data-a="errou">Errou</button><button class="botao acertou" data-a="acertou">Acertou</button></div>`;
    }
    return `${topo}<div class="meio"><h2>${esc(vez.nome)} escolhe um número</h2><p class="fraco">${um ? 'Toque no número que a pessoa pedir.' : 'O toque pode ser no tabuleiro ou aqui.'}</p>
      <div class="numeros">${e.carta.pistas.map((_, i) => `<button data-n="${i + 1}" ${e.abertas.includes(i + 1) ? 'disabled data-aberta' : ''}>${i + 1}</button>`).join('')}</div>
      ${comFicha()}${botaoPular}${desfazer()}${listaPistas()}</div>`;
  }

  function sairDasPalavras() { fecharPalavras?.(); fecharPalavras = donoDasPalavras = null; }
  function pintar() {
    pintarLigacao();
    if (distante.pintar(e)) return;
    // Enquanto alguém escreve as palavras, a tela é dele; só sai se a partida começar ou ele deixar a mesa.
    if (fecharPalavras) {
      if (e.fase === 'cadastro' && jogador(e, donoDasPalavras)) return;
      sairDasPalavras();
    }
    const leitor = e.jogadores[e.leitor];
    let html;
    if (e.fase === 'cadastro') html = `<div class="meio">${cadastro(e, true, um)}</div>`;
    else if (e.fase === 'passar') {
      html = `<div class="passar">${miniatura(leitor.cor)}<p>Passe o celular para</p><h1>${esc(leitor.nome)}</h1>
        <button class="botao grande" data-a="abrirCarta">Sou ${esc(leitor.nome)}, abrir a carta</button></div>`;
    } else if (e.fase === 'resultado' || e.fase === 'fim') {
      const fim = e.fase === 'fim';
      html = `<div class="topo ${e.categoria}"><small>Era</small><h1>${esc(e.carta.resposta)}</h1></div><div class="meio">
        ${fim ? `<h2>${esc(jogador(e, e.vencedor).nome)} venceu a partida</h2>` : ''}${resumo(e)}
        <button class="botao grande" data-a="${fim ? 'novoJogo' : 'proximaRodada'}">${fim ? 'Novo jogo' : 'Próxima rodada'}</button>${desfazer()}</div>`;
    } else if (!e.carta) {
      html = `<div class="passar">${miniatura(leitor.cor)}<p>A carta está aberta em outro celular, com</p><h1>${esc(leitor.nome)}</h1>
        <button class="botao vazado" data-t="assumir">Ler neste celular</button></div>`;
    } else html = carta();
    desenhar(tela, html);
  }

  raiz.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.t === 'sair') return sair();
    if (!e) return;
    if (b.dataset.n) return conexao.agir('abrirPista', { numero: Number(b.dataset.n), ...distante.lar() });
    if (b.dataset.a) { const [tipo, dados] = acaoDoBotao(b); return conexao.agir(tipo, { ...distante.lar(), ...dados }); }
    if (distante.tocar(b) || tocarNosLares(b, e, conexao, mesa)) return;
    if (b.dataset.t === 'tabuleiro') return tabuleiro.abrir(e);
    if (b.dataset.t === 'fechar-tabuleiro') return tabuleiro.fechar();
    if (b.dataset.t === 'iniciar') return comecar(e, conexao);
    if (b.dataset.t === 'palavras') {
      donoDasPalavras = Number(b.dataset.id);
      fecharPalavras = abrirPalavras(tela, { mesa, jogador: jogador(e, donoDasPalavras), conexao, voltar: () => { sairDasPalavras(); pintar(); tela.scrollTop = 0; } });
      tela.scrollTop = 0;
      return;
    }
    if (b.dataset.t === 'zerar') return zerarVistas(e, conexao);
    if (b.dataset.t === 'pular') return pularCarta(e, conexao, distante.lar());
    if (b.dataset.t === 'ficha-sim' || b.dataset.t === 'ficha-nao') return conexao.agir('usarFicha', { id: e.fichaDe, certo: b.dataset.t === 'ficha-sim' });
    if (b.dataset.t === 'assumir') {
      const nome = esc(e.jogadores[e.leitor].nome);
      return confirmar('Mostrar a resposta aqui?', `Só confirme se este celular está com ${nome}.`, `Sou ${nome}`, () => conexao.agir('assumirCarta'));
    }
    if (b.dataset.t === 'menu') {
      abrirJanela('Menu', `<div class="pilha"><button class="botao vazado" data-j="regras">Como jogar</button><button class="botao vazado" data-j="maior">Aumentar a letra das pistas</button><button class="botao vazado" data-j="menor">Diminuir a letra das pistas</button><button class="botao vazado" data-j="tema">Dia ou noite</button>${um ? `<button class="botao vazado" data-j="som">${ligado ? 'Desligar' : 'Ligar'} o som</button>` : ''}
        ${distante.menu(e)}${e.fase === 'cadastro' || (e.config.distancia && !e.souPrincipal) ? '' : '<button class="botao vazado" data-j="novo">Novo jogo</button>'}<button class="botao vazado" data-j="mesa">Trocar de sala</button><button class="botao vazado" data-j="recado">Erro ou sugestão</button></div>`, (j) => ({
        regras: comoJogar, maior: () => tamanhoLetra(0.2), menor: () => tamanhoLetra(-0.2), tema: trocarTema, som: alternarSom, mesa: trocarSala, recado: () => abrirRecado('cardoso-9'),
        novo: () => confirmar('Novo jogo?', 'A partida atual acaba aqui. Os jogadores continuam cadastrados.', 'Novo jogo', () => conexao.agir('novoJogo')),
        ...distante.acoesDoMenu(),
      })[j]());
    }
  });
  return () => { tabuleiro?.fechar(); distante.fechar(); sairDasPalavras(); conexao.fechar(); };
}
