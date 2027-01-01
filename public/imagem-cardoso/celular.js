// O controle: monta as equipes, mostra a carta a quem representa e marca quem acertou.
// um: não há TV. O tabuleiro aparece aqui, e a palavra fica escondida depois que o tempo começa.
import { abrirRecado } from '../js/recado.js';
import { criarSom } from '../traco-secreto/js/som.js';
import { bicho, carta, casas, CATEGORIAS, comoJogar, corDe, criarRelogio, daVez, equipe, esc, juntar, LETRAS, letra, logo, manterAcesa, nomeEquipe, PERSONAGENS, pessoa, quem } from './comum.js';
import { criarFolha, criarLapis, ferramentas } from './lapis.js';
import { criarTabuleiro } from './tabuleiro.js';
import { falaDoBicho, SONS } from './tv.js';

const traco = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const ICONES = { voltar: traco('M15 5l-7 7 7 7'), menu: traco('M4 7h16M4 12h16M4 17h16'), x: traco('M6 6l12 12M18 6L6 18'), mais: traco('M12 5v14M5 12h14'), olho: traco('M2 12s4-6.500 10-6.500S22 12 22 12s-4 6.500-10 6.500S2 12 2 12ZM12 9.500a2.500 2.500 0 1 0 .01 0') };
const vibrar = (padrao) => { try { navigator.vibrate?.(padrao); } catch { /* sem vibração */ } };
const OPCOES = [
  ['forma', 'Como representar', [['mimica', 'Mímica'], ['desenho', 'Desenho'], ['sorteio', 'Os dois']]],
  ['tempo', 'Tempo', [[30, '30 s'], [60, '1 min'], [90, '1 min 30'], [120, '2 min']]],
  ['casas', 'Tabuleiro', [[30, 'Curto, 30 casas'], [50, 'Completo, 50 casas']]],
  ['continua', 'Quem acerta', [[true, 'Joga de novo'], [false, 'Passa a vez']]],
];

export function abrirCelular(raiz, ligar, { um = false, trocarSala, sair }) {
  raiz.innerHTML = `<div class="celular${um ? ' um' : ''}"><header class="barra"><button class="redondo" data-t="sair" aria-label="Ver todos os jogos">${ICONES.voltar}</button><strong>${logo}</strong><span class="ligacao"></span><button class="redondo" data-t="menu" aria-label="Menu">${ICONES.menu}</button></header>
    ${um ? '<div class="mapa" hidden></div>' : ''}<main></main><div class="janela" hidden><div class="corpo" role="dialog" aria-modal="true"></div></div><p class="aviso-baixo" role="status"></p></div>`;
  const tela = raiz.firstChild, $ = (s) => tela.querySelector(s), main = $('main'), janela = $('.janela'), corpo = $('.corpo'), ligacao = $('.ligacao'), aviso = $('.aviso-baixo'), caixaMapa = $('.mapa');
  const som = um ? criarSom(true, SONS) : null, mapa = um ? criarTabuleiro(caixaMapa, { som }) : null;
  let e = null, visto = null, ocupado = false, fechada = false, caiu = false, lapis = null, espelho = null, recebido = null, ultimoDesenho = null, sumir;

  function avisar(texto) {
    aviso.textContent = texto;
    aviso.classList.add('visivel');
    clearTimeout(sumir);
    sumir = setTimeout(() => aviso.classList.remove('visivel'), 3500);
  }
  const relogio = criarRelogio((s) => {
    for (const n of tela.querySelectorAll('.relogio')) { n.textContent = s; n.classList.toggle('pouco', s <= 10); }
    if (visto?.fase !== 'valendo') return;
    if (s <= 5 && s > 0 && visto.dono) vibrar(20);
    if (s <= 10 && s > 0) som?.manter('relogio', 1300, 0.9);
  });

  // ---- as telas
  const desfazer = (v) => (v.podeDesfazer ? '<button class="discreto" data-a="desfazer">Desfazer</button>' : '');
  function cadastro(v) {
    const falta = v.equipes.some((q) => q.gente.length < 2);
    return `<h1>Montem as equipes</h1><p>Toque no bicho para trocar. São 2 pessoas ou mais em cada equipe.</p>
      ${v.equipes.map((q) => `<section class="equipe" data-equipe="${q.id}" style="--cor:${corDe(q)}"><button class="escolhe" data-t="bicho" data-equipe="${q.id}" aria-label="Trocar o bicho da ${esc(nomeEquipe(q))}">${bicho(q.cor)}</button><div><h2>${esc(nomeEquipe(q))}</h2>
        <ul>${q.gente.map((g) => `<li>${esc(g.nome)}<button data-a="remover" data-id="${g.id}" aria-label="Tirar ${esc(g.nome)}">${ICONES.x}</button></li>`).join('')}</ul>
        <form data-equipe="${q.id}"><input name="nome" maxlength="16" autocomplete="off" autocapitalize="words" enterkeyhint="done" placeholder="Nome" aria-label="Nome de quem entra na ${esc(nomeEquipe(q))}"><button aria-label="Adicionar">${ICONES.mais}</button></form></div>
        ${v.equipes.length > 2 ? `<button class="tirar" data-a="tirarEquipe" data-equipe="${q.id}" aria-label="Tirar a ${esc(nomeEquipe(q))}">${ICONES.x}</button>` : ''}</section>`).join('')}
      <div class="mais">${v.equipes.length < 4 ? '<button class="botao claro" data-a="novaEquipe">Mais uma equipe</button>' : ''}</div>
      <div class="opcoes">${OPCOES.map(([chave, nome, lista]) => `<fieldset><legend>${nome}</legend>${lista.map(([valor, t]) => `<button data-opcao="${chave}" data-valor='${JSON.stringify(valor)}' aria-pressed="${v.config[chave] === valor}">${t}</button>`).join('')}</fieldset>`).join('')}</div>
      <footer><button class="botao" data-a="iniciar" ${falta ? 'disabled' : ''}>${falta ? 'Falta gente nas equipes' : 'Começar'}</button>${desfazer(v)}</footer>`;
  }
  const selo = (v) => ({ comum: '', todos: '<p class="selo todos">Todos jogam</p>', escolha: '<p class="selo escolha">Escolha a categoria e todos jogam</p>' })[v.tipo];
  const noFim = (v) => (daVez(v).casa === v.config.casas ? `<p class="aviso">${esc(nomeEquipe(daVez(v)))} está no Fim: se acertar agora, ganha!</p>` : '');
  function vez(v) {
    const [r, ...outros] = v.reps, nome = esc(pessoa(v, r)), andou = v.passo && equipe(v, v.passo.equipe);
    return `<div class="meio">${andou && !um ? `<p class="andou">Saiu ${v.passo.dado}: ${esc(nomeEquipe(andou))} andou ${casas(v.passo.para - v.passo.de)}</p>` : ''}${selo(v)}
      <p>Passe o celular para</p><div class="representa">${bicho(equipe(v, r.equipe).cor, 'feliz')}<h1>${nome}</h1></div>
      ${outros.length ? `<p>${v.config.forma === 'desenho' ? 'Uma pessoa desenha para todas as equipes.' : `Chame também ${esc(juntar(outros.map((x) => pessoa(v, x))))}. ${outros.length > 1 ? 'Vocês leem' : 'Vocês dois leem'} a mesma carta.`}</p>` : ''}${noFim(v)}</div>
      <footer>${v.tipo === 'escolha' ? `<p>${nome}, escolha a categoria:</p><div class="categorias">${LETRAS.map((l) => `<button data-a="abrir" data-letra="${l}">${letra(l)}${CATEGORIAS[l].nome}</button>`).join('')}</div>` : `<button class="botao" data-a="abrir">Sou ${nome}: jogar o dado</button>`}
      <div class="trocas">${v.reps.map((x) => (equipe(v, x.equipe).gente.length > 1 ? `<button class="discreto" data-a="trocarRep" data-equipe="${x.equipe}">Trocar ${esc(pessoa(v, x))}</button>` : '')).join('')}${desfazer(v)}</div></footer>`;
  }
  const desenha = (v) => v.forma === 'desenho';
  const verbo = (v) => (desenha(v) ? 'desenho' : v.reps.length > 1 ? 'mímica, todos juntos' : 'mímica');
  function lendo(v) {
    if (!v.segredo) return deFora(v);
    const todos = v.reps.length > 1 && !desenha(v);
    return `<div class="meio">${selo(v)}<p>${todos ? `Só ${esc(quem(v))} podem ver:` : 'Só você pode ver:'}</p>${carta(v, esc(v.segredo))}<p class="manda">Agora é <b>${verbo(v)}</b>.${um ? ' Decore: a palavra some quando o tempo começar.' : ''}</p></div>
      <footer>${v.dono ? `<button class="botao" data-a="valer">Começar o tempo</button><button class="discreto" data-a="pular">Trocar a palavra</button>` : `<p>O tempo começa no celular de ${esc(pessoa(v, v.reps[0]))}.</p>`}</footer>`;
  }
  const marcar = (v) => `<div class="marcar n${v.reps.length}">${v.reps.map((r) => { const q = equipe(v, r.equipe); return `<button data-a="acertar" data-equipe="${q.id}">${bicho(q.cor)}<span>${v.reps.length > 1 ? `${PERSONAGENS[q.cor]} acertou` : 'Acertou!'}</span></button>`; }).join('')}</div>`;
  const espiar = (v) => `<button class="espiar" data-t="espiar">${ICONES.olho}<span>Segure para ver a palavra</span><b hidden>${esc(v.segredo)}</b></button>`;
  function valendo(v) {
    if (!v.segredo) return deFora(v);
    const acoes = v.dono ? `<div class="trocas"><button class="discreto" data-t="desistir">Ninguém acertou</button><button class="discreto" data-t="pular">Trocar a palavra</button></div>` : '';
    if (desenha(v)) return `<div class="topo">${um ? espiar(v) : `<h1>${esc(v.segredo)}</h1>`}<b class="relogio"></b></div><div class="area"><canvas aria-label="Folha de desenho"></canvas></div>${ferramentas}<footer>${marcar(v)}${acoes}</footer>`;
    return `<div class="meio"><b class="relogio grande"></b>${um ? espiar(v) : `<h1 class="palavra">${esc(v.segredo)}</h1>`}<p>${um ? 'Deixe o celular à vista. Sem falar e sem fazer som!' : 'Solte o celular e represente. Sem falar e sem fazer som!'}</p></div><footer><p>Quando alguém acertar, toque aqui:</p>${marcar(v)}${acoes}</footer>`;
  }
  // Os outros celulares não recebem a palavra, mas podem marcar o acerto: quem faz mímica está com as mãos ocupadas.
  function deFora(v) {
    const podeVer = v.reps.length > 1 && !desenha(v), nomes = esc(desenha(v) ? pessoa(v, v.reps[0]) : quem(v));
    return `<div class="meio">${letra(v.letra, 'enorme')}<h1>${CATEGORIAS[v.letra].nome}</h1>${v.fase === 'valendo' ? '<b class="relogio grande"></b>' : ''}<p>${v.fase === 'valendo' ? `${nomes} ${desenha(v) ? 'desenha' : podeVer ? 'fazem a mímica' : 'faz a mímica'}. Diga o seu palpite em voz alta!` : `${nomes} ${podeVer ? 'estão lendo' : 'está lendo'} a carta em outro celular.`}</p></div>
      <footer>${v.fase === 'valendo' ? marcar(v) : ''}<div class="trocas">${podeVer ? '<button class="discreto" data-t="verCarta">Também represento: ver a carta</button>' : ''}<button class="discreto" data-t="assumir">Continuar neste celular</button></div></footer>`;
  }
  const corrigir = '<button class="discreto" data-t="corrigir">Corrigir quem acertou</button>';
  function acertou(v) {
    const q = equipe(v, v.resultado.equipe);
    return `<div class="meio">${desenhoPronto(v)}<p>A palavra era</p><h1 class="palavra">${esc(v.palavra)}</h1><div class="representa">${bicho(q.cor, 'feliz')}</div><p><b>${esc(nomeEquipe(q))} acertou!</b></p></div><footer><button class="botao" data-a="andar">Jogar o dado e andar</button>${corrigir}${desfazer(v)}</footer>`;
  }
  const errou = (v) => `<div class="meio">${desenhoPronto(v)}<p>A palavra era</p><h1 class="palavra">${esc(v.palavra)}</h1><div class="representa">${bicho(daVez(v).cor, 'triste')}</div><p>Ninguém acertou, e a vez passa.</p></div><footer><button class="botao" data-a="seguir">Próxima equipe</button>${corrigir}${desfazer(v)}</footer>`;
  const desenhoPronto = (v) => (um && desenha(v) && ultimoDesenho?.f === v.folha ? '<canvas class="pronto" width="600" height="600" aria-label="O desenho"></canvas>' : '');
  function fim(v) {
    const q = equipe(v, v.resultado.equipe), n = v.vitorias[q.cor] ?? 0;
    return `<div class="meio"><div class="representa">${bicho(q.cor, 'feliz danca')}</div><h1>${esc(nomeEquipe(q))} ganhou!</h1><p>${esc(juntar(q.gente.map((g) => g.nome)))}</p><p>A última palavra foi <b>${esc(v.palavra)}</b>. ${n > 1 ? `São ${n} vitórias nesta sala.` : 'É a primeira vitória nesta sala.'}</p></div><footer><button class="botao" data-a="novoJogo">Jogar de novo</button>${corrigir}</footer>`;
  }

  // ---- monta a tela
  const naFolha = (v) => v.fase === 'valendo' && desenha(v) && v.dono;
  const esperar = (ms) => new Promise((r) => { setTimeout(r, ms); });
  async function pintar() {
    if (ocupado || !e || fechada) return;
    ocupado = true;
    const v = e, antes = visto, mudou = !antes || antes.fase !== v.fase || antes.jogada !== v.jogada;
    visto = v;
    if (mudou) { janela.hidden = true; }
    tela.className = `celular f-${v.fase}${um ? ' um' : ''}${naFolha(v) ? ' na-folha' : ''}`;
    tela.style.setProperty('--equipe', v.fase === 'cadastro' ? '#1c1418' : corDe(daVez(v)));
    relogio.acertar(v);
    if (lapis && (!naFolha(v) || lapis.numero !== v.folha)) { ultimoDesenho = { f: lapis.numero, tracos: lapis.tracos }; lapis.fechar(); lapis = null; }
    if (v.fase !== 'valendo') { som?.parar('relogio'); som?.parar('grafite'); }
    if (um) await encenar(v, antes);
    else if (v.fase === 'carta' && v.dono && antes?.fase === 'vez' && v.tipo !== 'escolha') {
      // O mesmo tempo do dado que rola na TV.
      main.innerHTML = '<div class="meio"><div class="sorteando"></div></div>';
      const alvo = main.querySelector('.sorteando');
      for (let i = 0; i < 12 && !fechada; i++) { alvo.innerHTML = letra(LETRAS[(i * 5 + 1) % 6], 'enorme'); await esperar(70 + i * 9); }
      alvo.innerHTML = letra(v.letra, 'enorme');
      await esperar(600);
    }
    if (fechada) return;
    if (!lapis) {
      const html = { cadastro, vez, carta: lendo, valendo, acertou, errou, fim }[v.fase](v);
      if (v.fase === 'cadastro' && antes?.fase === 'cadastro') refazerCadastro(html);
      else if (main.antes !== html || mudou) { main.innerHTML = html; if (mudou) main.scrollTop = 0; }
      main.antes = html;
      if (naFolha(v)) {
        lapis = criarLapis(main, { numero: v.folha, mandar: (m) => conexao.traco(m), aoRiscar: () => som?.manter('grafite', 220, 0.4) });
        if (recebido) lapis.receber(recebido);
      }
      const pronto = main.querySelector('.pronto');
      if (pronto) { espelho?.fechar(); espelho = criarFolha(pronto, { cor: '#17131a' }); espelho.receber({ t: 'tudo', tracos: ultimoDesenho.tracos }); }
    }
    if (v.fase === 'valendo') relogio.repetir();
    if (mudou && v.segredo) vibrar([30, 60, 30]);
    ligarTexto();
    ocupado = false;
    if (e !== v) pintar();
  }
  // Com um celular só, o tabuleiro fica em cima e faz as cenas da TV.
  async function encenar(v, antes) {
    const mostra = ['vez', 'acertou', 'errou', 'fim'].includes(v.fase) || (v.fase === 'carta' && antes?.fase === 'vez');
    const passo = v.passo && antes?.fase === 'acertou' && v.passo.jogada === antes.jogada && v.fase === 'vez' ? v.passo : null;
    caixaMapa.hidden = !mostra || Boolean(v.forma === 'desenho' && v.resultado && ultimoDesenho?.f === v.folha);
    if (v.fase !== 'cadastro') mapa.mostrar(v, { menos: passo });
    if (v.fase !== 'carta') mapa.vazio();
    if (passo) {
      main.innerHTML = `<div class="meio"><p>${esc(nomeEquipe(equipe(v, passo.equipe)))} joga o dado</p></div>`;
      await mapa.rolar(passo.dado);
      await mapa.andar(passo);
      falaDoBicho(som, equipe(v, passo.equipe), true);
      mapa.vazio();
    } else if (v.fase === 'carta' && antes?.fase === 'vez') {
      main.innerHTML = '<div class="meio"><p>Que categoria será?</p></div>';
      await mapa.rolar(v.letra);
      caixaMapa.hidden = true;
    } else if (antes && antes.fase !== v.fase) {
      if (v.fase === 'acertou') { som.tocar('palmas'); falaDoBicho(som, equipe(v, v.resultado.equipe), true); }
      if (v.fase === 'errou') { som.tocar('sineta'); falaDoBicho(som, daVez(v), false); }
      if (v.fase === 'fim') { som.tocar('../../sons/fogos'); som.tocar('palmas', { espera: 0.4 }); }
    }
  }
  // Os campos ficam: refazer a tela inteira fecharia o teclado e apagaria o nome pela metade.
  function refazerCadastro(html) {
    if (main.antes === html) return;
    const nova = document.createElement('div'), foco = document.activeElement?.closest?.('form')?.dataset.equipe, rolagem = main.scrollTop;
    const escritos = Object.fromEntries([...main.querySelectorAll('form')].map((f) => [f.dataset.equipe, f.nome.value]));
    nova.innerHTML = html;
    const ids = (x) => [...x.querySelectorAll('.equipe')].map((s) => s.dataset.equipe).join();
    if (ids(nova) === ids(main)) {
      for (const s of nova.querySelectorAll('.equipe')) {
        const atual = main.querySelector(`.equipe[data-equipe="${s.dataset.equipe}"]`);
        atual.style.cssText = s.style.cssText;
        for (const p of ['.escolhe', 'h2', 'ul']) atual.querySelector(p).replaceWith(s.querySelector(p));
      }
      for (const p of ['.opcoes', 'footer']) main.querySelector(p).replaceWith(nova.querySelector(p));
    } else {
      main.replaceChildren(...nova.childNodes);
      for (const f of main.querySelectorAll('form')) { f.nome.value = escritos[f.dataset.equipe] ?? ''; if (f.dataset.equipe === foco) f.nome.focus(); }
    }
    main.scrollTop = rolagem;
  }
  function ligarTexto() {
    ligacao.textContent = caiu ? 'Sem conexão' : um || !e ? '' : e.conectados.tv ? 'TV ligada' : 'TV desligada';
    ligacao.classList.toggle('ruim', caiu || (!um && !e?.conectados.tv));
  }

  // ---- janelas
  function abrirJanela(titulo, html) {
    corpo.setAttribute('aria-label', titulo);
    corpo.innerHTML = `<header><h2>${titulo}</h2><button class="redondo" data-t="fechar" aria-label="Fechar">${ICONES.x}</button></header>${html}`;
    janela.hidden = false;
    corpo.scrollTop = 0;
  }
  const confirmar = (titulo, texto, botao, dados) => abrirJanela(titulo, `<p>${texto}</p><button class="botao" ${dados}>${botao}</button><button class="botao claro" data-t="fechar">Cancelar</button>`);
  function menu() {
    const jogando = e.fase !== 'cadastro';
    abrirJanela('Menu', `${um ? '' : `<p>Sala ${esc(e.codigo)}. Na TV, abra <b>${esc(conexao.endereco)}</b>. Se ela mostrar outro código, escolha Trocar de sala nela.</p>`}
      <button class="opcao" data-t="regras">Como jogar</button>${e.podeDesfazer ? '<button class="opcao" data-a="desfazer">Desfazer</button>' : ''}
      ${jogando ? '<button class="opcao" data-t="recomecar">Nova partida</button>' : `<button class="opcao" data-t="zerar">Zerar as palavras que já saíram${e.usadas ? ` (${e.usadas})` : ''}</button>`}
      <button class="opcao" data-t="trocarSala">Trocar de sala</button><button class="opcao" data-t="erro">Erro ou sugestão</button><button class="opcao" data-t="sair">Ver todos os jogos</button>`);
  }
  const JANELAS = {
    menu, trocarSala, sair,
    fechar: () => { janela.hidden = true; },
    regras: () => abrirJanela('Como jogar', comoJogar(um)),
    erro: () => { janela.hidden = true; abrirRecado('imagem-cardoso'); },
    recomecar: () => confirmar('Nova partida?', 'A partida de agora acaba. As equipes continuam montadas.', 'Nova partida', 'data-a="novoJogo"'),
    zerar: () => confirmar('Zerar as palavras?', 'Todas as palavras desta sala voltam a ser inéditas, também as que saíram há pouco.', 'Zerar', 'data-a="zerarVistas"'),
    pular: () => confirmar('Trocar a palavra?', 'Sai outra palavra da mesma categoria, e o tempo recomeça depois que você ler.', 'Trocar', 'data-a="pular"'),
    desistir: () => confirmar('Ninguém acertou?', 'A palavra aparece para todos, e a vez passa.', 'Encerrar a rodada', 'data-a="desistir"'),
    verCarta: () => confirmar('Ver a carta?', `Só para quem representa nesta rodada: ${esc(quem(e))}.`, 'Ver a carta', 'data-a="verCarta"'),
    assumir: () => confirmar('Continuar neste celular?', `A palavra vai aparecer aqui. Só ${esc(pessoa(e, e.reps[0]))} pode ver.`, 'Continuar aqui', 'data-a="assumir"'),
    corrigir: () => abrirJanela('Quem acertou?', `${e.reps.map((r) => { const q = equipe(e, r.equipe); return `<button class="opcao com-bicho" data-a="corrigir" data-equipe="${q.id}">${bicho(q.cor)}${esc(nomeEquipe(q))}</button>`; }).join('')}<button class="opcao" data-a="corrigir">Ninguém</button>`),
    bicho: (b) => abrirJanela('Escolha o bicho', `<div class="bichos">${Object.entries(PERSONAGENS).map(([cor, nome]) => `<button data-a="trocarBicho" data-equipe="${b.dataset.equipe}" data-cor="${cor}" aria-pressed="${equipe(e, Number(b.dataset.equipe)).cor === cor}">${bicho(cor)}<b>${nome}</b></button>`).join('')}</div>`),
  };
  tela.addEventListener('click', async (ev) => {
    som?.destravar();
    if (ev.target === janela) { janela.hidden = true; return; }
    const b = ev.target.closest('button');
    if (!b || !e) return;
    const { a, t, opcao, valor, equipe: q, id, letra: l, cor } = b.dataset;
    if (opcao) { conexao.agir('configurar', { [opcao]: JSON.parse(valor) }); return; }
    if (a) {
      janela.hidden = true;
      if (!ocupado) await conexao.agir(a, { ...(q && { equipe: Number(q) }), ...(id && { id: Number(id) }), ...(l && { letra: l }), ...(cor && { cor }) });
      return;
    }
    JANELAS[t]?.(b);
  });
  main.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const campo = ev.target.nome, nome = campo.value;
    if (!nome.trim()) return;
    if (await conexao.agir('adicionar', { equipe: Number(ev.target.dataset.equipe), nome }) && campo.value === nome) campo.value = '';
    campo.focus();
  });
  // Sem TV, a palavra só aparece enquanto o dedo segura o olho.
  const mostrarPalavra = (ev, sim) => { const b = ev.target.closest?.('.espiar') ?? (sim ? null : main.querySelector('.espiar')); if (b) { b.querySelector('b').hidden = !sim; b.querySelector('span').hidden = sim; } };
  main.addEventListener('pointerdown', (ev) => mostrarPalavra(ev, true));
  const esconder = (ev) => mostrarPalavra(ev, false);
  for (const tipo of ['pointerup', 'pointercancel']) addEventListener(tipo, esconder);
  tela.addEventListener('contextmenu', (ev) => { if (ev.target.closest('.espiar')) ev.preventDefault(); });
  tela.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') janela.hidden = true; });

  const conexao = ligar({
    aoMudar(novo) { e = novo; pintar(); ligarTexto(); },
    aoTraco(m) { if (m.t !== 'tudo') return; recebido = m; lapis?.receber(m); },
    aoAbrirTraco: () => lapis?.reenviar(),
    aoCair(v) { caiu = v; ligarTexto(); },
    aoAvisar: avisar,
  });
  manterAcesa();
  return () => {
    fechada = true;
    clearTimeout(sumir);
    for (const tipo of ['pointerup', 'pointercancel']) removeEventListener(tipo, esconder);
    relogio.parar();
    lapis?.fechar();
    espelho?.fechar();
    mapa?.fechar();
    som?.fechar();
    conexao.fechar();
  };
}
