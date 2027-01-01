// Tela do tablet: a trilha, a vez de cada um e os números das pistas.
import { acaoDoBotao, abrirJanela, avisar, botaoPular, cadastro, miniatura, nomeDaSala, nosSegundosFinais, casas, CATEGORIAS, confirmar, desenhar, esc, fichas, foiPulada, guardar, ICONES, jogador, iconeCategoria, ler, logo, pularCarta, quandoAcabarTempo, relogio, resumo, surpresa, trocarTema, vitorias, zerarVistas } from './ui.js';
import { animal, DE_PERFIL } from './animais.js';
import { cenaDoPalpite, tirarCena } from './cenas.js';
import { conectar } from './conexao.js';
import { criarMapa } from './mapa.js';
import { criarNarrador } from './narracao.js';
import { comecar } from './palavras.js';
import { comoJogar } from './ajuda.js';
import { abrirRecado } from './recado.js';
import { gritoCerto, gritoErrado, SOM_RIO } from './rio.js';
import { criarConversa } from './conversa.js';
import { esperaNoTabuleiro, laresDoTabuleiro, lar, tocarNosLares } from './lares.js';
import { alternarSom, chorar, comemorar, coracao, cuidarDaMusica, destravarSom, escolherMusica, escolherPolitica, gravacao, ligado, musicaAtual, musicaDoRio, musicaNoTabuleiro, MUSICAS, politicaLigada, preparar, tocar } from './som.js';

export function abrirTabuleiro(app, mesa, { sair, trocarSala }) {
  app.innerHTML = `<div class="tabuleiro"><header class="barra"><button class="redondo" data-t="sair" aria-label="Voltar ao início">${ICONES.voltar}</button>
      ${logo('pequeno')}<span class="codigo"></span><span class="ligacao"></span>
      <button class="redondo" data-t="som" aria-label="Som"></button><button class="redondo" data-t="tema" aria-label="Dia ou noite">${ICONES.tema}</button>
      <button class="redondo" data-t="cheia" aria-label="Tela cheia">${ICONES.cheia}</button><button class="redondo" data-t="ajustes" aria-label="Configurações">${ICONES.ajustes}</button><button class="redondo" data-t="menu" aria-label="Menu">${ICONES.menu}</button></header>
    <div class="trilha"><section class="quadro" aria-label="Quadro da carta"></section></div><button class="puxador" data-t="painel">${ICONES.seta}</button><section class="conversa canto" aria-label="Respostas" hidden><ol></ol></section><aside class="painel"></aside></div>`;
  const raiz = app.firstChild, painel = raiz.querySelector('.painel'), quadro = raiz.querySelector('.quadro'), ligacao = raiz.querySelector('.ligacao'), codigo = raiz.querySelector('.codigo');
  const canto = raiz.querySelector('.canto'), conversa = criarConversa(canto.firstChild);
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
  const SOM_DO_LUGAR = { Itaipu: 'agua', 'Cataratas do Iguaçu': 'agua', 'Sete Quedas': 'agua', 'Igrejinha de Pedra': 'sino' };
  let pararLugar = () => {};
  const mapa = criarMapa(raiz.querySelector('.trilha'), {
    aoTocarLugar(nome) {
      pararLugar();
      if (e?.config.rio) { const [som, volume] = SOM_RIO[nome]; pararLugar = gravacao(som, { volume }); } else if (SOM_DO_LUGAR[nome]) pararLugar = gravacao(SOM_DO_LUGAR[nome], { volume: 0.55 });
      else tocar(nome === 'Ponte Ayrton Senna' ? 'buzina' : 'clarim');
    },
    aoAtirar(qual) {
      if (falando) return; // nada toca por cima da voz
      if (qual === 'perto') { gravacao('tiros-perto', { volume: 0.4 }); gravacao('ricochete', { volume: 0.5, espera: 0.55 }); }
      else gravacao(qual === 'longe' ? 'tiros-longe' : 'helicoptero', { volume: qual === 'longe' ? 0.22 : 0.3, fundo: true });
    },
    // Longe, o trovão demora mais e chega mais baixo.
    aoTrovejar: (perto) => gravacao(perto ? 'trovao-perto' : 'trovao-longe', perto ? { volume: 0.6 } : { volume: 0.3 + Math.random() * 0.15, espera: 0.5 + Math.random() * 0.9, tom: 0.9 + Math.random() * 0.2 }),
  });
  let e = null, anterior = null, caiu = false, andando = false, jaChorou = '', fichaChorou = null;
  raiz.addEventListener('pointerdown', destravarSom, { once: true });
  // Alguns aparelhos só liberam a música num toque ou tecla, e a calam depois de uma ligação: cada toque confere.
  for (const toque of ['click', 'keydown']) document.addEventListener(toque, cuidarDaMusica);
  musicaNoTabuleiro(true);
  // Narração política: devolve se falou. O que vem depois da voz vai em `aoFim`: nada toca por cima dela.
  const narrador = criarNarrador();
  let pararFala = () => {}, falando = false;
  function narrar(momento, opcoes) {
    const fala = ligado && politicaLigada() && narrador.sortear(momento, Date.now());
    if (!fala) return false;
    pararFala();
    falando = true;
    const parar = gravacao(`narracao/${fala}`, { volume: 1, espera: 0.5, ...opcoes, aoFim() { falando = false; opcoes?.aoFim?.(); } });
    pararFala = () => { falando = false; parar(); };
    return true;
  }
  // Quem perde a vez chora, uma vez só: se o tempo acabou e depois o leitor marcou Errou, não repete.
  function chorarNaVez(estado, espera, momento) {
    const vez = [estado.rodada, estado.puladas, estado.abertas.length].join();
    if (jaChorou === vez) { if (momento) narrar(momento); return; }
    jaChorou = vez;
    const { id, cor } = estado.jogadores[estado.vez];
    if (!momento || !narrar(momento)) chorar(cor, espera);
    mapa.humor(id, 'chora', 4200);
  }
  // O bicho grande no meio do rio, quando o leitor marca Acertou ou Errou.
  const passosDoAcerto = () => e.resultado.movimentos.find((m) => m.motivo === 'acertou')?.passos;
  function mostrarAcerto({ cor, nome }) {
    const passos = passosDoAcerto();
    gravacao('mergulho', { volume: 0.5 });
    cenaDoPalpite(raiz, { certo: true, bicho: animal(cor), rio: e.config.rio, titulo: e.config.rio ? gritoCerto() : 'Acertou!', texto: passos ? `${esc(nome)} avança ${casas(passos)}` : esc(nome) });
  }
  function mostrarErro({ cor, nome }) {
    gravacao('mergulho', { volume: 0.6, espera: 0.35 });
    cenaDoPalpite(raiz, { certo: false, bicho: animal(cor), rio: e.config.rio, titulo: e.config.rio ? gritoErrado() : 'Errou!', texto: `Não foi dessa vez, ${esc(nome)}`, peixe: DE_PERFIL.includes(cor) ? [42, -150] : undefined });
  }
  // Suspense: o coração bate nos 10 segundos finais, em dobro nos 5 últimos, e o tambor rufa nos 3.
  let pararTambor = null, batida = 0;
  function acabarSuspense() {
    raiz.classList.remove('suspense');
    clearTimeout(batida);
    pararTambor?.();
    pararTambor = null;
  }
  nosSegundosFinais((falta) => {
    if (!e?.prazo) return;
    raiz.classList.add('suspense');
    coracao(0.35 + (10 - falta) * 0.05);
    if (falta <= 5) batida = setTimeout(() => coracao(0.6), 500);
    if (falta <= 3) pararTambor ??= gravacao('tambor', { volume: 0.5 });
  });
  quandoAcabarTempo(() => {
    acabarSuspense();
    tocar('tempo');
    if (e?.fichaDe) { fichaChorou = e.prazo; chorar(jogador(e, e.fichaDe).cor, 0.65); mapa.humor(e.fichaDe, 'chora', 4200); } else if (e?.podePalpitar) chorarNaVez(e, 0.65);
  });

  const conexao = conectar(mesa, 'tabuleiro', {
    aoMudar(novo) {
      anterior = e;
      e = novo;
      desenhar(codigo, nomeDaSala(e));
      if (!e.abertas.length) jaChorou = '';
      const acabou = e.fase === 'resultado' || e.fase === 'fim';
      const agora = acabou && anterior && anterior.fase !== e.fase;
      if (anterior && e.rev !== anterior.rev) tirarCena();
      if (anterior) {
        if (agora && e.resultado.acertou) {
          const quem = jogador(e, e.resultado.acertou), { cor } = quem;
          tocar('acertou');
          mostrarAcerto(quem);
          if (e.fase !== 'fim' && !narrar(passosDoAcerto() >= 10 ? 'acertouMuito' : 'acertou')) comemorar(cor, 0.5);
        } else if (e.abertas.length > anterior.abertas.length) {
          tocar('pista');
          const { id } = e.jogadores[e.vez], tipo = e.surpresa?.tipo;
          if (tipo === 'perde') { chorarNaVez(e, 0.3, 'recuou'); mapa.enfeitar(id, 'nuvem'); mapa.raio(id); }
          if (tipo === 'volta') narrar('recuou', { espera: 0.9 });
          if (tipo === 'anda') narrar('avancou', { espera: 0.9 });
          if (tipo === 'pergunta') gravacao('pandeiro', { volume: 0.5 });
          if (tipo === 'ficha') mapa.enfeitar(id, 'moeda');
        } else if (e.rodada === anterior.rodada && e.puladas === anterior.puladas && e.abertas.length === anterior.abertas.length && ['pistas', 'resultado', 'fim'].includes(e.fase)) {
          // Com 2 pessoas a vez não muda depois do erro: o que mostra o erro é o palpite deixar de valer. Ficha gasta sem acerto também é erro.
          const daFicha = e.jogadores.find((j) => j.fichas < (jogador(anterior, j.id)?.fichas ?? 0));
          if (e.fichaDe && !anterior.fichaDe) tocar('pista');
          if (daFicha) { mostrarErro(daFicha); if (!narrar('errou') && (!anterior.prazo || fichaChorou !== anterior.prazo)) chorar(daFicha.cor, 0.9); } else if (anterior.podePalpitar && !e.podePalpitar) { mostrarErro(anterior.jogadores[anterior.vez]); chorarNaVez(anterior, 0.9, 'errou'); }
        }
      }
      // A pergunta carioca foi respondida.
      if (e.surpresa?.marcada !== undefined && anterior?.surpresa && anterior.surpresa.marcada === undefined) {
        const { id, cor } = e.jogadores[e.vez], { certo } = e.surpresa;
        tocar(certo ? 'acertou' : 'tempo');
        if (!narrar(certo ? 'avancou' : 'recuou', { espera: 0.6 })) (certo ? comemorar : chorar)(cor, 0.4);
        mapa.humor(id, certo ? 'danca' : 'chora', 3600);
      }
      // O celular troca de mão: antes de a carta abrir e logo depois.
      if (!e.config.distancia && e.fase === 'passar' && ['cadastro', 'resultado'].includes(anterior?.fase)) narrar('leitor');
      if (e.fase === 'pistas' && anterior?.fase === 'passar') narrar('abriu');
      if (anterior?.fase === 'fim' && e.fase !== 'fim') pararFala();
      // A ordem do dia vira cena: a correnteza leva para a frente e o redemoinho puxa para trás.
      const levado = anterior && e.rodada === anterior.rodada && (e.surpresa ? e.abertas.length > anterior.abertas.length || e.surpresa.marcada !== anterior.surpresa?.marcada : ['manda', 'recua'].includes(anterior.surpresa?.tipo) && e.abertas.length === anterior.abertas.length)
        ? e.jogadores.find((j) => j.pos !== jogador(anterior, j.id)?.pos && !e.resultado?.movimentos.some((m) => m.id === j.id)) : null;
      const cena = levado && { id: levado.id, tipo: levado.pos > jogador(anterior, levado.id).pos ? 'corrente' : 'voragem' };
      if (cena) gravacao('mergulho', { volume: 0.6 });
      if (!e.prazo || e.prazo !== anterior?.prazo) acabarSuspense();
      if (agora) andando = true;
      else if (!acabou) andando = false;
      mapa.atualizar(e, agora ? e.resultado.movimentos : null, () => {
        if (!andando) return;
        andando = false;
        if (e.fase === 'fim') {
          const { cor } = jogador(e, e.vencedor);
          tocar('fim');
          const palmas = (espera) => gravacao('palmas', { volume: 0.5, espera });
          if (!narrar('vitoria', { espera: 1.2, aoFim: () => palmas(0) })) { comemorar(cor, 1); palmas(1.6); }
          mapa.festejar(e.vencedor, (n) => { if (n % 3 === 0 && n < 24 && !falando) gravacao('fogos', { volume: 0.3 + Math.random() * 0.25, tom: 0.8 + Math.random() * 0.5 }); });
        } else {
          if (e.resultado.acertou) mapa.humor(e.resultado.acertou, 'danca', 4500);
          narrar('vez');
        }
        pintar();
      }, cena);
      if (foiPulada(anterior, e)) avisar('Carta pulada. Escolha um número da nova.');
      pintar();
    },
    aoCair(v) { if (v !== caiu) { caiu = v; pintarLigacao(); } },
    aoPerder() { avisar('Essa sala não existe mais.'); trocarSala(); },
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
        ${e.config.distancia ? `<i class="onde">${esc(lar(e, j.lar))}</i>` : ''}${fichas(j)}<strong>${andando ? '' : j.pos}</strong></li>`;
    }).join('')}</ul>`;
  }

  // Fica no centro do tabuleiro: a categoria da carta e os 20 números, que dão lugar à pista enquanto se pensa no palpite.
  function numeros() {
    const topo = `<div class="categoria ${e.categoria}"><b>${iconeCategoria(e.categoria)}${CATEGORIAS[e.categoria]}</b></div>`;
    if (e.pistaAtual) {
      const { n, texto } = e.pistaAtual;
      return `${topo}<div class="pista ${texto.length > 55 ? 'longa' : ''}" role="status"><b>${n}</b><p>${esc(texto)}</p></div>`;
    }
    const livre = e.fase === 'pistas' && !e.naVez.length && !e.fichaDe && !e.config.distancia; // a distância, só o celular da vez abre
    return `${topo}<div class="numeros ${livre ? 'livre' : ''}">${Array.from({ length: 20 }, (_, i) => i + 1).map((n) => {
      const aberta = e.abertas.includes(n);
      return `<button data-n="${n}" class="${e.naVez.includes(n) && e.fase === 'pistas' ? 'atual' : ''}" ${aberta || !livre ? 'disabled' : ''} ${aberta ? 'data-aberta' : ''}>${n}</button>`;
    }).join('')}</div>`;
  }

  // Os três primeiros no pódio, com o vencedor no alto.
  const classificados = () => [...e.jogadores].sort((a, b) => (b.id === e.vencedor) - (a.id === e.vencedor) || b.pos - a.pos);
  const palco = () => `<div class="palco">${classificados().slice(0, 3).map((j, i) => `<div class="degrau d${i + 1}">${miniatura(j.cor, i ? '' : 'campeao')}<b>${i + 1}º</b><span>${esc(j.nome)}</span></div>`).join('')}</div>`;
  const medalhasDe = (j) => (e.medalhas ?? []).filter((m) => m.ids.includes(j.id)).map((m) => `<em class="medalha"><svg viewBox="0 0 20 26" aria-hidden="true"><path fill="#b8332a" d="M4 0h5l3 10H7Z"/><path fill="#3978b8" d="M16 0h-5L8 10h5Z"/><circle cx="10" cy="17" r="8" fill="#f5b81f" stroke="#a87407" stroke-width="1.500"/><path fill="#fff4c9" d="M10 11.500l1.600 3.400 3.700.5-2.700 2.500.7 3.700-3.300-1.800-3.300 1.800.7-3.700-2.700-2.500 3.700-.5Z"/></svg><span><b>${m.nome}</b> ${m.porque}</span></em>`).join('');

  function rodada() {
    const leitor = e.jogadores[e.leitor], vez = e.jogadores[e.vez];
    if (e.fase === 'passar' && e.config.distancia) return laresDoTabuleiro(e);
    if (e.fase === 'passar') {
      return `<div class="chamada">${miniatura(leitor.cor)}<h2>${esc(leitor.nome)} lê esta carta</h2><p>${e.palavraDe ? 'É uma palavra cadastrada por quem lê. ' : ''}Pegue o celular e toque em abrir. Não deixe ninguém ver.</p></div>
        ${e.conectados.cartas ? '' : `<div class="lembrete"><img src="/api/salas/${mesa}/qr" alt="QR code para conectar o celular"><p>Nenhum celular conectado. Leia o QR code ou abra Cartas e digite <b>${mesa}</b>.</p></div>`}`;
    }
    const vale = Math.max(1, 20 - e.abertas.length - (e.podePalpitar ? 0 : 1));
    if (e.surpresa) return surpresa(e, !e.config.distancia);
    const anteriores = e.pistasLidas.filter((p) => p.n !== e.pistaAtual?.n);
    const lidas = anteriores.length ? `<ol class="lidas">${anteriores.reverse().map((p) => `<li value="${p.n}">${esc(p.texto)}</li>`).join('')}</ol>` : '';
    if (e.fichaDe) {
      const j = jogador(e, e.fichaDe);
      return `<div class="chamada">${miniatura(j.cor)}<h2>${esc(j.nome)} usa a ficha</h2><p>Dê o seu palpite. Acertar agora vale ${casas(Math.max(1, 20 - e.abertas.length))}.</p></div>${relogio(e)}${lidas}`;
    }
    return `<div class="chamada">${miniatura(vez.cor)}<h2>Vez de ${esc(vez.nome)}</h2><p>${e.config.distancia ? `${esc(lar(e, vez.lar))}, pelo celular. Vale ${casas(vale)}.` : `${e.podePalpitar ? 'Leia a pista e dê seu palpite.' : 'Escolha um número.'} Acertar agora vale ${casas(vale)}.`}</p></div>${relogio(e)}${e.config.distancia ? '' : botaoPular}${lidas}`;
  }

  function fimDaRodada() {
    if (andando) return `<div class="resposta"><small>Era</small><h2>${esc(e.carta.resposta)}</h2></div>${resumo(e)}`;
    if (e.fase === 'fim') {
      const v = jogador(e, e.vencedor);
      return `<div class="vitoria">${miniatura(v.cor, 'campeao')}<small>Missão cumprida</small><h2>${esc(v.nome)} venceu</h2><p>A última resposta era ${esc(e.carta.resposta)}.</p>${palco()}</div>
        <ol class="podio">${classificados().map((j) => `<li>${miniatura(j.cor)}<b>${esc(j.nome)}</b>${vitorias(e, j)}<span>${casas(j.pos)}, ${j.acertos} ${j.acertos === 1 ? 'acerto' : 'acertos'}</span>${medalhasDe(j)}</li>`).join('')}</ol>
        ${esperaNoTabuleiro(e) || '<button class="botao grande" data-t="novo-ja">Novo jogo</button>'}`;
    }
    return `<div class="resposta"><small>Era</small><h2>${esc(e.carta.resposta)}</h2></div>${resumo(e)}
      ${esperaNoTabuleiro(e) || '<button class="botao grande" data-t="proxima">Próxima rodada</button>'}`;
  }

  function pintar() {
    raiz.dataset.fase = e.fase;
    raiz.classList.toggle('longe', e.config.distancia);
    canto.hidden = !e.config.distancia || e.fase === 'cadastro' || !conversa.atualizar(e);
    raiz.classList.toggle('conversando', !canto.hidden);
    if (e.config.rio) preparar('tiros-perto', 'tiros-longe', 'ricochete', 'helicoptero', 'pandeiro');
    else if (raiz.classList.contains('extremo')) preparar('trovao-perto', 'trovao-longe');
    musicaDoRio(e.config.rio);
    raiz.classList.toggle('muitos', e.jogadores.length > 6);
    pintarLigacao();
    desenhar(quadro, e.fase === 'cadastro' ? '' : e.fase === 'fim' && !andando ? palco() : numeros());
    raiz.classList.toggle('festejando', e.fase === 'fim' && !andando);
    if (e.fase === 'cadastro') {
      desenhar(painel, `<section class="parear"><img src="/api/salas/${mesa}/qr" alt="QR code para conectar o celular"><div><h2>Conecte o celular</h2>
        <p>Aponte a câmera para o QR code, ou abra Cartas e digite:</p><b class="codigo-grande">${mesa}</b></div></section>${e.config.distancia && !e.souPrincipal ? laresDoTabuleiro(e) : cadastro(e)}`);
    } else {
      const acabou = e.fase === 'resultado' || e.fase === 'fim', naVez = e.fase === 'pistas' && !e.surpresa;
      desenhar(painel, `<section class="agora ${naVez ? '' : 'aviso'}">${acabou ? fimDaRodada() : rodada()}</section>${e.fase === 'fim' && !andando ? '' : placar()}`);
    }
  }

  function menu() {
    abrirJanela('Menu', `<div class="pilha">
      ${e.podeDesfazer ? '<button class="botao vazado" data-j="desfazer">Desfazer a última jogada</button>' : ''}
      <button class="botao vazado" data-j="regras">Como jogar</button>
      ${e.fase === 'cadastro' || (e.config.distancia && !e.souPrincipal) ? '' : '<button class="botao vazado" data-j="novo">Novo jogo</button>'}
      <button class="botao vazado" data-j="outra">Trocar de sala</button>
      <button class="botao vazado" data-j="jogos">Ver todos os jogos</button>
      <button class="botao vazado" data-j="recado">Erro ou sugestão</button></div>`, (j) => ({
      desfazer: () => conexao.agir('desfazer'),
      regras: comoJogar,
      novo: () => confirmar('Novo jogo?', 'A partida atual acaba aqui. Os jogadores continuam cadastrados.', 'Novo jogo', () => conexao.agir('novoJogo')),
      outra: trocarSala,
      jogos: () => { location.href = '/'; },
      recado: () => abrirRecado('cardoso-9'),
    })[j]());
  }

  const telaCheia = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()?.catch(() => {}));
  // A engrenagem: cada escolha vale na hora, e a janela continua aberta.
  function ajustes() {
    const opcoes = (j, atual, lista, classe = '') => `<div class="segmentos ${classe}">${lista.map(([id, nome]) => `<button data-j="${j}" data-fica data-id="${id}" aria-pressed="${id === atual}">${nome}</button>`).join('')}</div>`;
    abrirJanela('Configurações', `<div class="pilha">
      <h3>Música de fundo</h3>${opcoes('musica', ligado ? musicaAtual() : 'nenhuma', [...Object.entries(MUSICAS).map(([id, m]) => [id, m.nome]), ['nenhuma', 'Sem música']], 'musicas')}
      <h3>Pistas anteriores no tabuleiro</h3>${opcoes('pistas', e.config.mostrarPistas ? 'sim' : 'nao', [['sim', 'Mostrar'], ['nao', 'Esconder']])}
      ${e.fase === 'cadastro' ? '' : `<h3>Relógio do palpite</h3>${opcoes('tempo', e.config.tempo, [[0, 'Desligado'], [30, '30 s'], [60, '60 s']])}`}
      <h3>Tela</h3><div class="segmentos"><button data-j="tema" data-fica>Dia ou noite</button>${document.fullscreenEnabled ? '<button data-j="cheia" data-fica>Tela cheia</button>' : ''}</div>
      <h3>Modo Rio de Janeiro</h3>${opcoes('rio', e.config.rio ? 'sim' : 'nao', [['nao', 'Desligado'], ['sim', 'Ligado']])}
      <p class="fraco">Cenário, cartas e perguntas do Rio, com praia, calor e tiroteio. Humor para adultos. ${e.fase === 'cadastro' ? '' : 'As cartas mudam na próxima rodada.'}</p>
      <h3>Narração política</h3>${opcoes('politica', ligado && politicaLigada() ? 'sim' : 'nao', [['nao', 'Desligada'], ['sim', 'Ligada']])}
      <p class="fraco">Imitação de humor, não são as vozes reais. Desliga sozinha depois de 12 horas.</p></div>`, (j, b) => {
      if (j === 'tema') return trocarTema();
      if (j === 'cheia') return telaCheia();
      const { id } = b.dataset;
      ({
        musica: () => escolherMusica(id),
        pistas: () => conexao.agir('configurar', { mostrarPistas: id === 'sim' }),
        tempo: () => conexao.agir('configurar', { tempo: Number(id) }),
        rio: () => conexao.agir('configurar', { rio: id === 'sim' }),
        politica() { escolherPolitica(id === 'sim'); if (id === 'nao') pararFala(); },
      })[j]();
      for (const outro of b.parentNode.children) outro.setAttribute('aria-pressed', outro === b);
      pintarLigacao();
    });
  }

  raiz.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || !e && b.dataset.t !== 'sair') return;
    if (b.dataset.n) return conexao.agir('abrirPista', { numero: Number(b.dataset.n) });
    if (b.dataset.a) return conexao.agir(...acaoDoBotao(b));
    if (tocarNosLares(b, e, conexao, mesa)) return;
    ({
      sair, menu, ajustes, iniciar: () => comecar(e, conexao), tema: trocarTema, cheia: telaCheia, painel: alternarPainel,
      som: () => { alternarSom(); pintarLigacao(); },
      pular: () => pularCarta(e, conexao),
      zerar: () => zerarVistas(e, conexao),
      proxima: () => conexao.agir('proximaRodada'),
      'novo-ja': () => conexao.agir('novoJogo'),
    })[b.dataset.t]?.();
  });
  return () => { musicaNoTabuleiro(false); tirarCena(); for (const toque of ['click', 'keydown']) document.removeEventListener(toque, cuidarDaMusica); acabarSuspense(); pararLugar(); pararFala(); conexao.fechar(); mapa.fechar(); };
}
