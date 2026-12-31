// Telas do jogo. As regras e a memória ficam neste aparelho. Com Controlar pelo celular, o celular só recebe a tela atual e manda os toques.
import { TEMAS } from './figuras.js';
import { escolher, repetir } from './escolha.js';
import * as casa from './casa.js';
import { abrirRecado } from '../js/recado.js';
import { endereco, ligarTv, qr } from './conexao.js';
import { el, estrelas, ICONES, imagem, miolo, redondo } from './ui.js';

const tela = document.querySelector('#tela'), papeis = document.querySelector('#papeis');
const mostrar = (classe, ...filhos) => { tela.className = classe; tela.replaceChildren(...filhos.filter(Boolean)); tela.scrollTop = 0; };

// Memória de cada figura, neste aparelho.
const ler = (chave, padrao) => { try { return JSON.parse(localStorage.getItem(chave)) ?? padrao; } catch { return padrao; } };
const gravar = (chave, valor) => { try { localStorage.setItem(chave, JSON.stringify(valor)); } catch { /* sem espaço: segue sem lembrar */ } };
const registro = ler('quem-registro', {});

// Controle pelo celular. comando: o que o celular mostra agora (tela) e o que cada botão dele faz aqui (acoes).
let controle = null, ligando = null, celulares = 0, sumiu, comando = { tela: null, acoes: {} };
function comandar(tipo, dados, acoes) {
  comando = { tela: { tipo, ...dados, n: Math.max(Date.now(), (comando.tela?.n ?? 0) + 1) }, acoes };
  controle?.mostrar(comando.tela);
}
// Com o celular ligado, a TV fica sem botões. Se ele cair, os botões voltam, mas a resposta não aparece mais aqui.
function aoCelulares(quantos) {
  const chegou = quantos > 0 && !celulares;
  celulares = quantos;
  clearTimeout(sumiu);
  if (quantos) document.body.classList.add('comandada', 'sem-cola');
  else sumiu = setTimeout(() => document.body.classList.remove('comandada'), 6000);
  if (chegou && tela.classList.contains('ligar')) inicio();
}
const ligar = () => (ligando ??= ligarTv(ler('quem-sala', null), {
  aoCelulares,
  aoAgir({ tipo, valor, n }) { if (n === comando.tela?.n && Object.hasOwn(comando.acoes, tipo)) comando.acoes[tipo](valor); }, // n antigo = toque duplo
}).then((c) => { controle = c; gravar('quem-sala', c.sala); c.mostrar(comando.tela); return c; }).catch((e) => { ligando = null; throw e; }));
function desligar() {
  controle?.fechar();
  controle = ligando = null;
  celulares = 0;
  clearTimeout(sumiu);
  document.body.classList.remove('comandada', 'sem-cola');
  gravar('quem-sala', null);
  inicio();
}

async function telaLigar() {
  const corpo = el('section', { class: 'ligacao' }, el('p', {}, 'Preparando o código…'));
  mostrar('ligar', el('div', { class: 'topo' }, redondo('voltar', 'Voltar', inicio)), el('h1', {}, 'Controlar pelo celular'), corpo);
  comandar('outra', {}, { inicio });
  try { await ligar(); } catch { corpo.replaceChildren(el('p', {}, 'Não consegui preparar o código. Confira a internet.'), el('button', { class: 'seguir', onclick: telaLigar }, 'Tentar de novo')); return; }
  const { codigo } = controle.sala;
  corpo.replaceChildren(el('img', { src: qr(codigo), alt: 'QR code para abrir o controle no celular' }),
    el('div', {}, el('p', {}, 'Aponte a câmera do celular para o quadrado.'), el('p', {}, `Ou abra ${endereco()} e digite:`), el('b', {}, codigo),
      el('button', { onclick: desligar }, 'Jogar sem o celular'), el('a', { class: 'recado', href: '/quem-esta-ai/celular' }, 'Este aparelho é o celular')));
}

// Voz do próprio aparelho.
function falar(texto) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const f = new SpeechSynthesisUtterance(texto), vozes = speechSynthesis.getVoices();
  f.lang = 'pt-BR';
  f.voice = vozes.find((v) => /pt[-_]BR/i.test(v.lang)) ?? vozes.find((v) => /^pt/i.test(v.lang)) ?? null;
  f.rate = 0.9;
  speechSynthesis.speak(f);
}
const CORES = ['#ffc928', '#e23b2e', '#2f7fd0', '#58a942', '#c2519d'];
function festejar(quantos = 26) {
  papeis.replaceChildren(...Array.from({ length: quantos }, (_, i) => {
    const p = document.createElement('i'), s = p.style;
    s.setProperty('--c', CORES[i % CORES.length]);
    s.setProperty('--x', `${Math.random() * 100}%`);
    s.setProperty('--d', `${Math.random() * 160 - 80}px`);
    s.setProperty('--t', `${1.6 + Math.random() * 1.2}s`);
    s.setProperty('--a', `${Math.random() * 0.5}s`);
    return p;
  }));
  setTimeout(() => papeis.replaceChildren(), 3500);
}

const daCasa = async () => (await casa.listar().catch(() => [])).map((f) => ({ ...f, fala: `É ${f.nome}!`, pergunta: 'Quem está aí?', cor: '#c2519d' }));
const doTema = (chave) => TEMAS[chave].figuras.map((f) => ({ ...f, pergunta: TEMAS[chave].pergunta, cor: TEMAS[chave].cor }));

function inicio() {
  window.speechSynthesis?.cancel();
  const cartao = (chave, t) => el('button', { class: 'tema', cor: t.cor, onclick: () => partida(doTema(chave)) }, ...miolo(chave, t));
  const misturado = async () => partida([...Object.keys(TEMAS).flatMap(doTema), ...await daCasa()]);
  mostrar('inicio',
    el('div', { class: 'topo' }, el('a', { class: 'botao redondo', href: '/', 'aria-label': 'Voltar aos jogos', html: ICONES.voltar }), el('button', { class: 'usar', onclick: telaLigar }, 'Controlar pelo celular')),
    el('h1', {}, 'Quem Está Aí?'),
    el('div', { class: 'temas' }, ...Object.entries(TEMAS).map(([c, t]) => cartao(c, t)),
      el('button', { class: 'tema misturado', onclick: misturado }, el('span', {}, 'Tudo misturado')),
      el('button', { class: 'tema misturado', style: 'background:#fff', onclick: telaCasa }, el('span', {}, 'Figuras da casa'))),
    el('button', { class: 'recado', onclick: () => abrirRecado('quem-esta-ai') }, 'Erro ou sugestão'));
  const acoes = { misturado, tema: (chave) => { if (Object.hasOwn(TEMAS, chave)) partida(doTema(chave)); } };
  comandar('inicio', { casa: false }, acoes);
  const { n } = comando.tela;
  daCasa().then((f) => { if (f.length && comando.tela.n === n) comandar('inicio', { casa: true }, { ...acoes, casa: () => partida(f) }); });
}

function partida(figuras) {
  const por = new Map(figuras.map((f) => [f.id, f]));
  let fila = escolher([...por.keys()], registro), n = 0;
  const notas = []; // true ou false por figura já mostrada

  const passos = () => estrelas(notas, fila.length);

  function desenho(f) {
    const caixa = el('div', { class: 'figura' });
    if (f.texto) {
      caixa.append(el('div', { class: 'texto' }, f.texto));
      return caixa;
    }
    const src = f.url ?? imagem(f.imagem);
    caixa.append(f.capa ? el('img', { class: 'sombra', style: 'filter:none;opacity:1', src: f.capa, alt: '' }) : el('img', { class: 'sombra', src, alt: '' }), el('img', { class: 'cor', src, alt: '' }));
    return caixa;
  }

  function perguntar() {
    const f = por.get(fila[n]);
    const figura = desenho(f), palco = el('div', { class: 'palco' },
      el('div', { class: 'livro', html: '<svg width="100%" height="100%" viewBox="0 0 800 160" preserveAspectRatio="none"><path d="M400 40Q220-20 20 20V152H400Z" fill="#fff6e0"/><path d="M400 40Q580-20 780 20V152H400Z" fill="#fdeecb"/><path d="M20 152H780V160H20Z" fill="#c79b52"/><path d="M400 40V152" stroke="#d8c28f" stroke-width="4"/></svg>' }),
      el('div', { class: 'salto' }, figura));
    const fala = el('div', { class: 'fala', 'aria-live': 'polite' }, el('h1', {}, f.pergunta));
    const acoes = el('div', { class: 'acoes' },
      el('button', { class: 'erro', onclick: () => responder(false) }, 'Não acertou'),
      el('button', { class: 'acerto', onclick: () => responder(true) }, 'Acertou'));
    const cola = el('p', { class: 'cola' }, `Para o adulto: ${f.nome}`);
    let progresso = passos();
    tela.style.setProperty('--cor', f.cor);
    mostrar('rodada', el('div', { class: 'topo' }, redondo('voltar', 'Sair da partida', inicio), progresso, redondo('som', 'Falar de novo', () => falar(f.pergunta))), fala, palco, acoes, cola);
    falar(f.pergunta);
    const paraCelular = () => ({ nome: f.nome, texto: f.texto, imagem: f.url ? null : f.imagem, cor: f.cor, notas: [...notas], total: fila.length });
    comandar('pergunta', paraCelular(), { inicio, falar: () => falar(f.pergunta), acertou: () => responder(true), errou: () => responder(false) });

    function responder(certo) {
      notas[n] = certo;
      registro[f.id] = { certo, em: Date.now() };
      gravar('quem-registro', registro);
      if (!certo) fila = repetir(fila, n, f.id);
      if (f.contar) figura.append(el('div', { class: `contar${f.contar.vezes === 1 ? ' uma' : ''}` }, ...Array.from({ length: f.contar.vezes }, () => el('img', { src: imagem(f.contar.imagem), alt: '' }))));
      tela.classList.add('aberta', certo ? 'sim' : 'nao');
      const dizer = () => falar(`${certo ? 'Muito bem! Acertou!' : 'Não foi dessa vez.'} ${f.fala}${f.extra ? ` ${f.extra}.` : ''}`);
      fala.replaceChildren(el('h1', {}, f.nome), el('p', {}, `${certo ? 'Acertou!' : 'Não foi dessa vez.'}${f.extra ? ` ${f.extra}` : ''}`));
      const novos = passos();
      progresso.replaceWith(novos);
      progresso = novos;
      tela.querySelector('.topo button:last-child').replaceWith(redondo('som', 'Falar de novo', dizer));
      cola.textContent = '';
      n += 1;
      const avancar = () => (n < fila.length ? perguntar() : fim());
      comandar('resposta', { ...paraCelular(), certo, extra: f.extra, ultima: n >= fila.length }, { inicio, falar: dizer, seguir: avancar });
      const seguir = el('button', { class: 'seguir', disabled: true, onclick: avancar }, n < fila.length ? 'Próximo' : 'Ver as estrelas');
      acoes.replaceChildren(seguir);
      setTimeout(() => { seguir.disabled = false; seguir.focus({ preventScroll: true }); }, 700); // para o toque duplo não pular a resposta
      dizer();
      if (certo) festejar();
    }
  }

  function fim() {
    const certos = notas.filter(Boolean).length, ultimas = new Map(fila.map((id, i) => [id, notas[i]]));
    const lembrar = [...ultimas].filter(([, certo]) => !certo).map(([id]) => por.get(id));
    const titulo = certos ? 'Muito bem!' : 'Vamos tentar de novo?', denovo = () => partida(figuras);
    comandar('fim', { titulo, notas: [...notas], total: fila.length }, { inicio, denovo });
    mostrar('fim', el('h1', {}, titulo), passos(),
      lembrar.length ? el('section', { class: 'lembrar' }, 'Para lembrar', el('div', {}, ...lembrar.map((f) => el('figure', { cor: f.cor }, f.texto ? el('b', {}, f.texto) : el('img', { src: f.url ?? imagem(f.imagem), alt: '' }), el('figcaption', {}, f.nome))))) : null,
      el('div', { class: 'acoes' }, el('button', { class: 'erro', onclick: inicio }, 'Outro tema'), el('button', { class: 'acerto', onclick: denovo }, 'Jogar de novo')));
    falar(certos ? `Muito bem! Você ganhou ${certos === 1 ? 'uma estrela' : certos === 2 ? 'duas estrelas' : `${certos} estrelas`}!` : 'Vamos tentar de novo?');
    if (certos) festejar(40);
  }
  perguntar();
}

async function telaCasa() {
  comandar('outra', {}, { inicio });
  let guardadas = [];
  const aviso = el('p', { role: 'status' });
  try { guardadas = await casa.listar(); } catch { aviso.textContent = 'Este navegador não deixa guardar figuras. Tente fora da janela anônima.'; }
  let foto = null, pronta = null;
  const nome = el('input', { type: 'text', maxlength: 40, placeholder: 'Ex.: Vovó', autocomplete: 'off', autocapitalize: 'words' });
  const arquivo = el('input', { type: 'file', accept: 'image/*', hidden: true });
  const ajuste = el('input', { type: 'range', min: 4, max: 110, value: 34 });
  const cheia = el('input', { type: 'checkbox' });
  const sombra = el('img', { class: 'sombra', alt: 'Como a criança vai ver' }), cor = el('img', { alt: 'A figura inteira' });
  const linhaAjuste = el('label', {}, 'Ajuste do recorte: mova até a sombra ficar certa', ajuste);
  const provas = el('div', { hidden: true, style: 'display:grid;gap:14px' }, el('div', { class: 'provas' }, el('div', {}, sombra), el('div', {}, cor)), linhaAjuste,
    el('label', { class: 'marcar' }, cheia, 'A foto tem fundo. Esconder com quadradinhos.'),
    el('label', {}, 'Nome', nome),
    el('button', { class: 'acerto', onclick: salvar }, 'Guardar neste aparelho'));

  function preparar() {
    if (!foto) return;
    linhaAjuste.hidden = cheia.checked;
    if (cheia.checked) { pronta = casa.quadradinhos(foto); sombra.className = ''; } else { pronta = casa.recortar(foto, Number(ajuste.value)); sombra.className = 'sombra'; }
    aviso.textContent = pronta ? '' : 'O recorte apagou tudo. Volte um pouco o ajuste.';
    if (!pronta) return;
    sombra.src = pronta.capa ?? pronta.url;
    cor.src = pronta.url;
  }
  arquivo.addEventListener('change', async () => {
    if (!arquivo.files[0]) return;
    try { foto = await casa.lerImagem(arquivo.files[0]); } catch { aviso.textContent = 'Não consegui abrir essa imagem. Tente outra.'; return; }
    cheia.checked = false;
    preparar();
    if (pronta?.resta > 0.93) { cheia.checked = true; preparar(); }
    provas.hidden = false;
    arquivo.value = '';
  });
  ajuste.addEventListener('input', preparar);
  cheia.addEventListener('change', preparar);

  async function salvar(ev) {
    if (!pronta) return;
    if (!nome.value.trim()) { aviso.textContent = 'Escreva o nome.'; nome.focus(); return; }
    ev.target.disabled = true;
    try {
      await casa.guardar({ id: `casa-${Date.now()}`, nome: nome.value.trim(), url: pronta.url, capa: pronta.capa ?? null });
      await telaCasa();
    } catch { aviso.textContent = 'Não consegui guardar. O aparelho pode estar sem espaço.'; ev.target.disabled = false; }
  }

  mostrar('casa',
    el('div', { class: 'topo' }, redondo('voltar', 'Voltar', inicio)),
    el('h1', {}, 'Figuras da casa'),
    guardadas.length ? el('section', {}, el('button', { class: 'seguir', onclick: async () => partida(await daCasa()) }, 'Jogar com elas'),
      el('div', { class: 'guardadas' }, ...guardadas.map((f) => {
        const b = el('button', { onclick: async () => {
          if (!b.classList.contains('certeza')) { b.classList.add('certeza'); b.textContent = 'Tirar mesmo?'; setTimeout(() => { b.classList.remove('certeza'); b.textContent = 'Tirar'; }, 4000); return; }
          await casa.tirar(f.id);
          delete registro[f.id];
          gravar('quem-registro', registro);
          telaCasa();
        } }, 'Tirar');
        return el('div', {}, el('img', { src: f.url, alt: '' }), el('span', {}, f.nome), b);
      }))) : null,
    el('section', {}, el('p', {}, 'Escolha uma imagem ou tire uma foto. Ela vira sombra e fica só neste aparelho. Fica melhor com o fundo liso, de uma cor só.'),
      arquivo, el('button', { class: 'seguir', onclick: () => arquivo.click() }, 'Escolher imagem'), provas, aviso));
}

addEventListener('keydown', (ev) => { // controle da TV
  if (!/^Arrow/.test(ev.key) || ev.target.matches('input')) return;
  const b = [...tela.querySelectorAll('button:not(:disabled), a')].filter((x) => x.offsetParent), i = b.indexOf(document.activeElement);
  b[(i + (/Right|Down/.test(ev.key) ? 1 : -1) + b.length) % b.length]?.focus();
  ev.preventDefault();
});
inicio();
if (ler('quem-sala', null)) ligar().catch(() => {}); // a TV recarregou: o celular continua valendo
