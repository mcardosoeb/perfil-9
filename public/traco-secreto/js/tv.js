// Tela da TV: mostra o jogo, comandado pelo celular. O menu existe para ninguém ficar preso nela quando não há celular ligado.
import { artistas, criarRelogio, DESAFIOS, esc, jogador, manterAcesa, nomesDe, pontos, TIMES, TINTAS } from './comum.js';
import { criarFolha, pintar } from './folha.js';
import { personagem } from './personagens.js';
import { criarSom } from './som.js';

const LARGURA = 1920, ALTURA = 1080;
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const BORDA = 'M90 0H46C20 60 70 96 40 170C14 226 58 262 48 330C40 392 4 410 22 486C36 552 66 560 44 640C22 712 60 742 34 808C10 880 62 906 40 980C32 1020 50 1050 44 1080H90Z';
const DOBRAS = '<svg class="dobras" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0L38 30 22 62 0 48ZM38 30L70 12 100 0 78 44ZM22 62L55 70 40 100 0 100ZM55 70L78 44 100 60 100 100 70 88Z" fill="#17131a" opacity=".13"/><path d="M38 30L78 44 55 70 22 62Z" fill="#17131a" opacity=".06"/><path d="M0 0L38 30 22 62 55 70 78 44 38 30M78 44L100 0M55 70L40 100M22 62L0 100M78 44L100 60M55 70L70 88 100 100" fill="none" stroke="#17131a" stroke-width=".7" opacity=".45"/></svg>';
export const BOLINHA = '<svg class="bolinha" viewBox="0 0 120 110" aria-hidden="true"><path d="M20 28L44 8 78 12 104 32 112 66 92 96 56 104 24 92 8 60Z" fill="#fff" stroke="#17131a" stroke-width="6" stroke-linejoin="round"/><path d="M20 28L52 40 44 8M52 40L78 12M52 40L88 52 104 32M88 52L112 66M88 52L70 78 92 96M70 78L56 104M70 78L34 66 24 92M34 66L8 60M34 66L52 40" fill="none" stroke="#17131a" stroke-width="3.5" stroke-linejoin="round"/></svg>';

const SEM_CELULAR = 25_000; // um celular que só apagou a tela volta antes disso

export function abrirTv(raiz, ligar, { controlar, sozinho, trocarSala, sair } = {}) {
  raiz.innerHTML = `<div class="tv"><div class="palco">
    <div class="tinta-azul"><svg viewBox="0 0 90 1080" aria-hidden="true"><path d="${BORDA}"/></svg></div>
    <section class="lado lado0"></section><section class="lado lado1"></section>
    <div class="mural"><div class="tira"></div></div><div class="prendedores"><i></i><i></i></div>
    <section class="cheia" hidden></section>
    <p class="caiu" hidden>Sem internet. Tentando de novo.</p><p class="sem-som" hidden>Para ligar o som, aperte OK no controle</p>
    <button class="abre-menu" aria-label="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
    <section class="menu" role="dialog" aria-label="Menu" hidden></section></div></div>`;
  const tv = raiz.firstChild, palco = tv.firstChild, $ = (s) => palco.querySelector(s);
  const mural = $('.mural'), cheia = $('.cheia'), semSom = $('.sem-som');
  const som = criarSom();
  let e = null, desenho = null, papel = null, chave = '', recebido = null, espera = 0, ficha = 0;

  function ajustar() {
    const k = Math.min(tv.clientWidth / LARGURA, tv.clientHeight / ALTURA);
    palco.style.transform = `translate(-50%, -50%) scale(${k})`;
  }
  const medidor = new ResizeObserver(ajustar);
  medidor.observe(tv);
  ajustar();

  const conferirSom = () => { semSom.hidden = !som.mudo || !e || e.fase !== 'cadastro'; };
  async function tocarNaTela() { manterAcesa(); await som.destravar(); conferirSom(); }
  som.destravar();
  setTimeout(conferirSom, 1200);
  addEventListener('keydown', tocarNaTela);

  // ---- menu, para tocar na tela, usar o mouse ou as setas do controle remoto
  const menu = $('.menu'), abreMenu = $('.abre-menu');
  let semCelular = null, dispensado = false, abriuSozinho = false, sumirMouse = null;
  function abrirMenu(sozinho = false) {
    const parada = e.fase !== 'cadastro';
    abriuSozinho = sozinho;
    menu.innerHTML = `<div class="opcoes-tv"><h1>${parada ? 'Partida em andamento' : 'Menu'}</h1>
      <button data-m="continuar">${parada ? 'Continuar' : 'Voltar ao jogo'}</button>
      ${parada ? '<button data-m="novo">Começar outro jogo</button>' : ''}
      <button data-m="controlar">Usar este aparelho como controle</button><button data-m="sozinho">Jogar só com este aparelho</button><button data-m="trocarSala">Trocar de sala</button><button data-m="sair">Sair para os jogos</button><p role="alert"></p></div>
      <div class="ligar"><img src="${esc(conexao.qr)}" alt="QR code da sala"><p>${e.conectados.celular ? 'Para ligar outro celular, aponte a câmera' : 'Nenhum celular ligado. Aponte a câmera para continuar'}</p><b>${esc(e.codigo)}</b></div>`;
    menu.hidden = false;
    menu.querySelector('button').focus();
  }
  function fecharMenu() { menu.hidden = true; abreMenu.blur(); }
  async function novoJogo(b) {
    if (!b.dataset.certeza) {
      b.dataset.certeza = 1;
      b.textContent = 'Toque de novo: a partida acaba';
      return;
    }
    if (await conexao.agir('novoJogo')) fecharMenu();
  }
  abreMenu.addEventListener('click', () => abrirMenu());
  menu.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (b) ({ continuar: () => { dispensado = true; fecharMenu(); }, novo: () => novoJogo(b), controlar, sozinho, trocarSala, sair })[b.dataset.m]?.();
  });
  function teclas(ev) {
    if (!e) return;
    if (menu.hidden) {
      if (ev.key === 'Enter' && !som.mudo && document.activeElement !== abreMenu) { ev.preventDefault(); abrirMenu(); }
      return;
    }
    const passo = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[ev.key];
    if (ev.key === 'Escape') { dispensado = true; fecharMenu(); }
    if (!passo) return;
    ev.preventDefault();
    const botoes = [...menu.querySelectorAll('button')], agora = botoes.indexOf(document.activeElement);
    botoes[(agora + passo + botoes.length) % botoes.length].focus();
  }
  addEventListener('keydown', teclas);
  tv.addEventListener('pointermove', () => {
    tv.classList.add('com-mouse');
    clearTimeout(sumirMouse);
    sumirMouse = setTimeout(() => tv.classList.remove('com-mouse'), 3000);
  });
  // Partida parada e nenhum celular para comandar: o menu aparece sozinho, e sai quando um celular entra.
  function conferirCelular(antes) {
    if (e.conectados.celular || e.fase === 'cadastro') {
      clearTimeout(semCelular);
      semCelular = null;
      dispensado = false;
      if (!menu.hidden && abriuSozinho) fecharMenu();
    } else if (!semCelular && !dispensado && menu.hidden) {
      semCelular = setTimeout(() => { semCelular = null; if (menu.hidden) abrirMenu(true); }, antes ? SEM_CELULAR : 1500);
    }
  }
  tv.addEventListener('pointerdown', tocarNaTela);

  const relogio = criarRelogio((s) => {
    const n = palco.querySelector('.relogio');
    if (!n || e.fase !== 'desenhar') return;
    n.querySelector('b').textContent = s;
    n.querySelector('i').style.transform = `scaleX(${s / e.tempo})`;
    n.classList.toggle('pouco', s <= 10);
    if (s <= 10 && s > 0) som.manter('relogio', 1300, 0.9);
  });

  // ---- os dois lados, um por time
  const turma = (time, humor, menos = []) => `<div class="turma">${e.jogadores.filter((j) => j.time === time && !menos.includes(j.id)).map((j) => personagem(j, humor)).join('')}</div>`;
  function lado(time) {
    const daVez = e.vez === time, nome = `<h2>${TIMES[time]}</h2>`;
    if (e.fase === 'cadastro') {
      const gente = e.jogadores.filter((j) => j.time === time);
      return `${nome}<ul class="chamada n${gente.length}">${gente.map((j) => `<li>${personagem(j, 'feliz')}<b>${esc(j.nome)}</b></li>`).join('')}</ul>${gente.length < 2 ? `<p class="falta">${gente.length ? 'Falta 1 pessoa' : 'Quem entra?'}</p>` : ''}`;
    }
    const placar = `${nome}<strong class="placar">${e.pontos[time]}</strong>`;
    if (e.fase === 'resultado') {
      const { quem, time: ganhou, pontos: n } = e.resultado;
      if (quem === 'ninguem') return `${placar}${turma(time, daVez ? 'triste' : 'normal')}`;
      return ganhou === time ? `${placar}<p class="mais">+${n}</p>` : `<div class="festa">${turma(ganhou, 'feliz')}</div>`;
    }
    if (!daVez) return `${placar}${turma(time, e.fase === 'roubo' ? 'feliz' : 'normal')}`;
    const meio = e.fase === 'desenhar' ? `<div class="relogio"><b>${e.tempo}</b><span><i></i></span></div>` : '';
    const vale = e.valor ? `<p class="vale">Vale ${e.valor}</p>` : '';
    const quem = ['desenhar', 'roubo'].includes(e.fase) ? `<div class="artista a${e.artistas.length}">${artistas(e).map((j) => personagem(j, e.fase === 'roubo' ? 'triste' : 'normal')).join('')}<b>${esc(nomesDe(e, e.artistas))}</b></div>` : turma(time, 'normal');
    return placar + meio + vale + quem;
  }

  // ---- a folha do meio
  const carimbo = () => (e.desafio ? `<div class="desafio"><b>${DESAFIOS[e.desafio].nome}</b><span>${DESAFIOS[e.desafio].regra}</span></div>`
    : e.artistas.length > 1 ? '<div class="desafio"><b>Quatro mãos</b><span>Cada celular tem metade da ideia.</span></div>' : '');
  const tamanho = (t) => (t.length > 24 ? 'p' : t.length > 14 ? 'm' : 'g');
  function conteudo() {
    const plural = e.artistas.length > 1;
    if (e.fase === 'cadastro') {
      return `<div class="convite"><h1>Traço<br>Secreto</h1><img src="${esc(conexao.qr)}" alt="QR code da sala"><p>Aponte a câmera do celular</p><b>${esc(e.codigo)}</b><small>${esc(conexao.endereco)}</small></div>`;
    }
    if (e.fase === 'passar') {
      const falta = plural && e.abertos.some(Boolean) ? nomesDe(e, e.artistas.filter((_, i) => !e.abertos[i])) : null;
      return `<div class="chama t${e.vez}"><div class="quem">${artistas(e).map((j) => personagem(j, 'feliz')).join('')}</div><h1 class="${tamanho(nomesDe(e, e.artistas))}">${esc(nomesDe(e, e.artistas))}</h1><p>${falta ? `Falta o celular de ${esc(falta)}` : plural ? 'desenham juntos' : 'vai desenhar'}</p>${carimbo()}</div>`;
    }
    if (e.fase === 'escolher') return `<div class="chama t${e.vez}"><div class="potes"><i>1</i><i>2</i><i>3</i></div><h1 class="m">Escolhendo a palavra</h1><p>${esc(nomesDe(e, e.artistas))}</p>${carimbo()}</div>`;
    return null;
  }

  function novaFolha(classe) {
    const f = document.createElement('div');
    f.className = `folha ${classe}`;
    mural.append(f);
    return f;
  }
  function trocarFolha(arrancar) {
    const velha = papel;
    // Se a rodada for corrigida, o desenho volta para a folha.
    if (desenho) recebido = { t: 'tudo', f: Number(velha.dataset.folha), tracos: desenho.tracos };
    desenho?.fechar();
    desenho = null;
    papel = novaFolha(arrancar && !calmo() ? 'chega' : '');
    if (!velha) return;
    if (!arrancar || calmo()) return velha.remove();
    velha.classList.remove('chega');
    velha.classList.add('arrancada');
    mural.classList.add('rasgando');
    som.tocar('rasgo');
    setTimeout(() => { velha.remove(); mural.classList.remove('rasgando'); }, 900);
  }

  function telaDeDesenho() {
    if (papel.querySelector('canvas')) return;
    papel.innerHTML = '<canvas width="900" height="900"></canvas><div class="faixa"></div>';
    const virada = e.desafio === 'cabeca-baixo';
    papel.classList.toggle('virada', virada);
    desenho = criarFolha(papel.firstChild, { cor: TINTAS[e.vez], some: e.desafio === 'some', aoRiscar: () => som.manter('grafite', 220, 0.5) });
    if (recebido?.f === e.folha) desenho.receber(recebido);
  }

  const palavraNaFolha = (triste) => {
    papel.innerHTML = `<div class="chama revela t${e.vez}"><p>Era</p><h1 class="${tamanho(e.palavra)}">${esc(e.palavra)}</h1><div class="quem">${artistas(e).map((j) => personagem(j, triste)).join('')}${BOLINHA}</div></div>`;
  };

  function mostrarResultado(chegouAgora) {
    const cor = TINTAS[e.vez];
    if (e.resultado.quem === 'ninguem') {
      if (!chegouAgora || calmo()) { trocarFolha(false); return palavraNaFolha('triste'); }
      papel.classList.remove('chega', 'virada');
      papel.classList.add('amassa');
      papel.insertAdjacentHTML('beforeend', DOBRAS);
      som.tocar('amassa');
      som.tocar('cesto', { espera: 1.75 });
      const esta = ++ficha;
      espera = setTimeout(() => { if (esta === ficha && e.fase === 'resultado') { trocarFolha(false); if (!calmo()) papel.classList.add('chega'); palavraNaFolha('triste'); } }, 1900);
      return;
    }
    if (!papel?.querySelector('canvas')) { trocarFolha(false); papel.dataset.folha = e.folha; telaDeDesenho(); }
    const tracos = desenho?.tracos ?? recebido?.tracos ?? [];
    desenho?.fechar();
    pintar(papel.querySelector('canvas'), tracos, cor);
    papel.classList.remove('virada');
    papel.classList.add('pronta');
    papel.querySelector('.faixa').outerHTML = `<h1 class="resposta ${tamanho(e.palavra)}">${esc(e.palavra)}</h1>`;
    if (chegouAgora) som.tocar('spray');
  }

  // ---- galeria e pódio, na tela inteira
  let quadros = null;
  async function pegarQuadros() {
    const pedido = e.galeria.map((g) => g.folha).join();
    if (quadros?.pedido !== pedido) {
      try { quadros = { pedido, folhas: await conexao.galeria() ?? {} }; } catch { return; }
    }
    for (const c of cheia.querySelectorAll('canvas[data-folha]')) {
      if (c.dataset.feito) continue;
      c.dataset.feito = 1;
      pintar(c, quadros.folhas[c.dataset.folha] ?? [], TINTAS[c.dataset.time]);
    }
  }
  const quadro = (g, lado) => `<canvas width="${lado}" height="${lado}" data-folha="${g.folha}" data-time="${g.time}"></canvas>`;
  function galeria() {
    const n = e.galeria.length;
    let colunas = 1, medida = 0;
    for (let c = 1; c <= n; c++) {
      const m = Math.min(1760 / c - 24, 830 / Math.ceil(n / c) - 62);
      if (m > medida) { medida = m; colunas = c; }
    }
    medida = Math.floor(Math.min(medida, 640));
    return `<header><h1>Qual é o mais engraçado?</h1><p class="votos"></p></header><ol style="width:${colunas * (medida + 24)}px">${e.galeria.map((g, i) => `<li style="width:${medida}px"><div class="${g.quem === 'ninguem' ? 'amarrotado' : ''}">${quadro(g, medida)}<i class="t${g.time}">${i + 1}</i></div><b>${esc(g.palavra)}</b></li>`).join('')}</ol>`;
  }
  function podio() {
    const [a, b] = e.pontos, primeiro = a >= b ? 0 : 1, empate = a === b, { engracado, traco, votos } = e.premios;
    const degrau = (time, lugar) => `<div class="degrau d${lugar}"><div class="turma">${e.jogadores.filter((j) => j.time === time).map((j) => personagem(j, lugar === 1 ? 'feliz' : 'normal')).join('')}</div><div class="bloco t${time}"><b>${lugar}º</b><span>${TIMES[time]}, ${pontos(e.pontos[time])}</span></div></div>`;
    const g = e.galeria.find((x) => x.folha === engracado[0]);
    return `<h1>${empate ? 'Empate!' : `${TIMES[primeiro]} venceu!`}</h1><div class="podio">${degrau(primeiro, 1)}${degrau(1 - primeiro, empate ? 1 : 2)}</div>
      <aside>${g ? `<figure>${quadro(g, 560)}<figcaption>O mais engraçado<b>${esc(g.palavra)}</b><span>${esc(nomesDe(e, g.artistas))}, ${votos[g.folha]} ${votos[g.folha] === 1 ? 'voto' : 'votos'}</span></figcaption></figure>` : ''}
      ${traco ? `<p>Melhor traço: <b>${esc(nomesDe(e, traco.ids))}</b></p>` : ''}</aside>`;
  }

  function desenharLado(time) {
    const el = palco.querySelector(`.lado${time}`), html = lado(time);
    if (el.antes === html) return;
    el.antes = html;
    el.innerHTML = html;
  }

  function pintarTela(antes) {
    const { fase } = e, emCheia = fase === 'galeria' || fase === 'fim';
    const vence = fase === 'resultado' ? e.resultado.time : fase === 'fim' && e.pontos[0] !== e.pontos[1] ? (e.pontos[0] > e.pontos[1] ? 0 : 1) : null;
    palco.className = `palco f-${fase} ${vence === null ? '' : `toma${vence}`}`;
    desenharLado(0);
    desenharLado(1);

    const nova = [fase, e.folha, emCheia ? '' : e.abertos.join(), fase === 'resultado' ? e.resultado.quem : '', e.codigo].join('|');
    if (nova !== chave) {
      chave = nova;
      clearTimeout(espera);
      ficha++;
      cheia.hidden = !emCheia;
      if (emCheia) {
        cheia.className = `cheia ${fase}`;
        cheia.innerHTML = fase === 'galeria' ? galeria() : podio();
        pegarQuadros();
      } else if (fase === 'desenhar' || fase === 'roubo') {
        // Ao voltar de uma queda, ou no começo do desenho, a folha é outra; do desenho para o palpite, é a mesma.
        if (!papel || papel.dataset.folha !== String(e.folha)) trocarFolha(false);
        papel.dataset.folha = e.folha;
        telaDeDesenho();
      } else if (fase === 'resultado') {
        mostrarResultado(antes && antes.rodada === e.rodada && ['desenhar', 'roubo'].includes(antes.fase));
      } else {
        const outra = !antes || antes.rodada !== e.rodada || ['desenhar', 'galeria', 'fim'].includes(antes.fase) || (antes.fase !== 'cadastro' && fase === 'cadastro');
        if (outra || !papel) trocarFolha(Boolean(antes));
        papel.innerHTML = conteudo();
        if (outra && fase === 'passar' && (e.desafio || e.artistas.length > 1)) som.tocar('carimbo', { espera: 0.95 });
      }
    }
    if (fase === 'galeria') {
      const n = Object.keys(e.votos).length;
      cheia.querySelector('.votos').textContent = `${n} de ${e.jogadores.length} votaram`;
      if (antes?.fase === 'galeria' && n > Object.keys(antes.votos).length) som.tocar('carimbo');
    }
    const faixa = papel?.querySelector('.faixa');
    if (faixa) {
      const metade = fase === 'desenhar' ? e.metades.findIndex((m) => m.some(Boolean)) : -1;
      faixa.className = `faixa ${fase === 'roubo' ? `sobe t${1 - e.vez}` : metade >= 0 ? `sobe t${metade ? 1 - e.vez : e.vez}` : ''}`;
      if (fase === 'roubo') faixa.textContent = `${TIMES[1 - e.vez]}, um palpite!`;
      else if (metade >= 0) faixa.textContent = e.metades.every((m) => m.some(Boolean)) ? 'Cada time tem uma metade!' : 'Metade certa!';
    }
    if (antes?.fase === 'desenhar' && fase !== 'desenhar') { som.parar('relogio'); som.parar('grafite'); }
    if (antes?.fase === 'desenhar' && fase === 'roubo') som.tocar('sineta');
    if (antes?.fase === 'escolher' && fase === 'desenhar') som.tocar('pincel');
    if (antes && antes.fase !== 'fim' && fase === 'fim') { som.tocar('spray'); som.tocar('palmas', { espera: 0.7 }); }
    relogio.acertar(e);
    if (antes?.fase !== fase) relogio.repetir();
    conferirSom();
    conferirCelular(antes);
  }

  const conexao = ligar({
    aoMudar(novo) { const antes = e; e = novo; pintarTela(antes); },
    aoTraco(m) {
      // O desenho completo pode chegar antes de a folha existir.
      if (m.t === 'tudo') recebido = { ...m, tracos: m.tracos.map((t) => ({ ...t, p: [...t.p] })) };
      if (desenho && m.f === e?.folha && e.fase !== 'resultado') desenho.receber(m);
      else if (m.t === 'tudo' && e?.fase === 'resultado' && e.resultado.quem !== 'ninguem' && m.f === e.folha) pintar(papel.querySelector('canvas'), m.tracos, TINTAS[e.vez]);
    },
    aoCair(v) { $('.caiu').hidden = !v; },
    aoAvisar(texto) { const p = menu.querySelector('[role=alert]'); if (p) p.textContent = texto; },
  });
  return () => {
    clearTimeout(espera);
    clearTimeout(semCelular);
    clearTimeout(sumirMouse);
    medidor.disconnect();
    relogio.parar();
    desenho?.fechar();
    som.fechar();
    removeEventListener('keydown', tocarNaTela);
    removeEventListener('keydown', teclas);
    conexao.fechar();
  };
}
