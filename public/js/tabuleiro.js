// Tela do tablet: a trilha, a vez de cada um e os números das pistas.
import { acaoDoBotao, abrirJanela, avisar, botaoPular, cadastro, miniatura, casas, CATEGORIAS, confirmar, desenhar, esc, fichas, foiPulada, guardar, ICONES, jogador, iconeCategoria, ler, logo, pularCarta, quandoAcabarTempo, relogio, resumo, surpresa, trocarTema, vitorias } from './ui.js';
import { conectar } from './conexao.js';
import { criarMapa } from './mapa.js';
import { comoJogar } from './ajuda.js';
import { alternarSom, chorar, comemorar, destravarSom, ligado, tocar } from './som.js';

export function abrirTabuleiro(app, mesa, { sair, outraMesa }) {
  app.innerHTML = `<div class="tabuleiro"><header class="barra"><button class="redondo" data-t="sair" aria-label="Voltar ao início">${ICONES.voltar}</button>
      ${logo('pequeno')}<span class="codigo">Mesa <b>${mesa}</b></span><span class="ligacao"></span>
      <button class="redondo" data-t="som" aria-label="Som"></button><button class="redondo" data-t="tema" aria-label="Dia ou noite">${ICONES.tema}</button>
      <button class="redondo" data-t="cheia" aria-label="Tela cheia">${ICONES.cheia}</button><button class="redondo" data-t="menu" aria-label="Menu">${ICONES.menu}</button></header>
    <div class="trilha"><section class="quadro" aria-label="Quadro da carta"></section></div><button class="puxador" data-t="painel">${ICONES.seta}</button><aside class="painel"></aside></div>`;
  const raiz = app.firstChild, painel = raiz.querySelector('.painel'), quadro = raiz.querySelector('.quadro'), ligacao = raiz.querySelector('.ligacao');
  const puxador = raiz.querySelector('.puxador');
  // Janela lateral escondida: o tabuleiro ocupa a tela, e a vez, os botões e os jogadores ficam na água em volta do quadro.
  function mostrarPainel(aberto) {
    raiz.classList.toggle('solto', !aberto);
    puxador.setAttribute('aria-expanded', aberto);
    puxador.setAttribute('aria-label', aberto ? 'Esconder a janela lateral' : 'Mostrar a janela lateral');
  }
  mostrarPainel(ler('painel') !== 'escondido');
  function alternarPainel() {
    const abrir = raiz.classList.contains('solto');
    guardar('painel', abrir ? null : 'escondido');
    document.startViewTransition ? document.startViewTransition(() => mostrarPainel(abrir)) : mostrarPainel(abrir);
  }
  const mapa = criarMapa(raiz.querySelector('.trilha'));
  let e = null, anterior = null, caiu = false, andando = false, jaChorou = '';
  raiz.addEventListener('pointerdown', destravarSom, { once: true });
  // Quem perde a vez chora, uma vez só: se o tempo acabou e depois o leitor marcou Errou, não repete.
  function chorarNaVez(estado, espera) {
    const vez = [estado.rodada, estado.puladas, estado.abertas.length].join();
    if (jaChorou === vez) return;
    jaChorou = vez;
    chorar(estado.jogadores[estado.vez].cor, espera);
  }
  quandoAcabarTempo(() => {
    tocar('tempo');
    if (e?.podePalpitar) chorarNaVez(e, 0.65);
  });

  const conexao = conectar(mesa, 'tabuleiro', {
    aoMudar(novo) {
      anterior = e;
      e = novo;
      const acabou = e.fase === 'resultado' || e.fase === 'fim';
      const agora = acabou && anterior && anterior.fase !== e.fase;
      if (anterior) {
        if (agora && e.resultado.acertou) {
          const { cor, nome } = jogador(e, e.resultado.acertou);
          tocar('acertou');
          if (e.fase !== 'fim') comemorar(cor, `${nome} acertou!`);
        } else if (e.abertas.length > anterior.abertas.length) {
          tocar('pista');
          if (e.surpresa?.tipo === 'perde') chorarNaVez(e, 0.3);
        } else if (anterior.podePalpitar && e.rodada === anterior.rodada && e.abertas.length === anterior.abertas.length && (agora || e.vez !== anterior.vez)) chorarNaVez(anterior);
      }
      if (agora) andando = true;
      else if (!acabou) andando = false;
      mapa.atualizar(e, agora ? e.resultado.movimentos : null, () => {
        if (!andando) return;
        andando = false;
        if (e.fase === 'fim') {
          const { cor, nome } = jogador(e, e.vencedor);
          tocar('fim');
          comemorar(cor, `${nome} ganhou!`, 1);
        }
        pintar();
      });
      if (foiPulada(anterior, e)) avisar('Carta pulada. Escolha um número da nova.');
      pintar();
    },
    aoCair(v) { if (v !== caiu) { caiu = v; pintarLigacao(); } },
    aoPerder() { avisar('Essa mesa não existe mais.'); outraMesa(); },
  });

  function pintarLigacao() {
    const n = e?.conectados.cartas ?? 0;
    ligacao.className = `ligacao ${caiu ? 'ruim' : n ? 'boa' : ''}`;
    ligacao.innerHTML = `${ICONES.celular}<span>${caiu ? 'Sem internet' : n === 0 ? 'Nenhum celular' : n === 1 ? 'Celular conectado' : `${n} celulares`}</span>`;
    const som = raiz.querySelector('[data-t="som"]');
    som.innerHTML = ligado ? ICONES.som : ICONES.mudo;
    som.setAttribute('aria-pressed', ligado);
  }

  function placar() {
    return `<ul class="placar">${e.jogadores.map((j, i) => {
      const papel = e.fase === 'fim' ? '' : i === e.leitor ? 'lê' : i === e.vez && e.fase === 'pistas' ? 'vez' : '';
      return `<li class="${papel === 'vez' ? 'da-vez' : ''}">${miniatura(j.cor)}<b>${esc(j.nome)}</b>${papel === 'lê' ? '<i>lendo</i>' : ''}
        ${fichas(j)}<strong>${andando ? '' : j.pos}</strong></li>`;
    }).join('')}</ul>`;
  }

  // Fica no centro do tabuleiro: a categoria da carta e os 20 números, que dão lugar à pista enquanto se pensa no palpite.
  function numeros() {
    const topo = `<div class="categoria ${e.categoria}"><b>${iconeCategoria(e.categoria)}${CATEGORIAS[e.categoria]}</b></div>`;
    if (e.pistaAtual) {
      const { n, texto } = e.pistaAtual;
      return `${topo}<div class="pista ${texto.length > 55 ? 'longa' : ''}" role="status"><b>${n}</b><p>${esc(texto)}</p></div>`;
    }
    const livre = e.fase === 'pistas' && !e.naVez.length;
    return `${topo}<div class="numeros ${livre ? 'livre' : ''}">${Array.from({ length: 20 }, (_, i) => i + 1).map((n) => {
      const aberta = e.abertas.includes(n);
      return `<button data-n="${n}" class="${e.naVez.includes(n) && e.fase === 'pistas' ? 'atual' : ''}" ${aberta || !livre ? 'disabled' : ''} ${aberta ? 'data-aberta' : ''}>${n}</button>`;
    }).join('')}</div>`;
  }

  function rodada() {
    const leitor = e.jogadores[e.leitor], vez = e.jogadores[e.vez];
    if (e.fase === 'passar') {
      return `<div class="chamada">${miniatura(leitor.cor)}<h2>${esc(leitor.nome)} lê esta carta</h2><p>Pegue o celular e toque em abrir. Não deixe ninguém ver.</p></div>
        ${e.conectados.cartas ? '' : `<div class="lembrete"><img src="/api/salas/${mesa}/qr" alt="QR code para conectar o celular"><p>Nenhum celular conectado. Leia o QR code ou abra Cartas e digite <b>${mesa}</b>.</p></div>`}`;
    }
    const vale = Math.max(1, 20 - e.abertas.length - (e.podePalpitar ? 0 : 1));
    if (e.surpresa) return surpresa(e);
    const anteriores = e.pistasLidas.filter((p) => p.n !== e.pistaAtual?.n);
    const lidas = anteriores.length ? `<ol class="lidas">${anteriores.reverse().map((p) => `<li value="${p.n}">${esc(p.texto)}</li>`).join('')}</ol>` : '';
    return `<div class="chamada">${miniatura(vez.cor)}<h2>Vez de ${esc(vez.nome)}</h2><p>${e.podePalpitar ? 'Leia a pista e dê seu palpite.' : 'Escolha um número.'} Acertar agora vale ${casas(vale)}.</p></div>${relogio(e)}${botaoPular}${lidas}`;
  }

  function fimDaRodada() {
    if (andando) return `<div class="resposta"><small>Era</small><h2>${esc(e.carta.resposta)}</h2></div>${resumo(e)}`;
    if (e.fase === 'fim') {
      const v = jogador(e, e.vencedor);
      return `<div class="vitoria">${miniatura(v.cor)}<small>Missão cumprida</small><h2>${esc(v.nome)} venceu</h2><p>A última resposta era ${esc(e.carta.resposta)}.</p></div>
        <ol class="podio">${[...e.jogadores].sort((a, b) => (b.id === v.id) - (a.id === v.id) || b.pos - a.pos).map((j) => `<li>${miniatura(j.cor)}<b>${esc(j.nome)}</b>${vitorias(e, j)}<span>${casas(j.pos)}, ${j.acertos} ${j.acertos === 1 ? 'acerto' : 'acertos'}</span></li>`).join('')}</ol>
        <button class="botao grande" data-t="novo-ja">Novo jogo</button>`;
    }
    return `<div class="resposta"><small>Era</small><h2>${esc(e.carta.resposta)}</h2></div>${resumo(e)}
      <button class="botao grande" data-t="proxima">Próxima rodada</button>`;
  }

  function pintar() {
    raiz.dataset.fase = e.fase;
    raiz.classList.toggle('muitos', e.jogadores.length > 6);
    pintarLigacao();
    desenhar(quadro, e.fase === 'cadastro' ? '' : numeros());
    if (e.fase === 'cadastro') {
      desenhar(painel, `<section class="parear"><img src="/api/salas/${mesa}/qr" alt="QR code para conectar o celular"><div><h2>Conecte o celular</h2>
        <p>Aponte a câmera para o QR code, ou abra Cartas e digite:</p><b class="codigo-grande">${mesa}</b></div></section>${cadastro(e)}`);
    } else {
      const acabou = e.fase === 'resultado' || e.fase === 'fim', naVez = e.fase === 'pistas' && !e.surpresa;
      desenhar(painel, `<section class="agora ${naVez ? '' : 'aviso'}">${acabou ? fimDaRodada() : rodada()}</section>${e.fase === 'fim' && !andando ? '' : placar()}`);
    }
  }

  function menu() {
    abrirJanela('Menu', `<div class="pilha">
      <button class="botao vazado" data-j="pistas">${e.config.mostrarPistas ? 'Esconder' : 'Mostrar'} no tabuleiro as pistas anteriores</button>
      ${e.podeDesfazer ? '<button class="botao vazado" data-j="desfazer">Desfazer a última jogada</button>' : ''}
      <button class="botao vazado" data-j="regras">Como jogar</button>
      ${e.fase === 'cadastro' ? '' : '<button class="botao vazado" data-j="novo">Novo jogo</button>'}
      ${e.fase === 'cadastro' ? '' : `<button class="botao vazado" data-j="tempo">Relógio do palpite: ${e.config.tempo ? `${e.config.tempo} s` : 'desligado'}</button>`}
      <button class="botao vazado" data-j="outra">Abrir outra mesa</button></div>`, (j) => ({
      pistas: () => conexao.agir('configurar', { mostrarPistas: !e.config.mostrarPistas }),
      desfazer: () => conexao.agir('desfazer'),
      tempo: () => conexao.agir('configurar', { tempo: { 0: 30, 30: 60, 60: 0 }[e.config.tempo] }),
      regras: comoJogar,
      novo: () => confirmar('Novo jogo?', 'A partida atual acaba aqui. Os jogadores continuam cadastrados.', 'Novo jogo', () => conexao.agir('novoJogo')),
      outra: () => confirmar('Abrir outra mesa?', 'O código muda e o celular precisa conectar de novo.', 'Abrir outra', outraMesa),
    })[j]());
  }

  raiz.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || !e && b.dataset.t !== 'sair') return;
    if (b.dataset.n) return conexao.agir('abrirPista', { numero: Number(b.dataset.n) });
    if (b.dataset.a) return conexao.agir(...acaoDoBotao(b));
    ({
      sair, menu, tema: trocarTema, painel: alternarPainel,
      som: () => { alternarSom(); pintarLigacao(); },
      cheia: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()?.catch(() => {})),
      pular: () => pularCarta(e, conexao),
      proxima: () => conexao.agir('proximaRodada'),
      'novo-ja': () => conexao.agir('novoJogo'),
    })[b.dataset.t]?.();
  });
  return () => { conexao.fechar(); mapa.fechar(); };
}
