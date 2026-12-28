// Telas do jogo. Tudo roda no aparelho: não há sala, cadastro nem envio de dados.
import { TEMAS } from './figuras.js';
import { escolher, repetir } from './escolha.js';
import * as casa from './casa.js';

const tela = document.querySelector('#tela'), papeis = document.querySelector('#papeis');
const imagem = (id) => new URL(`figuras/${id}.svg`, import.meta.url).href;
const ICONES = {
  voltar: '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg>',
  som: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM17 8.500a5 5 0 0 1 0 7M19.500 6a8.500 8.500 0 0 1 0 12"/></svg>',
};

function el(tag, atributos = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(atributos)) {
    if (k === 'html') e.innerHTML = v; // só ícones daqui de dentro
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'cor') e.style.setProperty('--cor', v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...filhos.filter((f) => f != null));
  return e;
}
const mostrar = (classe, ...filhos) => { tela.className = classe; tela.replaceChildren(...filhos.filter(Boolean)); tela.scrollTop = 0; };
const redondo = (icone, rotulo, onclick) => el('button', { class: 'redondo', 'aria-label': rotulo, html: ICONES[icone], onclick });

// Memória de cada figura, neste aparelho.
const ler = (chave, padrao) => { try { return JSON.parse(localStorage.getItem(chave)) ?? padrao; } catch { return padrao; } };
const gravar = (chave, valor) => { try { localStorage.setItem(chave, JSON.stringify(valor)); } catch { /* sem espaço: segue sem lembrar */ } };
const registro = ler('quem-registro', {});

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
const palmas = new Audio(new URL('../sons/palmas.mp3', import.meta.url).href);
palmas.volume = 0.35;
const CORES = ['#ffc928', '#e23b2e', '#2f7fd0', '#58a942', '#c2519d'];
function festejar(quantos = 26) {
  palmas.currentTime = 0;
  palmas.play().catch(() => { /* aparelho sem som */ });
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

const daCasa = async () => (await casa.listar().catch(() => [])).map((f) => ({ ...f, fala: f.nome, pergunta: 'Quem está aí?', cor: '#c2519d' }));
const doTema = (chave) => TEMAS[chave].figuras.map((f) => ({ ...f, pergunta: TEMAS[chave].pergunta, cor: TEMAS[chave].cor }));

function inicio() {
  window.speechSynthesis?.cancel();
  const cartao = (chave, t) => el('button', { class: 'tema', cor: t.cor, onclick: () => partida(doTema(chave)) },
    t.letra ? el('i', {}, t.letra) : el('img', { src: imagem(t.capa), alt: '' }), el('span', {}, t.nome));
  mostrar('inicio',
    el('div', { class: 'topo' }, el('a', { class: 'botao redondo', href: '/', 'aria-label': 'Voltar aos jogos', html: ICONES.voltar })),
    el('h1', {}, 'Quem Está Aí?'),
    el('div', { class: 'temas' }, ...Object.entries(TEMAS).map(([c, t]) => cartao(c, t)),
      el('button', { class: 'tema misturado', onclick: async () => partida([...Object.keys(TEMAS).flatMap(doTema), ...await daCasa()]) }, el('span', {}, 'Tudo misturado')),
      el('button', { class: 'tema misturado', style: 'background:#fff', onclick: telaCasa }, el('span', {}, 'Figuras da casa'))));
}

function partida(figuras) {
  const por = new Map(figuras.map((f) => [f.id, f]));
  let fila = escolher([...por.keys()], registro), n = 0;
  const notas = []; // true ou false por figura já mostrada

  const passos = () => el('div', { class: 'passos', role: 'img', 'aria-label': `${notas.filter(Boolean).length} acertos` }, ...fila.map((_, i) => el('i', { class: notas[i] === undefined ? '' : notas[i] ? 'sim' : 'nao' })));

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

    function responder(certo) {
      notas[n] = certo;
      registro[f.id] = { certo, em: Date.now() };
      gravar('quem-registro', registro);
      if (!certo) fila = repetir(fila, n, f.id);
      if (f.contar) figura.append(el('div', { class: `contar${f.contar.vezes === 1 ? ' uma' : ''}` }, ...Array.from({ length: f.contar.vezes }, () => el('img', { src: imagem(f.contar.imagem), alt: '' }))));
      tela.classList.add('aberta', certo ? 'sim' : 'nao');
      const frase = `É ${f.fala}!`;
      const dizer = () => falar(`${certo ? 'Muito bem! Acertou!' : 'Não foi dessa vez.'} ${frase}${f.extra ? ` ${f.extra}.` : ''}`);
      fala.replaceChildren(el('h1', {}, f.nome), el('p', {}, `${certo ? 'Acertou!' : 'Não foi dessa vez.'}${f.extra ? ` ${f.extra}` : ''}`));
      const novos = passos();
      progresso.replaceWith(novos);
      progresso = novos;
      tela.querySelector('.topo button:last-child').replaceWith(redondo('som', 'Falar de novo', dizer));
      cola.textContent = '';
      n += 1;
      const seguir = el('button', { class: 'seguir', disabled: true, onclick: () => (n < fila.length ? perguntar() : fim()) }, n < fila.length ? 'Próximo' : 'Ver as estrelas');
      acoes.replaceChildren(seguir);
      setTimeout(() => { seguir.disabled = false; seguir.focus({ preventScroll: true }); }, 700); // para o toque duplo não pular a resposta
      dizer();
      if (certo) festejar();
    }
  }

  function fim() {
    const certos = notas.filter(Boolean).length, ultimas = new Map(fila.map((id, i) => [id, notas[i]]));
    const lembrar = [...ultimas].filter(([, certo]) => !certo).map(([id]) => por.get(id));
    mostrar('fim', el('h1', {}, certos ? 'Muito bem!' : 'Vamos tentar de novo?'), passos(),
      lembrar.length ? el('section', { class: 'lembrar' }, 'Para lembrar', el('div', {}, ...lembrar.map((f) => el('figure', { cor: f.cor }, f.texto ? el('b', {}, f.texto) : el('img', { src: f.url ?? imagem(f.imagem), alt: '' }), el('figcaption', {}, f.nome))))) : null,
      el('div', { class: 'acoes' }, el('button', { class: 'erro', onclick: inicio }, 'Outro tema'), el('button', { class: 'acerto', onclick: () => partida(figuras) }, 'Jogar de novo')));
    falar(certos ? `Muito bem! Você ganhou ${certos === 1 ? 'uma estrela' : certos === 2 ? 'duas estrelas' : `${certos} estrelas`}!` : 'Vamos tentar de novo?');
    if (certos) festejar(40);
  }
  perguntar();
}

async function telaCasa() {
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
