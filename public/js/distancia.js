// O celular de quem joga a distância: a pista, a vez, a conversa das respostas e o palpite escrito.
import { cadastro, CATEGORIAS, desenhar, esc, guardar, iconeCategoria, jogador, ler, miniatura, relogio, resumo, surpresa } from './ui.js';
import { criarConversa } from './conversa.js';
import { assumir, lar, listaDeLares, quadroDeLares } from './lares.js';
import { maiusculas } from './palpite.js';

export function criarCelularDistante({ raiz, tela, mesa, conexao }) {
  const CHAVE = `lar:${mesa}`;
  let e = null, meu = Number(ler(CHAVE)) || null, partes = null, comFicha = null, escolhendo = false;

  // A tela é dividida em partes que se redesenham separadas: a resposta que chega não apaga o que se está escrevendo.
  function montar() {
    if (partes) return;
    tela.classList.add('longe');
    tela.innerHTML = '<div class="longe-topo"></div><ul class="longe-placar"></ul><div class="longe-corpo"></div><section class="conversa" aria-label="Respostas"><ol></ol></section><form class="longe-fala" autocomplete="off"></form>';
    const [topo, placar, corpo, conversa, fala] = tela.children;
    partes = { topo, placar, corpo, fala, lista: conversa.firstChild, conversa: criarConversa(conversa.firstChild) };
    olho.observe(partes.lista);
    fala.addEventListener('submit', enviar);
    fala.addEventListener('input', arrumar);
    fala.addEventListener('compositionend', arrumar);
  }
  function desmontar() {
    if (!partes) return;
    partes = null;
    olho.disconnect();
    tela.classList.remove('longe');
    tela.innerHTML = '';
    tela.ultimoHtml = null;
  }
  // Escreveu "Violão", aparece "VIOLAO", com o cursor no mesmo lugar.
  function arrumar(ev) {
    const campo = ev.target;
    if (ev.isComposing || campo.type !== 'text') return;
    const limpo = maiusculas(campo.value);
    if (limpo !== campo.value) {
      const ate = maiusculas(campo.value.slice(0, campo.selectionStart)).length;
      campo.value = limpo;
      campo.setSelectionRange(ate, ate);
    }
    partes.fala.querySelector('.enviar').disabled = !limpo.trim();
  }
  async function enviar(ev) {
    ev.preventDefault();
    const campo = partes?.fala.elements.palpite, texto = maiusculas(campo?.value ?? '').trim();
    if (!texto) return;
    if (await conexao.agir('responder', { texto, lar: meu, ...(comFicha && { id: comFicha }) })) { comFicha = null; campo.value = ''; if (e) pintar(e); }
  }

  const daqui = (j) => j.lar === meu;
  // Com o teclado aberto, a tela encolhe até ele: a pista e o campo continuam à vista.
  const janela = window.visualViewport;
  function caber() {
    const aberto = janela && partes && document.activeElement === partes.fala.elements.palpite && innerHeight - janela.height > 120;
    raiz.style.height = aberto ? `${janela.height}px` : '';
    raiz.classList.toggle('teclando', Boolean(aberto));
    if (aberto) { scrollTo(0, 0); partes.conversa.fim(); }
  }
  janela?.addEventListener('resize', caber);
  // O campo de escrever aparece e some: a última resposta continua à vista.
  const olho = new ResizeObserver(() => partes?.conversa.fim());

  function corpo(vez) {
    if (e.surpresa) return `${surpresa(e, daqui(vez))}${daqui(vez) ? '' : `<p class="fraco">Quem continua é ${esc(vez.nome)}, em ${esc(lar(e, vez.lar))}.</p>`}`;
    const pista = e.pistaAtual ? `<blockquote><b>${e.pistaAtual.n}</b>${esc(e.pistaAtual.texto)}</blockquote>${relogio(e)}` : '';
    const quem = `<div class="longe-vez ${daqui(vez) ? 'minha' : ''}">${miniatura(vez.cor)}<p><b>Vez de ${esc(vez.nome)}</b><span>${daqui(vez) ? (pista ? 'Escreva o palpite aqui embaixo.' : 'Escolha um número.') : `${esc(lar(e, vez.lar))} ${pista ? 'está pensando no palpite.' : 'está escolhendo um número.'}`}</span></p></div>`;
    const numeros = !pista && daqui(vez) ? `<div class="numeros">${Array.from({ length: 20 }, (_, i) => i + 1).map((n) => `<button data-n="${n}" ${e.abertas.includes(n) ? 'disabled data-aberta' : ''}>${n}</button>`).join('')}</div>` : '';
    const antes = e.pistasLidas.filter((p) => p.n !== e.pistaAtual?.n);
    const lidas = antes.length ? `<details class="todas"><summary>Pistas anteriores</summary><ol class="lidas">${antes.reverse().map((p) => `<li value="${p.n}">${esc(p.texto)}</li>`).join('')}</ol></details>` : '';
    return `${quem}${pista}${numeros}${lidas}`;
  }

  function fala(vez) {
    if (e.fase !== 'pistas' || e.surpresa) return '';
    const naVez = e.podePalpitar && daqui(vez), quem = comFicha ? jogador(e, comFicha) : naVez ? vez : null;
    const outros = e.abertas.length ? e.jogadores.filter((j) => j.fichas && daqui(j) && j !== quem && !(naVez && j === vez)) : [];
    const fichas = comFicha ? '<button type="button" class="discreto" data-t="sem-ficha">Guardar a ficha</button>'
      : outros.map((j) => `<button type="button" class="botao vazado com-peao" data-t="com-ficha" data-id="${j.id}">${miniatura(j.cor)}${esc(j.nome)} usa a ficha</button>`).join('');
    if (!quem) return fichas;
    return `<label for="palpite">${esc(quem.nome)}, qual é a resposta?${comFicha ? ' Se errar, perde a ficha.' : ''}</label>
      <div class="escrever"><input id="palpite" name="palpite" type="text" maxlength="40" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="ESCREVA AQUI"><button class="botao enviar" disabled>Enviar</button></div>
      <div class="longe-extras">${naVez && !comFicha ? '<button type="button" class="discreto" data-t="passar-vez">Passar a vez</button><button type="button" class="discreto" data-t="pular">Pular carta</button>' : ''}${fichas}</div>`;
  }

  // Devolve se a tela é desta parte.
  function pintar(novo) {
    e = novo;
    if (!e.config.distancia) { desmontar(); return false; }
    if (!e.lares.some((l) => l.id === meu)) meu = null;
    const inteira = (html) => { desmontar(); desenhar(tela, html); return true; };
    if (e.fase === 'cadastro' && e.souPrincipal && !escolhendo) return inteira(`<div class="meio">${cadastro(e, true)}</div>`);
    if (!meu || escolhendo) {
      return inteira(`<div class="meio escolher-lar"><h1>Em qual casa você está?</h1><p class="fraco">Este celular joga por quem estiver nela.</p>
        ${e.lares.map((l) => `<button class="lar" data-t="meu-lar" data-lar="${l.id}"><b>${esc(l.nome)}</b><span>${e.jogadores.filter((j) => j.lar === l.id).map((j) => miniatura(j.cor)).join('') || 'Ninguém ainda'}</span></button>`).join('')}</div>`);
    }
    if (e.fase === 'cadastro') return inteira(`<div class="meio"><h1>${esc(lar(e, meu))}</h1><p class="fraco">Este celular está pronto. O aparelho principal está preparando a partida.</p>${listaDeLares(e)}<button class="discreto" data-t="outro-lar">Estou em outra casa</button>${assumir}</div>`);
    if (e.fase === 'passar') {
      return inteira(e.souPrincipal ? `<div class="meio"><h1>Rodada ${e.rodada}</h1>${quadroDeLares(e)}</div><div class="rodape-acoes um"><button class="botao grande" data-a="abrirCarta">Começar a rodada</button></div>`
        : `<div class="meio"><h1>Rodada ${e.rodada}</h1><p class="fraco">O aparelho principal está conferindo quem está em cada casa. A rodada já começa.</p>${listaDeLares(e)}<button class="discreto" data-t="outro-lar">Estou em outra casa</button>${assumir}</div>`);
    }
    const nova = !partes;
    montar();
    const vez = e.jogadores[e.vez], acabou = e.fase !== 'pistas', n = e.palavrasNaResposta;
    if (comFicha && (acabou || e.surpresa || !jogador(e, comFicha)?.fichas)) comFicha = null;
    partes.topo.className = `longe-topo ${e.categoria}`;
    desenhar(partes.topo, `<b>${iconeCategoria(e.categoria)}${CATEGORIAS[e.categoria]}</b><span>${acabou ? `Rodada ${e.rodada}` : `<em>Resposta: </em>${n} ${n === 1 ? 'palavra' : 'palavras'}`}</span>`);
    desenhar(partes.placar, e.jogadores.map((j) => `<li class="${!acabou && j === vez ? 'da-vez' : ''} ${daqui(j) ? 'daqui' : ''}">${miniatura(j.cor)}<b>${j.pos}</b></li>`).join(''));
    if (acabou) {
      const fim = e.fase === 'fim';
      desenhar(partes.corpo, `<div class="resposta"><small>Era</small><h2>${esc(e.carta.resposta)}</h2></div>${fim ? `<h2>${esc(jogador(e, e.vencedor).nome)} venceu a partida</h2>` : ''}${resumo(e)}
        ${e.souPrincipal ? `<button class="botao grande" data-a="${fim ? 'novoJogo' : 'proximaRodada'}">${fim ? 'Novo jogo' : 'Próxima rodada'}</button>` : '<p class="fraco">O aparelho principal começa a próxima.</p>'}`);
    } else desenhar(partes.corpo, corpo(vez));
    desenhar(partes.fala, fala(vez));
    tela.classList.toggle('vazia', !partes.conversa.atualizar(e, meu));
    if (nova) partes.conversa.fim();
    return true;
  }

  const TOQUES = {
    'meu-lar'(b) { meu = Number(b.dataset.lar); escolhendo = false; guardar(CHAVE, String(meu)); },
    'outro-lar'() { escolhendo = true; },
    'com-ficha'(b) { comFicha = Number(b.dataset.id); },
    'sem-ficha'() { comFicha = null; },
    'passar-vez'() { conexao.agir('responder', { texto: '', lar: meu }); },
  };
  return {
    pintar,
    lar: () => (e?.config.distancia ? { lar: meu } : {}),
    tocar(b) {
      if (!Object.hasOwn(TOQUES, b.dataset.t ?? '')) return false;
      TOQUES[b.dataset.t](b);
      pintar(e);
      if (b.dataset.t === 'com-ficha') partes?.fala.elements.palpite?.focus();
      return true;
    },
    menu: () => (!e?.config.distancia ? '' : `<button class="botao vazado" data-j="outroLar">Estou em outra casa</button>${e.souPrincipal && e.fase === 'pistas' && !e.surpresa && !daqui(e.jogadores[e.vez]) ? `<button class="botao vazado" data-j="passarPorEle">Passar a vez de ${esc(e.jogadores[e.vez].nome)}</button>` : ''}`),
    acoesDoMenu: () => ({ outroLar() { escolhendo = true; pintar(e); }, passarPorEle: () => conexao.agir('responder', { texto: '', lar: meu }) }),
    fechar() { olho.disconnect(); janela?.removeEventListener('resize', caber); },
  };
}
