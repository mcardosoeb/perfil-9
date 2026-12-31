// Tela do celular: comanda o jogo todo. Só o celular do desenhista recebe a palavra.
// um: não há TV. Este celular é também a folha que todos olham, então a palavra fica escondida enquanto se desenha.
import { abrirRecado } from '../../js/recado.js';
import { artistas, criarRelogio, DESAFIOS, esc, juntar, manterAcesa, nomesDe, pontos, TIMES, TINTAS } from './comum.js';
import { CORES, criarFolha, pintar } from './folha.js';
import { personagem } from './personagens.js';
import { criarSom } from './som.js';

const LOTE = 30; // ms entre envios do traço
const PASSO = 4; // distância mínima entre pontos, em 1000
const traco = (d) => `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const ICONES = {
  voltar: traco('M14 6l-6 6 6 6'), menu: traco('M4 7h16M4 12h16M4 17h16'), fechar: traco('M6 6l12 12M18 6L6 18'),
  mais: traco('M12 5v14M5 12h14'), desfazer: traco('M9 6L4 11l5 5M4 11h10a5.5 5.5 0 0 1 0 8h-3'), trocar: traco('M4 9h15l-4-4M20 15H5l4 4'),
};
const vibrar = (padrao = 25) => { try { navigator.vibrate?.(padrao); } catch { /* sem vibração */ } };

export const REGRAS = `<ol class="regras"><li>O desenhista escolhe uma palavra no celular: fácil vale 1, média vale 2 e difícil vale 3.</li>
  <li>Ele desenha por 60 segundos, sem falar, sem letras e sem números. Todos adivinham em voz alta.</li>
  <li>Alguém acertou? O desenhista toca no time que acertou, e os pontos vão para ele. Se o tempo acabar, o outro time tem um palpite para roubar os pontos.</li>
  <li>Quatro mãos: com 2 celulares e 3 pessoas no time, dois desenham juntos e cada um recebe metade da ideia. Só vale o ponto quando um time acerta as duas metades.</li>
  <li>Desafios saem de surpresa, a partir da terceira rodada.</li>
  <li>Quem fizer 15 pontos vence. No fim, todos votam no desenho mais engraçado.</li></ol>`;

const REGRAS_UM = `<ol class="regras"><li>Passe o celular ao desenhista. Só ele vê as palavras e escolhe uma: fácil vale 1, média vale 2 e difícil vale 3.</li>
  <li>Decorou? Ele põe o celular na mesa, à vista de todos, e desenha por 60 segundos, sem falar, sem letras e sem números.</li>
  <li>Esqueceu a palavra? Cubra a tela com a mão e segure o olho.</li>
  <li>Alguém acertou? Toque no time que acertou. Se o tempo acabar, o outro time tem um palpite para roubar os pontos.</li>
  <li>Desafios saem de surpresa, a partir da terceira rodada.</li>
  <li>Quem fizer 15 pontos vence. No fim, todos votam no desenho mais engraçado.</li></ol>`;
const VIRADA_UM = 'A tinta sai do lado contrário do dedo.';
const OLHO = traco('M2 12s4-6.500 10-6.500S22 12 22 12s-4 6.500-10 6.500S2 12 2 12ZM12 9.500a2.500 2.500 0 1 0 .01 0');

export function abrirCelular(raiz, ligar, { sair, trocarSala, um = false }) {
  raiz.innerHTML = `<div class="celular"><header class="barra"><button class="redondo" data-t="sair" aria-label="Voltar">${ICONES.voltar}</button>
    <strong class="sala"></strong>${um ? '' : '<span class="ligacao"></span>'}<button class="redondo" data-t="menu" aria-label="Menu">${ICONES.menu}</button></header>
    <main></main><div class="janela" hidden></div><div class="aviso" role="status" aria-live="polite"></div></div>`;
  const tela = raiz.firstChild, main = tela.querySelector('main'), janela = tela.querySelector('.janela'), aviso = tela.querySelector('.aviso');
  let e = null, caiu = false, folha = null, guardado = null, quadros = null, html = '', votante = null, sumir, confirma;
  let decorada = null, ultimo = null; // um: a palavra escolhida, antes de o tempo correr; e o desenho que acabou
  const som = um ? criarSom() : null;
  if (um) tela.addEventListener('pointerdown', () => som.destravar());

  function avisar(texto) {
    aviso.textContent = texto;
    aviso.classList.add('visivel');
    clearTimeout(sumir);
    sumir = setTimeout(() => aviso.classList.remove('visivel'), 3500);
  }
  function abrirJanela(titulo, corpo, aoTocar) {
    janela.innerHTML = `<div class="corpo" role="dialog" aria-modal="true" aria-label="${titulo}"><header><h2>${titulo}</h2><button class="redondo" data-fechar aria-label="Fechar">${ICONES.fechar}</button></header>${corpo}</div>`;
    janela.hidden = false;
    janela.onclick = (ev) => {
      const b = ev.target.closest('[data-j]');
      if (b || ev.target === janela || ev.target.closest('[data-fechar]')) janela.hidden = true;
      if (b) aoTocar?.(b.dataset.j);
    };
  }
  const confirmar = (titulo, texto, botao, fazer) => abrirJanela(titulo, `<p>${texto}</p><button class="botao" data-j="sim">${botao}</button><button class="botao claro" data-fechar>Cancelar</button>`, fazer);

  const relogio = criarRelogio((s) => {
    const n = main.querySelector('.relogio');
    if (!n) return;
    n.textContent = s;
    n.classList.toggle('pouco', s <= 10);
    if (s <= 5 && s > 0) vibrar(20);
    if (s <= 10 && s > 0) som?.manter('relogio', 1300, 0.9);
  });

  // ---- pedaços de tela
  const desfazer = () => (e.podeDesfazer ? `<button class="discreto" data-a="desfazer">${ICONES.desfazer}Desfazer</button>` : '');
  const placar = () => `<p class="placar"><b class="t0">${e.pontos[0]}</b><b class="t1">${e.pontos[1]}</b></p>`;
  const desafio = () => (e.desafio ? `<p class="regra"><b>${DESAFIOS[e.desafio].nome}.</b> ${um && e.desafio === 'cabeca-baixo' ? VIRADA_UM : DESAFIOS[e.desafio].regra}</p>` : '');
  const grupo = (lista, humor) => `<div class="turma">${lista.map((j) => personagem(j, humor)).join('')}</div>`;

  function cadastro() {
    const falta = [0, 1].some((t) => e.jogadores.filter((j) => j.time === t).length < 2);
    return `<h1>Quem vai jogar?</h1><p>Digite o nome de cada um no seu time. São de 2 a 5 pessoas por time. Para corrigir, toque no nome.</p>
      <div class="times">${[0, 1].map((t) => `<section class="t${t}"><h2>${TIMES[t]}</h2>
        <form class="novo" data-time="${t}"><input name="nome" maxlength="16" autocomplete="off" autocapitalize="words" enterkeyhint="done" placeholder="Nome" aria-label="Nome de quem joga no time ${TIMES[t]}"><button aria-label="Adicionar ao time ${TIMES[t]}">${ICONES.mais}</button></form>
        <ul>${e.jogadores.filter((j) => j.time === t).map((j) => `<li><button data-t="pessoa" data-id="${j.id}">${personagem(j, 'feliz')}<b>${esc(j.nome)}</b></button></li>`).join('')}</ul></section>`).join('')}</div>
      <label class="chave"><input type="checkbox" data-c="desafios" ${e.config.desafios ? 'checked' : ''}><span><b>Desafios</b>Um traço só, folha virada e desenho que some</span></label>
      ${um ? '' : `<label class="chave"><input type="checkbox" data-c="duplas" ${e.config.duplas ? 'checked' : ''}><span><b>Quatro mãos</b>Com 2 celulares e 3 pessoas no time</span></label>`}
      <div class="fundo"><button class="botao" data-a="iniciar" ${falta ? 'disabled' : ''}>Começar</button>${falta ? '<p>Faltam pessoas: cada time precisa de 2.</p>' : ''}${desfazer()}</div>`;
  }

  function passar() {
    const quem = artistas(e), dupla = quem.length > 1;
    if (dupla && e.eu !== undefined) {
      const falta = quem.find((_, i) => !e.abertos[i]);
      return `<div class="meio">${grupo([quem[e.eu]], 'feliz')}<h1>Este é o celular de ${esc(quem[e.eu].nome)}</h1><p>No outro celular, ${esc(falta.nome)} toca no próprio nome.</p></div>
        <div class="fundo"><button class="botao claro" data-a="sozinho">Só temos um celular agora</button></div>`;
    }
    return `<div class="meio">${um && e.rodada > 1 ? placar() : ''}${grupo(quem, 'feliz')}<p>${dupla ? 'Quatro mãos! Um celular para cada um:' : 'Passe o celular para'}</p><h1>${esc(juntar(quem.map((j) => j.nome)))}</h1>${desafio()}</div>
      <div class="fundo">${quem.map((j, i) => (e.abertos[i] ? '' : `<button class="botao" data-a="abrir" data-artista="${i}">Sou ${esc(j.nome)}</button>`)).join('')}
      ${dupla ? '<button class="discreto" data-a="sozinho">Só temos um celular agora</button>' : ''}${desfazer()}</div>`;
  }

  const NIVEIS = ['', 'Fácil', 'Média', 'Difícil'];
  function escolher() {
    const dupla = e.artistas.length > 1, certa = um && !dupla && e.segredo.opcoes.find((o) => o.valor === decorada);
    if (certa) {
      return `<div class="meio"><p>Decore, sem dizer em voz alta:</p><h1>${esc(certa.texto)}</h1>${desafio()}<p>Ao tocar no botão a palavra some, e os 60 segundos começam. Deixe o celular à vista de todos.</p></div>
        <div class="fundo"><button class="botao" data-a="escolher" data-valor="${certa.valor}">Esconder e desenhar</button><button class="discreto" data-t="outra">Escolher outra</button></div>`;
    }
    return `<div class="meio"><h1>${dupla ? 'Escolham o nível' : 'Escolha a palavra'}</h1>${dupla ? '<p>Depois da escolha, cada celular mostra só a sua metade.</p>' : ''}${desafio()}
      <div class="opcoes">${e.segredo.opcoes.map((o) => `<button ${um && !dupla ? 'data-t="decorar"' : 'data-a="escolher"'} data-valor="${o.valor}"><i>${o.valor}</i><span>${NIVEIS[o.valor]}</span>${o.texto ? `<b>${esc(o.texto)}</b>` : ''}</button>`).join('')}</div></div>
      <div class="fundo">${dupla ? '' : '<button class="discreto" data-a="pular">Trocar as três palavras</button>'}${desfazer()}</div>`;
  }

  function desenhar() {
    const dupla = e.artistas.length > 1, unico = e.desafio === 'um-traco';
    const acertou = [0, 1].map((t) => {
      const outro = t !== e.vez, dito = dupla && e.metades[outro ? 1 : 0][e.eu];
      return `<button class="botao t${t}" data-t="acertaram" data-faz="${dupla ? 'metade' : 'julgar'}" data-quem="${outro ? 'outro' : 'vez'}" ${dito ? 'disabled' : ''}>${TIMES[t]} ${dito ? 'já tem' : 'acertou'}</button>`;
    }).join('');
    const palavra = um ? `<button class="espiar" data-t="espiar">${OLHO}<span>Segure para ver a palavra</span><h1 hidden>${esc(e.segredo.texto)}</h1></button><b class="relogio">${e.tempo}</b>` : null;
    return `<div class="segredo ${um ? 'na-mesa' : ''}">${palavra ?? `<span>${dupla ? 'Sua metade' : 'Desenhe'}</span><h1>${esc(e.segredo.texto)}</h1><b class="relogio">${e.tempo}</b>`}</div>
      ${desafio()}<div class="area"><canvas width="900" height="900" aria-label="Folha de desenho"></canvas></div>
      <div class="ferramentas"><div class="cores">${Object.entries(CORES).map(([n, [nome, cor]]) => `<button data-c="${n}" aria-label="${nome}"><i class="cor" style="background:${cor}"></i></button>`).join('')}</div>
        <div class="pontas"><button data-g="0" aria-label="Traço fino"><i class="fino"></i></button><button data-g="1" aria-label="Traço grosso"><i class="grosso"></i></button>
        ${unico ? '' : `<button data-t="apagar" aria-label="Desfazer o último traço">${ICONES.desfazer}</button>`}</div></div>
      <div class="fundo"><div class="acertou">${acertou}</div>
        <div class="fila"><button class="discreto" data-t="desistir">Encerrar</button><button class="discreto" data-t="pular">Pular palavra</button></div></div>`;
  }

  const quadroFinal = () => '<div class="quadro-final"><canvas width="600" height="600" aria-label="O desenho"></canvas></div>';
  // Sem TV, o desenho continua à vista no palpite e no resultado.
  async function pintarFinal() {
    const { folha: f, vez } = e;
    let tracos = ultimo?.f === f ? ultimo.tracos : guardado?.f === f ? guardado.tracos : null;
    if (!tracos) try { tracos = (await conexao.galeria())?.[f]; } catch { /* fica sem o desenho */ }
    const c = main.querySelector('.quadro-final canvas');
    if (c && e.folha === f) pintar(c, tracos ?? [], TINTAS[vez]);
  }

  function roubo() {
    const outro = 1 - e.vez;
    if (um) {
      return `${quadroFinal()}<div class="meio"><h1>${TIMES[outro]}, um palpite!</h1><p>Quem desenhou diz se está certo.</p></div>
        <div class="fundo"><div class="acertou"><button class="botao t${outro}" data-a="julgar" data-quem="outro">Acertou, rouba ${e.valor}</button><button class="botao claro" data-a="julgar" data-quem="ninguem">Errou</button></div><button class="discreto" data-a="julgar" data-quem="vez">${TIMES[e.vez]} acertou antes do fim</button>${desfazer()}</div>`;
    }
    return `<div class="meio"><p>A palavra é</p><h1>${esc(e.segredo.texto)}</h1><p>O time ${TIMES[outro]} tem um palpite. Não conte a resposta.</p></div>
      <div class="fundo"><button class="botao t${outro}" data-a="julgar" data-quem="outro">${TIMES[outro]} acertou, rouba ${e.valor}</button>
      <button class="botao claro" data-a="julgar" data-quem="ninguem">Errou</button><button class="discreto" data-a="julgar" data-quem="vez">${TIMES[e.vez]} acertou antes do fim</button>${desfazer()}</div>`;
  }

  function resultado() {
    const { quem, time, pontos: n } = e.resultado, acabou = Math.max(...e.pontos) >= e.meta;
    return `${um ? quadroFinal() : ''}<div class="meio">${placar()}<h1>${esc(e.palavra)}</h1><p>${quem === 'ninguem' ? 'Ninguém acertou.' : `${pontos(n)} para o time ${TIMES[time]}.`}</p></div>
      <div class="fundo"><button class="botao" data-a="proxima">${acabou ? 'Ir para a galeria' : 'Próxima rodada'}</button><button class="discreto" data-t="corrigir">Corrigir quem acertou</button></div>`;
  }

  function galeria() {
    const falta = e.jogadores.filter((j) => !e.votos[j.id] && e.galeria.some((g) => !g.artistas.includes(j.id)));
    const j = falta.find((x) => x.id === votante) ?? falta[0];
    votante = j?.id ?? null;
    return `<h1>O mais engraçado</h1>${e.semPalavras ? '<p>As palavras desta sala acabaram por esta semana. A partida termina aqui.</p>' : ''}
      ${j ? `<p>Voto de</p><div class="eleitor">${falta.map((x) => `<button data-t="votante" data-id="${x.id}" aria-pressed="${x === j}">${personagem(x, 'feliz')}<b>${esc(x.nome)}</b></button>`).join('')}</div>` : ''}
      <ol class="quadros">${e.galeria.map((g, i) => `<li><button data-t="voto" data-folha="${g.folha}" ${!j || g.artistas.includes(j.id) ? 'disabled' : ''}><canvas width="300" height="300" data-folha="${g.folha}" data-time="${g.time}"></canvas><i>${i + 1}</i><b>${esc(g.palavra)}</b></button></li>`).join('')}</ol>
      <div class="fundo"><button class="botao claro" data-t="encerrar">Encerrar a votação</button>${desfazer()}</div>`;
  }

  function fim() {
    const [a, b] = e.pontos;
    return `<div class="meio">${placar()}<h1>${a === b ? 'Empate!' : `${TIMES[a > b ? 0 : 1]} venceu!`}</h1>${grupo(e.jogadores.filter((j) => a === b || j.time === (a > b ? 0 : 1)), 'feliz')}
      <p>Vitórias nesta sala: Vermelho ${e.vitorias[0]}, Azul ${e.vitorias[1]}.</p></div><div class="fundo"><button class="botao" data-a="novoJogo">Jogar de novo</button>${desfazer()}</div>`;
  }

  function assistir() {
    const quem = artistas(e);
    return `<div class="meio">${grupo(quem, 'normal')}<p>O desenho está em outro celular, com</p><h1>${esc(nomesDe(e, e.artistas))}</h1><p>Largue este e olhe para a TV.</p></div>
      <div class="fundo">${quem.map((j, i) => `<button class="discreto" data-t="assumir" data-artista="${i}">Continuar neste celular como ${esc(j.nome)}</button>`).join('')}</div>`;
  }

  // ---- o dedo na folha
  function abrirFolha() {
    const canvas = main.querySelector('canvas'), cor = TINTAS[e.vez], unico = e.desafio === 'um-traco', dupla = e.artistas.length > 1;
    // A folha é o maior quadrado que cabe na área, e acompanha o aparelho quando ele gira.
    const area = canvas.parentNode;
    const medirFolha = () => {
      const lado = Math.floor(Math.min(area.clientWidth, area.clientHeight));
      canvas.style.width = canvas.style.height = `${lado}px`;
      return lado;
    };
    canvas.width = canvas.height = Math.min(1600, Math.max(900, Math.round(medirFolha() * (window.devicePixelRatio || 1))));
    const olho = new ResizeObserver(medirFolha);
    olho.observe(area);
    const f = criarFolha(canvas, { cor, some: e.desafio === 'some' });
    const numero = e.folha, eu = e.eu, fila = [];
    let proximo = 1, atual = null, ritmo = null, dedo = null, c = dupla && eu === 1 ? 1 : 2 + e.vez, g = 0; // começa na cor do time
    const marcar = () => { for (const b of main.querySelectorAll('.ferramentas [data-g], .ferramentas [data-c]')) b.setAttribute('aria-pressed', b.dataset.g ? Number(b.dataset.g) === g : Number(b.dataset.c) === c); };
    marcar();
    // Sem TV, virar a folha embaixo do dedo faz o papel de ver o desenho de cabeça para baixo.
    const virada = um && e.desafio === 'cabeca-baixo'; // o ponto já é guardado virado: o resultado fica como todos viram
    const meus = () => f.tracos.filter((t) => t.a === eu);
    // Envia do ponto `o` em diante, em pedaços que cabem no limite do servidor.
    function mandar(t, o) {
      for (let k = o; k < t.p.length; k += 1000) if (!conexao.traco({ t: 'traco', f: numero, i: t.i, c: t.c, g: t.g, o: k, p: t.p.slice(k, k + 1000) })) return false;
      return true;
    }
    function soltar() {
      if (atual && atual.ido < atual.t.p.length && mandar(atual.t, atual.ido)) atual.ido = atual.t.p.length;
    }
    function apagar(t) {
      f.receber({ t: 'desfazer', a: eu, i: t.i });
      const m = { t: 'desfazer', f: numero, i: t.i };
      if (!conexao.traco(m)) fila.push(m);
    }
    const ponto = (ev) => {
      const r = canvas.getBoundingClientRect(), lim = (n) => Math.min(1000, Math.max(0, Math.round(n * 1000)));
      const p = [lim((ev.clientX - r.left) / r.width), lim((ev.clientY - r.top) / r.height)];
      return virada ? p.map((n) => 1000 - n) : p;
    };
    function parar() {
      if (!atual) return;
      soltar();
      clearInterval(ritmo);
      const { t } = atual;
      let tamanho = 0;
      for (let k = 2; k < t.p.length; k += 2) tamanho += Math.hypot(t.p[k] - t.p[k - 2], t.p[k + 1] - t.p[k - 1]);
      atual = dedo = null;
      if (unico && tamanho < 40) apagar(t); // esbarrão não gasta o traço
    }
    canvas.addEventListener('pointerdown', (ev) => {
      if (dedo !== null || e.fase !== 'desenhar') return;
      ev.preventDefault();
      if (unico && meus().length) return avisar('Era um traço só. Agora é torcer!');
      dedo = ev.pointerId;
      try { canvas.setPointerCapture(dedo); } catch { /* toque que já acabou */ }
      const i = Math.max(proximo, ...meus().map((t) => t.i + 1));
      proximo = i + 1;
      f.receber({ t: 'traco', a: eu, i, c, g, o: 0, p: ponto(ev) });
      atual = { t: f.tracos[f.tracos.length - 1], ido: 0 };
      soltar();
      ritmo = setInterval(soltar, LOTE);
    });
    canvas.addEventListener('pointermove', (ev) => {
      if (ev.pointerId !== dedo) return;
      const passos = ev.getCoalescedEvents?.() ?? [];
      for (const x of passos.length ? passos : [ev]) {
        const { p } = atual.t, [px, py] = ponto(x);
        if (Math.hypot(px - p[p.length - 2], py - p[p.length - 1]) >= PASSO) f.receber({ t: 'traco', a: eu, i: atual.t.i, o: p.length, p: [px, py] });
      }
    });
    for (const fimDoToque of ['pointerup', 'pointercancel']) canvas.addEventListener(fimDoToque, (ev) => { if (ev.pointerId === dedo) parar(); });
    return {
      numero, eu,
      receber(m) {
        if (m.t !== 'tudo') return f.receber(m);
        // Depois de uma queda, os traços daqui valem: o servidor recebe o que faltou.
        const daqui = meus(), dela = m.tracos.filter((t) => t.a !== eu);
        const apagados = new Set(fila.map((x) => x.i));
        const novos = m.tracos.filter((t) => t.a === eu && !apagados.has(t.i) && !daqui.some((d) => d.i === t.i));
        f.receber({ t: 'tudo', tracos: [...dela, ...novos, ...daqui] });
        if (atual) atual.t = f.tracos.find((t) => t.a === eu && t.i === atual.t.i);
      },
      reenviar() {
        while (fila.length && conexao.traco(fila[0])) fila.shift();
        for (const t of meus()) if (mandar(t, 0) && atual?.t === t) atual.ido = t.p.length;
      },
      apagar() { parar(); const ultimo = meus().pop(); if (ultimo) apagar(ultimo); },
      escolher(b) { if (b.dataset.g) g = Number(b.dataset.g); else c = Number(b.dataset.c); marcar(); },
      fechar() { olho.disconnect(); parar(); ultimo = { f: numero, tracos: f.tracos }; f.fechar(); },
    };
  }

  async function pegarQuadros() {
    const pedido = e.galeria.map((g) => g.folha).join();
    if (quadros?.pedido !== pedido) {
      try { quadros = { pedido, folhas: await conexao.galeria() ?? {} }; } catch { return; }
    }
    for (const c of main.querySelectorAll('canvas[data-folha]')) pintar(c, quadros.folhas[c.dataset.folha] ?? [], TINTAS[c.dataset.time]);
  }

  // ---- monta a tela
  function pintarTela(antes) {
    const { fase } = e;
    if (fase !== 'escolher' || antes?.rodada !== e.rodada || antes.oferta !== oferta(e)) decorada = null;
    e.oferta = oferta(e);
    tela.querySelector('.sala').textContent = e.nome;
    pintarLigacao();
    const semDono = ['escolher', 'desenhar', 'roubo'].includes(fase) && !e.segredo;
    const time = fase === 'cadastro' || fase === 'galeria' ? 'neutro' : fase === 'fim' ? `t${e.pontos[0] >= e.pontos[1] ? 0 : 1}` : `t${fase === 'resultado' && e.resultado.time !== null ? e.resultado.time : e.vez}`;
    tela.className = `celular f-${semDono ? 'assistir' : fase} ${time}`;
    const novo = semDono ? assistir() : { cadastro, passar, escolher, desenhar, roubo, resultado, galeria, fim }[fase]();
    const naFolha = fase === 'desenhar' && !semDono, mesma = folha && naFolha && folha.numero === e.folha && folha.eu === e.eu;
    if (folha && !mesma) { folha.fechar(); folha = null; }
    if (mesma) {
      // Com a folha aberta, só os botões mudam: refazer a tela apagaria o traço em andamento.
      const novoFundo = document.createElement('div');
      novoFundo.innerHTML = novo;
      main.querySelector('.fundo').replaceWith(novoFundo.querySelector('.fundo'));
    } else if (fase === 'cadastro' && antes?.fase === fase) {
      // Os campos ficam: refazer a tela fecharia o teclado e apagaria o nome pela metade.
      const nova = document.createElement('div');
      nova.innerHTML = novo;
      for (const s of ['.t0 ul', '.t1 ul', '.fundo']) main.querySelector(s).replaceWith(nova.querySelector(s));
      for (const c of main.querySelectorAll('[data-c]')) c.checked = e.config[c.dataset.c];
    } else if (novo !== html || antes?.fase !== fase || naFolha) {
      const rolagem = antes?.fase === fase ? main.scrollTop : 0;
      main.innerHTML = novo;
      main.scrollTop = rolagem;
      if (naFolha) {
        folha = abrirFolha();
        if (guardado?.f === e.folha) folha.receber(guardado);
      }
      if (fase === 'galeria') pegarQuadros();
      if (um && !semDono && ['roubo', 'resultado'].includes(fase)) pintarFinal();
    }
    html = novo;
    if (um && antes && antes.fase !== fase) sonorizar(antes.fase, fase);
    if (antes && antes.fase !== fase) { janela.hidden = true; if (e.segredo) vibrar([30, 60, 30]); }
    relogio.acertar(e);
    if (naFolha && !mesma) relogio.repetir();
  }

  const oferta = (x) => x.segredo?.opcoes?.map((o) => o.texto).join() ?? '';
  function sonorizar(de, para) {
    if (de === 'desenhar') { som.parar('relogio'); if (para === 'roubo') som.tocar('sineta'); }
    if (para === 'resultado') som.tocar(e.resultado.quem === 'ninguem' ? 'amassa' : 'spray');
    if (para === 'desenhar') som.tocar('pincel');
    if (para === 'fim') som.tocar('palmas');
  }

  function pintarLigacao() {
    if (um) { if (caiu) avisar('Sem internet. Tentando de novo.'); return; }
    const el = tela.querySelector('.ligacao'), tv = e?.conectados.tv ?? 0;
    el.className = `ligacao ${caiu ? 'ruim' : tv ? 'boa' : ''}`;
    el.textContent = caiu ? 'Sem internet' : tv ? 'TV ligada' : 'Sem TV';
  }

  const conexao = ligar({
    aoMudar(novo) { const antes = e; e = novo; pintarTela(antes); },
    aoTraco(m) {
      if (m.t === 'tudo') guardado = m;
      if (folha && m.f === folha.numero) folha.receber(m);
    },
    aoAbrirTraco() { folha?.reenviar(); },
    aoCair(v) { caiu = v; pintarLigacao(); },
    aoAvisar: avisar,
  });

  function pessoa(id) {
    const j = e.jogadores.find((x) => x.id === id);
    abrirJanela(esc(j.nome), `<form><label>Nome<input name="nome" maxlength="16" autocomplete="off" enterkeyhint="done" value="${esc(j.nome)}"></label><button class="botao">Guardar nome</button></form>
      <button class="botao claro" data-j="trocarTime">Passar para o ${TIMES[1 - j.time]}</button><button class="botao claro" data-j="remover">Tirar do jogo</button>`, (tipo) => conexao.agir(tipo, { id }));
    const form = janela.querySelector('form');
    form.onsubmit = (ev) => { ev.preventDefault(); janela.hidden = true; conexao.agir('renomear', { id, nome: form.nome.value }); };
    form.nome.onfocus = () => form.nome.select();
  }

  function menu() {
    abrirJanela('Menu', `<button class="botao claro" data-j="regras">Como jogar</button><button class="botao claro" data-j="salas">Salas guardadas</button><button class="botao claro" data-j="recado">Erro ou sugestão</button>
      ${e.fase === 'cadastro' ? '' : '<button class="botao claro" data-j="novo">Novo jogo</button>'}`, (j) => ({
      regras: () => abrirJanela('Como jogar', um ? REGRAS_UM : REGRAS), salas: trocarSala, recado: () => abrirRecado('traco-secreto'),
      novo: () => confirmar('Novo jogo?', 'A partida atual acaba aqui. As pessoas continuam nos times.', 'Novo jogo', () => conexao.agir('novoJogo')),
    })[j]());
  }

  // Um esbarrão enquanto desenha não pode encerrar a rodada: o botão pede um segundo toque.
  function doisToques(b, fazer) {
    if (confirma === b) { confirma = null; return fazer(); }
    const antes = b.textContent;
    confirma = b;
    b.textContent = 'Toque de novo';
    b.classList.add('confirma');
    setTimeout(() => { if (confirma === b) confirma = null; b.textContent = antes; b.classList.remove('confirma'); }, 2500);
  }

  tela.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || janela.contains(b)) return;
    const { t, a, id, g, c, time, artista, valor, quem } = b.dataset;
    if (t === 'sair') return sair();
    if (!e) return;
    if (a) return conexao.agir(a, { ...(id && { id: Number(id) }), ...(time && { time: Number(time) }), ...(artista && { artista: Number(artista) }), ...(valor && { valor: Number(valor) }), ...(quem && { quem }) });
    if (g || c) return folha?.escolher(b);
    ({
      menu,
      pessoa: () => pessoa(Number(id)),
      apagar: () => folha?.apagar(),
      acertaram: () => doisToques(b, () => conexao.agir(b.dataset.faz, { quem })),
      desistir: () => confirmar('Encerrar o desenho?', `O time ${TIMES[1 - e.vez]} vai ter um palpite.`, 'Encerrar', () => conexao.agir('acabou')),
      pular: () => confirmar('Pular esta palavra?', 'A folha é trocada e saem outras palavras. Ninguém perde pontos.', 'Pular palavra', () => conexao.agir('pular')),
      assumir: () => confirmar('Mostrar a palavra aqui?', `Só confirme se este celular está com ${esc(artistas(e)[Number(artista)].nome)}.`, 'Mostrar', () => conexao.agir('assumir', { artista: Number(artista) })),
      corrigir: () => abrirJanela('Quem acertou?', `${[['vez', `Time ${TIMES[e.vez]}`], ['outro', `Time ${TIMES[1 - e.vez]}`], ['ninguem', 'Ninguém']].filter(([q]) => q !== e.resultado.quem).map(([q, n]) => `<button class="botao claro" data-j="${q}">${n}</button>`).join('')}`, (q) => conexao.agir('corrigir', { quem: q })),
      decorar: () => { decorada = Number(valor); pintarTela(e); },
      outra: () => { decorada = null; pintarTela(e); },
      votante: () => { votante = Number(id); pintarTela(e); },
      voto: () => conexao.agir('votar', { id: votante, folha: Number(b.dataset.folha) }),
      encerrar: () => confirmar('Encerrar a votação?', 'Quem não votou fica de fora.', 'Encerrar', () => conexao.agir('encerrarVotos')),
    })[t]?.();
  });
  main.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const campo = ev.target.nome, nome = campo.value;
    if (!nome.trim()) return campo.focus();
    if (await conexao.agir('adicionar', { time: Number(ev.target.dataset.time), nome }) && campo.value === nome) campo.value = '';
  });
  // O botão de adicionar não tira o foco do campo: o teclado fica aberto para o próximo nome.
  main.addEventListener('mousedown', (ev) => { if (ev.target.closest('.novo button')) ev.preventDefault(); });
  main.addEventListener('change', (ev) => { const { c } = ev.target.dataset; if (c) conexao.agir('configurar', { [c]: ev.target.checked }); });
  tela.addEventListener('pointerdown', manterAcesa);
  // A palavra só aparece enquanto o dedo segura.
  const espiar = (sim) => { const b = main.querySelector('.espiar'); if (b) { b.querySelector('h1').hidden = !sim; b.querySelector('span').hidden = sim; } };
  main.addEventListener('pointerdown', (ev) => { if (ev.target.closest('.espiar')) espiar(true); });
  main.addEventListener('contextmenu', (ev) => { if (ev.target.closest('.espiar')) ev.preventDefault(); });
  const parouDeEspiar = () => espiar(false);
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, parouDeEspiar);

  return () => { folha?.fechar(); relogio.parar(); clearTimeout(sumir); som?.fechar(); for (const t of ['pointerup', 'pointercancel']) removeEventListener(t, parouDeEspiar); conexao.fechar(); };
}
