// O controle: monta as equipes, mostra a carta a quem representa e marca quem acertou.
// um: não há TV. O tabuleiro aparece aqui, e a palavra fica escondida depois que o tempo começa.
import { abrirRecado } from '../js/recado.js';
import { criarSom } from '../traco-secreto/js/som.js';
import { bicho, carta, casas, CATEGORIAS, comoJogar, corDe, criarRelogio, daPessoa, daVez, elenco, equipe, esc, juntar, LETRAS, letra, logo, manterAcesa, medalhas, noFim, nomeEquipe, objeto, PERSONAGENS, quem, SELOS } from './comum.js';
import { criarEfeitos } from './efeitos.js';
import { criarFolha, criarLapis, ferramentas } from './lapis.js';
import { criarTabuleiro } from './tabuleiro.js';
import { falaDoBicho, SONS } from './tv.js';

const traco = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const ICONES = { voltar: traco('M15 5l-7 7 7 7'), menu: traco('M4 7h16M4 12h16M4 17h16'), x: traco('M6 6l12 12M18 6L6 18'), mais: traco('M12 5v14M5 12h14'), olho: traco('M2 12s4-6.500 10-6.500S22 12 22 12s-4 6.500-10 6.500S2 12 2 12ZM12 9.500a2.500 2.500 0 1 0 .01 0') };
const vibrar = (padrao) => { try { navigator.vibrate?.(padrao); } catch { /* sem vibração */ } };
const OPCOES = [
  ['forma', 'Como representar', [['mimica', 'Mímica'], ['desenho', 'Desenho'], ['sorteio', 'Os dois']]],
  ['tempo', 'Tempo', [[30, '30 s'], [60, '1 min'], [90, '1 min 30'], [120, '2 min']]],
  ['casas', 'Tabuleiro', [[30, 'Curto, 30 casas'], [50, 'Médio, 50 casas'], [80, 'Grande, 80 casas']]],
  ['continua', 'Quem acerta', [[true, 'Joga de novo'], [false, 'Passa a vez']]],
];

export function abrirCelular(raiz, ligar, { um = false, trocarSala, sair }) {
  raiz.innerHTML = `<div class="celular${um ? ' um' : ''}"><header class="barra"><button class="redondo" data-t="sair" aria-label="Ver todos os jogos">${ICONES.voltar}</button><strong>${logo}</strong><span class="ligacao"></span><button class="redondo" data-t="menu" aria-label="Menu">${ICONES.menu}</button></header>
    ${um ? '<div class="mapa" hidden></div>' : ''}<main></main><div class="janela" hidden><div class="corpo" role="dialog" aria-modal="true"></div></div><p class="aviso-baixo" role="status"></p></div>`;
  const tela = raiz.firstChild, $ = (s) => tela.querySelector(s), main = $('main'), janela = $('.janela'), corpo = $('.corpo'), ligacao = $('.ligacao'), aviso = $('.aviso-baixo'), caixaMapa = $('.mapa');
  const som = um ? criarSom(true, SONS) : null, mapa = um ? criarTabuleiro(caixaMapa, { som, um }) : null, efeitos = um ? criarEfeitos(tela) : null;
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
    efeitos?.suspense(s <= 10 && s > 0);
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
  const passe = (v) => `<p>Passe o celular para</p><div class="representa">${bicho(daPessoa(v).cor, 'feliz')}<h1>${esc(quem(v))}</h1></div>`;
  const trocarPessoa = (v) => (daPessoa(v).gente.length > 1 ? `<button class="discreto" data-a="trocarRep" data-equipe="${daPessoa(v).id}">Trocar ${esc(quem(v))}</button>` : '');
  function vez(v) {
    const nome = esc(quem(v)), andou = v.passo && equipe(v, v.passo.equipe);
    return `<div class="meio">${andou && !um ? `<p class="andou">Saiu ${v.passo.dado}: ${esc(nomeEquipe(andou))} andou ${casas(v.passo.para - v.passo.de)}</p>` : ''}${SELOS[v.tipo]}${passe(v)}${noFim(v)}</div>
      <footer>${v.tipo === 'escolha' ? `<p>${nome}, escolha a categoria:</p><div class="categorias">${LETRAS.map((l) => `<button data-a="abrir" data-letra="${l}">${letra(l)}${CATEGORIAS[l].nome}</button>`).join('')}</div>` : `<button class="botao" data-a="abrir">Sou ${nome}: jogar o dado</button>`}
      <div class="trocas">${trocarPessoa(v)}${desfazer(v)}</div></footer>`;
  }
  // O tempo acabou sem acerto: a mesma palavra, com alguém da outra equipe.
  const repassa = (v) => `<div class="meio">${objeto('apito')}<p class="andou">O tempo acabou. Agora é a ${esc(nomeEquipe(daPessoa(v)))}, com a mesma palavra.</p>${SELOS[v.tipo]}${passe(v)}${noFim(v)}</div>
    <footer><button class="botao" data-a="ver">Sou ${esc(quem(v))}: ver a palavra</button><div class="trocas">${trocarPessoa(v)}<button class="discreto" data-t="corrigir">Alguém tinha acertado</button><button class="discreto" data-t="encerrar">Encerrar a rodada</button></div></footer>`;
  const desenha = (v) => v.forma === 'desenho';
  function lendo(v) {
    if (!v.segredo) return deFora(v);
    return `<div class="meio">${SELOS[v.tipo]}<p>Só você pode ver:</p>${carta(v, esc(v.segredo))}<p class="manda">Agora é <b>${desenha(v) ? 'desenho' : 'mímica'}</b>.${um ? ' Decore: a palavra some quando o tempo começar.' : ''}</p></div>
      <footer><button class="botao" data-a="valer">Começar o tempo</button>${v.restam ? `<button class="discreto" data-a="pular">Trocar a palavra (${v.restam === 1 ? 'última troca' : `${v.restam} trocas`})</button>` : '<p>Você já trocou 2 vezes. Agora é com esta palavra!</p>'}</footer>`;
  }
  const marcar = (v) => `<div class="marcar n${v.podem.length}">${v.podem.map((id) => { const q = equipe(v, id); return `<button data-a="acertar" data-equipe="${q.id}">${bicho(q.cor)}<span>${v.podem.length > 1 ? `${PERSONAGENS[q.cor]} acertou` : 'Acertou!'}</span></button>`; }).join('')}</div>`;
  const espiar = (v) => `<button class="espiar" data-t="espiar">${ICONES.olho}<span>Segure para ver a palavra</span><b hidden>${esc(v.segredo)}</b></button>`;
  function valendo(v) {
    if (!v.segredo) return deFora(v);
    const acoes = `<div class="trocas"><button class="discreto" data-t="desistir">Ninguém acertou</button>${v.restam ? '<button class="discreto" data-t="pular">Trocar a palavra</button>' : ''}</div>`;
    if (desenha(v)) return `<div class="topo">${um ? espiar(v) : `<h1>${esc(v.segredo)}</h1>`}<b class="relogio"></b></div><div class="area"><canvas aria-label="Folha de desenho"></canvas></div>${ferramentas}<footer>${marcar(v)}${acoes}</footer>`;
    return `<div class="meio"><b class="relogio grande"></b>${um ? espiar(v) : `<h1 class="palavra">${esc(v.segredo)}</h1>`}<p>${um ? 'Deixe o celular à vista. Sem falar e sem fazer som!' : 'Solte o celular e represente. Sem falar e sem fazer som!'}</p></div><footer><p>Quando alguém acertar, toque aqui:</p>${marcar(v)}${acoes}</footer>`;
  }
  // Os outros celulares não recebem a palavra, mas podem marcar o acerto: quem faz mímica está com as mãos ocupadas.
  function deFora(v) {
    const nome = esc(quem(v)), valeu = v.fase === 'valendo';
    return `<div class="meio">${letra(v.letra, 'enorme')}<h1>${CATEGORIAS[v.letra].nome}</h1>${valeu ? '<b class="relogio grande"></b>' : ''}<p>${valeu ? `${nome} ${desenha(v) ? 'desenha' : 'faz a mímica'}. ${v.tipo === 'comum' ? `Só a ${esc(nomeEquipe(daPessoa(v)))} dá palpites.` : 'Diga o seu palpite em voz alta!'}` : `${nome} está lendo a carta em outro celular.`}</p></div>
      <footer>${valeu ? marcar(v) : ''}<div class="trocas"><button class="discreto" data-t="assumir">Continuar neste celular</button></div></footer>`;
  }
  const corrigir = '<button class="discreto" data-t="corrigir">Corrigir quem acertou</button>';
  function acertou(v) {
    const q = equipe(v, v.resultado.equipe);
    return `<div class="meio">${desenhoPronto(v)}<p>A palavra era</p><h1 class="palavra">${esc(v.palavra)}</h1><div class="representa">${bicho(q.cor, 'feliz')}</div><p><b>${esc(nomeEquipe(q))} acertou!</b></p></div><footer><button class="botao" data-a="andar">Jogar o dado e andar</button>${corrigir}${desfazer(v)}</footer>`;
  }
  const errou = (v) => `<div class="meio">${desenhoPronto(v)}<p>A palavra era</p><h1 class="palavra">${esc(v.palavra)}</h1><div class="representa">${v.podem.map((id) => bicho(equipe(v, id).cor, 'triste')).join('')}</div><p>Ninguém acertou, e a vez passa.</p></div><footer><button class="botao" data-a="seguir">Próxima equipe</button>${corrigir}${desfazer(v)}</footer>`;
  const desenhoPronto = (v) => (um && desenha(v) && ultimoDesenho?.f === v.folha ? '<canvas class="pronto" width="600" height="600" aria-label="O desenho"></canvas>' : '');
  function fim(v) {
    const q = equipe(v, v.resultado.equipe), n = v.vitorias[q.cor] ?? 0;
    return `<div class="meio"><div class="representa">${bicho(q.cor, 'feliz danca')}${objeto('medalha')}</div><h1>${esc(nomeEquipe(q))} ganhou!</h1><p>${esc(juntar(q.gente.map((g) => g.nome)))}</p><p>A última palavra foi <b>${esc(v.palavra)}</b>. ${n > 1 ? `São ${n} vitórias nesta sala.` : 'É a primeira vitória nesta sala.'}</p>${medalhas(v)}</div><footer><button class="botao" data-a="novoJogo">Jogar de novo</button>${corrigir}</footer>`;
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
    tela.style.setProperty('--equipe', v.fase === 'cadastro' ? '#1c1418' : corDe(v.resultado ? daVez(v) : daPessoa(v)));
    relogio.acertar(v);
    if (lapis && (!naFolha(v) || lapis.numero !== v.folha)) { ultimoDesenho = { f: lapis.numero, tracos: lapis.tracos }; lapis.fechar(); lapis = null; }
    if (v.fase !== 'valendo') { efeitos?.suspense(false); som?.parar('relogio'); som?.parar('grafite'); }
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
      const html = { cadastro, vez, repassa, carta: lendo, valendo, acertou, errou, fim }[v.fase](v);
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
    const mostra = ['vez', 'repassa', 'acertou', 'errou', 'fim'].includes(v.fase) || (v.fase === 'carta' && antes?.fase === 'vez');
    const passo = v.passo && antes?.fase === 'acertou' && v.passo.jogada === antes.jogada && v.fase === 'vez' ? v.passo : null;
    if ((antes?.fase === 'cadastro' && v.fase === 'vez') || (antes && antes.fase !== 'fim' && v.fase === 'fim')) await efeitos.cortina();
    if (fechada) return;
    if (antes && antes.fase !== v.fase) { efeitos.tirar(); efeitos.pararFogos(); }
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
      if (v.fase === 'acertou') { const q = equipe(v, v.resultado.equipe); som.tocar('palmas'); falaDoBicho(som, q, true); efeitos.acerto(q.cor, 'Acertou!', nomeEquipe(q)); mapa.humor(q.id, 'danca', 3600); }
      if (v.fase === 'repassa') { som.tocar('sineta'); falaDoBicho(som, equipe(v, v.ordem[v.tentativa - 1]), false); efeitos.claquete(`Tomada ${v.tentativa + 1}`, nomeEquipe(daPessoa(v))); mapa.humor(v.ordem[v.tentativa - 1], 'chora', 3000); }
      if (v.fase === 'valendo') { som.tocar('carimbo'); som.tocar('sineta', { volume: 0.5, espera: 0.25 }); efeitos.claquete('Ação!', quem(v)); }
      if (v.fase === 'errou') { som.tocar('sineta'); som.tocar('../../sons/mergulho', { volume: 0.5, espera: 0.7 }); falaDoBicho(som, daPessoa(v), false); efeitos.erro(daPessoa(v).cor, 'Ninguém acertou!', 'A vez passa'); for (const id of v.podem) mapa.humor(id, 'chora', 3600); }
      if (v.fase === 'fim') { efeitos.fogos(null, 620, 540, (n) => { if (n % 3 === 0) som.tocar('../../sons/fogos', { volume: 0.6 }); }); som.tocar('palmas', { espera: 0.4 }); mapa.humor(v.resultado.equipe, 'danca', 9000); }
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
    pular: () => confirmar('Trocar a palavra?', 'Sai outra palavra da mesma categoria, e o tempo recomeça depois que você ler. Cada pessoa pode trocar no máximo 2 vezes.', 'Trocar', 'data-a="pular"'),
    desistir: () => confirmar('Ninguém acertou?', 'A mesma palavra vai para a próxima equipe. Se todas já tentaram, a rodada acaba.', 'Ninguém acertou', 'data-a="desistir"'),
    encerrar: () => confirmar('Encerrar a rodada?', 'A palavra aparece para todos, ninguém anda, e a vez passa.', 'Encerrar a rodada', 'data-a="encerrar"'),
    assumir: () => confirmar('Continuar neste celular?', `A palavra vai aparecer aqui. Só ${esc(quem(e))} pode ver.`, 'Continuar aqui', 'data-a="assumir"'),
    corrigir: () => abrirJanela('Quem acertou?', `${e.podem.map((id) => { const q = equipe(e, id); return `<button class="opcao com-bicho" data-a="corrigir" data-equipe="${q.id}">${bicho(q.cor)}${esc(nomeEquipe(q))}</button>`; }).join('')}${e.fase === 'repassa' ? '' : '<button class="opcao" data-a="corrigir">Ninguém</button>'}`),
    bicho: (b) => abrirJanela('Escolha o bicho', `<div class="bichos">${elenco().map(([cor, nome]) => `<button data-a="trocarBicho" data-equipe="${b.dataset.equipe}" data-cor="${cor}" aria-pressed="${equipe(e, Number(b.dataset.equipe)).cor === cor}">${bicho(cor)}<b>${nome}</b></button>`).join('')}</div>`),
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
    efeitos?.fechar();
    som?.fechar();
    conexao.fechar();
  };
}
