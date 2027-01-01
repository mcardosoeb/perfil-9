// Tela da TV: o tabuleiro e o que está acontecendo. O celular comanda; o menu existe para ninguém ficar preso nela.
import { criarSom } from '../traco-secreto/js/som.js';
import { bicho, casas, CATEGORIAS, corDe, criarRelogio, daPessoa, daVez, equipe, esc, guardar, ler, LETRAS, letra, logo, manterAcesa, medalhas, noFim, nomeEquipe, objeto, quem, SELOS, usarTema } from './comum.js';
import { criarEfeitos } from './efeitos.js';
import { criarFolha } from './lapis.js';
import { criarTabuleiro } from './tabuleiro.js';

const SONS = ['carimbo', 'relogio', 'sineta', 'palmas', 'grafite', '../../sons/tambor', '../../sons/fogos', '../../sons/mergulho'];
const MUSICA = '../../sons/musica/coelho', SEM_CELULAR = 25_000; // um celular que só apagou a tela volta antes disso
export const falaDoBicho = (som, q, feliz) => som.tocar(`../../sons/${q.cor}-${feliz ? 'feliz' : 'triste'}`, { volume: 0.7 });
export { SONS };

export function abrirTv(raiz, ligar, { controlar, sozinho, trocarSala, sair }) {
  raiz.innerHTML = `<div class="tv"><div class="palco"><div class="mapa"></div><section class="lado"></section><section class="quadro" hidden><canvas width="1000" height="1000"></canvas></section><section class="cheia" hidden></section>
    <p class="caiu" hidden>Sem internet. Tentando de novo.</p><p class="sem-som" hidden>Para ligar o som, aperte OK ou toque na tela</p>
    <button class="abre-menu" aria-label="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
    <section class="menu" role="dialog" aria-label="Menu" hidden></section></div></div>`;
  const tv = raiz.firstChild, palco = tv.firstChild, $ = (s) => palco.querySelector(s);
  const lado = $('.lado'), quadro = $('.quadro'), cheia = $('.cheia'), menu = $('.menu'), abreMenu = $('.abre-menu'), semSom = $('.sem-som');
  const som = criarSom(true, SONS), mapa = criarTabuleiro($('.mapa'), { som }), efeitos = criarEfeitos(palco);
  let e = null, visto = null, ocupado = false, fechada = false, folha = null, recebido = null;
  let musica = ler('imagem-musica') !== 'nao', semCelular = null, dispensado = false, abriuSozinho = false, sumirMouse = null;

  const ajustar = () => { palco.style.transform = `translate(-50%, -50%) scale(${Math.min(tv.clientWidth / 1920, tv.clientHeight / 1080)})`; };
  const medidor = new ResizeObserver(ajustar);
  medidor.observe(tv);
  ajustar();

  const relogio = criarRelogio((s) => {
    if (visto?.fase !== 'valendo') return;
    mapa.ampulheta(s, visto.config.tempo);
    const n = lado.querySelector('.tempo b');
    if (n) { n.textContent = s; n.classList.toggle('pouco', s <= 10); }
    efeitos.suspense(s <= 10 && s > 0);
    if (s <= 10 && s > 0) som.manter('relogio', 1300, 0.9);
  });

  // ---- o lado direito
  const lista = (v) => `<ul class="equipes n${v.equipes.length}">${v.equipes.map((q) => `<li class="${v.fase !== 'cadastro' && q === (v.fase === 'acertou' || v.fase === 'errou' ? daVez(v) : daPessoa(v)) ? 'vez' : ''}" style="--cor:${corDe(q)}">${bicho(q.cor)}<b>${esc(nomeEquipe(q))}</b><span>${v.fase === 'cadastro' ? esc(q.gente.map((g) => g.nome).join(', ')) || 'Quem entra?' : q.casa === v.config.casas ? 'No Fim' : q.casa ? `Casa ${q.casa}` : 'No Início'}</span></li>`).join('')}</ul>`;
  const nomes = (v) => `<div class="nomes${noFim(v) ? ' baixo' : ''}"><p>${bicho(daPessoa(v).cor, 'feliz')}<b>${esc(quem(v))}</b></p></div>`;
  const categoria = (v) => `<p class="categoria" style="background:${CATEGORIAS[v.letra].cor}">${letra(v.letra)}<b>${CATEGORIAS[v.letra].nome}</b></p>`;
  const tamanho = (t) => (t.length > 22 ? 'p' : t.length > 12 ? 'm' : 'g');

  function conteudo(v) {
    if (v.fase === 'cadastro') return `<h1>${logo}</h1><div class="ligar"><img src="${esc(conexao.qr)}" alt="QR code da sala"><div><p>${v.conectados.celular ? 'Montem as equipes no celular. Para ligar outro, aponte a câmera' : 'Aponte a câmera do celular'}</p><b class="codigo">${esc(v.codigo)}</b><small>${esc(conexao.endereco)}</small></div></div>`;
    const artista = esc(quem(v)), dela = esc(nomeEquipe(daPessoa(v))), desenha = v.forma === 'desenho';
    // As seis categorias à vista de todos, para a equipe combinar; o toque é no celular.
    if (v.fase === 'vez' && v.tipo === 'escolha') return `<h2>${artista}, escolha a categoria!</h2><ul class="escolhas">${LETRAS.map((l, i) => `<li style="background:${CATEGORIAS[l].cor};animation-delay:${i * 0.09}s">${letra(l)}<b>${CATEGORIAS[l].nome}</b></li>`).join('')}</ul><p class="dica">Toque nela no celular. Todos podem acertar!</p>${noFim(v)}`;
    if (v.fase === 'vez') return `<h2>Vez da ${dela}</h2>${SELOS[v.tipo]}${nomes(v)}<p class="dica">${artista} joga o dado pelo celular</p>${noFim(v)}`;
    if (v.fase === 'repassa') return `<h2>${objeto('apito')}O tempo acabou!</h2>${SELOS[v.tipo]}${nomes(v)}<p class="dica">Agora é a ${dela}, com a mesma palavra</p>${noFim(v)}`;
    if (v.fase === 'carta') return `${categoria(v)}${SELOS[v.tipo]}${nomes(v)}<p class="dica">Lendo a carta em segredo. ${desenha ? 'Vai ser desenho!' : 'Vai ser mímica!'}</p>`;
    if (v.fase === 'valendo') return `${desenha ? '<div class="tempo"><b></b></div>' : ''}${categoria(v)}${SELOS[v.tipo]}<h2>${artista} ${desenha ? 'desenha' : 'faz a mímica'}</h2><p class="dica">${v.tipo === 'comum' ? `Só a ${dela} dá palpites` : 'Valem os palpites de todas as equipes'}</p>${noFim(v)}`;
    const q = equipe(v, v.resultado.equipe);
    return `<p class="era">A palavra era</p><h1 class="palavra ${tamanho(v.palavra)}">${esc(v.palavra)}</h1>${q ? `<div class="festa">${bicho(q.cor, 'feliz')}</div><h2>${esc(nomeEquipe(q))} acertou!</h2><p class="dica">Agora é jogar o dado e andar</p>` : `<div class="festa">${v.podem.map((id) => bicho(equipe(v, id).cor, 'triste')).join('')}</div><h2>Ninguém acertou</h2><p class="dica">Ninguém anda, e a vez passa</p>`}`;
  }
  function vitoria(v) {
    const q = equipe(v, v.resultado.equipe), ordem = [q, ...v.equipes.filter((x) => x !== q).sort((a, b) => b.casa - a.casa)];
    const lugar = (x) => (x === q ? 1 : 2 + ordem.filter((y) => y !== q && y.casa > x.casa).length);
    return `<ol class="podio n${ordem.length}">${ordem.map((x, i) => `<li class="l${i + 1}" style="--cor:${corDe(x)}">${bicho(x.cor, x === q ? 'feliz danca' : '')}${x === q ? objeto('medalha') : ''}<div><b>${lugar(x)}º</b><span>${x === q ? 'Campeã' : x.casa === v.config.casas ? 'No Fim' : x.casa ? `Casa ${x.casa}` : 'No Início'}</span></div></li>`).join('')}</ol>
      <div class="discurso"><h1>${esc(nomeEquipe(q))} ganhou!</h1><p class="gente">${esc(q.gente.map((g) => g.nome).join(', '))}</p><p class="ultima">A última palavra foi <b>${esc(v.palavra)}</b></p>${medalhas(v)}</div>`;
  }
  const trocar = (el, html) => { if (el.antes !== html) { el.antes = html; el.innerHTML = html; } };

  function abrirFolha(v) {
    if (folha?.numero === v.folha) return;
    folha?.fechar();
    folha = Object.assign(criarFolha(quadro.firstChild, { cor: '#17131a', aoRiscar: () => som.manter('grafite', 220, 0.4) }), { numero: v.folha });
    if (recebido?.f === v.folha) folha.receber(recebido);
  }

  // Uma tela por vez: se o estado muda no meio do dado ou do passeio, a tela nova espera acabar.
  async function pintar() {
    if (ocupado || !e || fechada) return;
    ocupado = true;
    const v = e, antes = visto, passo = v.passo && antes && antes.fase === 'acertou' && v.passo.jogada === antes.jogada && v.fase === 'vez' ? v.passo : null;
    visto = v;
    // A cortina fecha, a tela troca por trás dela, e ela abre: no começo da partida e na vitória.
    if (antes && ((antes.fase === 'cadastro' && v.fase === 'vez') || (antes.fase !== 'fim' && v.fase === 'fim'))) await efeitos.cortina();
    if (fechada) return;
    usarTema(v.config.tema);
    const emFolha = v.fase !== 'cadastro' && v.forma === 'desenho' && ['valendo', 'acertou', 'errou'].includes(v.fase);
    palco.className = `palco f-${v.fase}${emFolha ? ' com-folha' : ''}`;
    musicar();
    relogio.acertar(v);
    if (v.fase !== 'valendo') { efeitos.suspense(false); som.parar('relogio'); som.parar('grafite'); }
    cheia.hidden = v.fase !== 'fim';
    quadro.hidden = !emFolha;
    if (emFolha) abrirFolha(v);
    mapa.mostrar(v, { menos: passo });
    if (passo) {
      const q = equipe(v, passo.equipe);
      trocar(lado, `${lista(antes)}<div class="cena"><h2>${esc(nomeEquipe(q))} joga o dado</h2></div>`);
      await mapa.rolar(passo.dado);
      trocar(lado, `${lista(antes)}<div class="cena"><h1 class="palavra g">${passo.dado}</h1><h2>${esc(nomeEquipe(q))} anda ${casas(passo.para - passo.de)}</h2></div>`);
      await mapa.andar(passo);
      falaDoBicho(som, q, true);
    } else if (v.fase === 'carta' && antes?.fase === 'vez' && v.tipo !== 'escolha') {
      trocar(lado, `${lista(v)}<div class="cena"><h2>Que categoria será?</h2></div>`);
      await mapa.rolar(v.letra);
    }
    if (fechada) return;
    if (!['carta', 'repassa', 'valendo'].includes(v.fase)) mapa.vazio();
    if (v.fase === 'carta' || v.fase === 'repassa') mapa.dado(v.letra);
    if (v.fase === 'valendo') relogio.repetir();
    trocar(lado, v.fase === 'cadastro' ? `<div class="cena">${conteudo(v)}</div>${lista(v)}` : `${lista(v)}<div class="cena">${v.fase === 'fim' ? '' : conteudo(v)}</div>`);
    if (v.fase === 'valendo') relogio.repetir();
    if (v.fase === 'fim') trocar(cheia, vitoria(v)); else { cheia.antes = null; cheia.textContent = ''; efeitos.pararFogos(); }
    if (antes && antes.fase !== v.fase) {
      efeitos.tirar();
      const q = v.resultado?.equipe ? equipe(v, v.resultado.equipe) : null;
      if (v.fase === 'acertou') { som.tocar('palmas'); falaDoBicho(som, q, true); efeitos.acerto(q.cor, 'Acertou!', nomeEquipe(q)); mapa.humor(q.id, 'danca', 3600); }
      if (v.fase === 'errou') { som.tocar('sineta'); som.tocar('../../sons/mergulho', { volume: 0.5, espera: 0.7 }); falaDoBicho(som, daPessoa(v), false); efeitos.erro(daPessoa(v).cor, 'Ninguém acertou!', 'Ninguém anda, e a vez passa'); for (const id of v.podem) mapa.humor(id, 'chora', 3600); }
      if (v.fase === 'fim') { efeitos.fogos(cheia, 1920, 1080, (n) => { if (n % 3 === 0) som.tocar('../../sons/fogos', { volume: 0.6 }); }); som.tocar('palmas', { espera: 0.4 }); falaDoBicho(som, q, true); }
      if (v.fase === 'repassa') { som.tocar('sineta'); falaDoBicho(som, equipe(v, v.ordem[v.tentativa - 1]), false); mapa.humor(v.ordem[v.tentativa - 1], 'chora', 3000); efeitos.claquete(`Tomada ${v.tentativa + 1}`, nomeEquipe(daPessoa(v))); }
      if (v.fase === 'valendo') { som.tocar('carimbo'); som.tocar('sineta', { volume: 0.5, espera: 0.25 }); efeitos.claquete('Ação!', quem(v)); }
    }
    ocupado = false;
    conferirCelular(antes);
    if (e !== v) pintar();
  }

  // ---- som e música: baixinha, e para quando a palavra está valendo
  function musicar() { if (musica && visto && visto.fase !== 'valendo') som.manter(MUSICA, 24 * 60 * 60_000, 0.1); else som.parar(MUSICA); }
  const conferirSom = () => { semSom.hidden = !som.mudo; };
  async function tocarNaTela() { manterAcesa(); await som.destravar(); conferirSom(); musicar(); }
  som.destravar();
  const avisarSom = setTimeout(() => { conferirSom(); musicar(); }, 1200);

  // ---- menu, para tocar na tela, usar o mouse ou as setas do controle remoto
  function abrirMenu(automatico = false) {
    if (!e) return;
    const parada = e.fase !== 'cadastro';
    abriuSozinho = automatico;
    menu.innerHTML = `<div class="opcoes-tv"><h1>${parada && e.fase !== 'fim' ? 'Partida em andamento' : 'Menu'}</h1><button data-m="continuar">${parada ? 'Continuar' : 'Voltar ao jogo'}</button>
      ${parada ? '<button data-m="novo">Começar outra partida</button>' : ''}<button data-m="musica">${musica ? 'Desligar' : 'Ligar'} a música</button><button data-m="controlar">Usar este aparelho como controle</button>
      <button data-m="sozinho">Jogar só com este aparelho</button><button data-m="trocarSala">Trocar de sala</button><button data-m="sair">Ver todos os jogos</button><p role="alert"></p></div>
      <div class="ligar"><img src="${esc(conexao.qr)}" alt="QR code da sala"><p>${e.conectados.celular ? 'Para ligar outro celular, aponte a câmera' : 'Nenhum celular ligado. Aponte a câmera para continuar'}</p><b class="codigo">${esc(e.codigo)}</b></div>`;
    menu.hidden = false;
    menu.querySelector('button').focus();
  }
  const fecharMenu = () => { menu.hidden = true; abreMenu.blur(); };
  async function novoJogo(b) {
    if (!b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = 'Toque de novo: a partida acaba'; return; }
    if (await conexao.agir('novoJogo')) fecharMenu();
  }
  abreMenu.addEventListener('click', () => abrirMenu());
  menu.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    ({ continuar: () => { dispensado = true; fecharMenu(); }, novo: () => novoJogo(b), controlar, sozinho, trocarSala, sair,
      musica: () => { musica = !musica; guardar('imagem-musica', musica ? 'sim' : 'nao'); musicar(); b.textContent = `${musica ? 'Desligar' : 'Ligar'} a música`; } })[b.dataset.m]?.();
  });
  function teclas(ev) {
    if (menu.hidden) {
      if (ev.key === 'Enter' && !som.mudo && document.activeElement !== abreMenu) { ev.preventDefault(); abrirMenu(); }
      tocarNaTela();
      return;
    }
    if (ev.key === 'Escape') { dispensado = true; fecharMenu(); }
    const passo = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[ev.key];
    if (!passo) return;
    ev.preventDefault();
    const botoes = [...menu.querySelectorAll('button')];
    botoes[(botoes.indexOf(document.activeElement) + passo + botoes.length) % botoes.length].focus();
  }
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
  addEventListener('keydown', teclas);
  tv.addEventListener('pointerdown', tocarNaTela);
  tv.addEventListener('pointermove', () => {
    tv.classList.add('com-mouse');
    clearTimeout(sumirMouse);
    sumirMouse = setTimeout(() => tv.classList.remove('com-mouse'), 3000);
  });

  const conexao = ligar({
    aoMudar(novo) { e = novo; pintar(); },
    aoTraco(m) {
      if (m.t === 'tudo') recebido = { ...m, tracos: m.tracos.map((t) => ({ ...t, p: [...t.p] })) };
      if (folha && m.f === folha.numero) folha.receber(m);
    },
    aoCair(v) { $('.caiu').hidden = !v; },
    aoAvisar(texto) { const p = menu.querySelector('[role=alert]'); if (p) p.textContent = texto; },
  });
  return () => {
    fechada = true;
    clearTimeout(avisarSom);
    clearTimeout(semCelular);
    clearTimeout(sumirMouse);
    medidor.disconnect();
    relogio.parar();
    mapa.fechar();
    efeitos.fechar();
    folha?.fechar();
    som.fechar();
    removeEventListener('keydown', teclas);
    conexao.fechar();
  };
}
