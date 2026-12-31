// O celular do adulto: mostra a resposta e comanda a TV. As regras e a memória da criança ficam na TV.
import { TEMAS } from './figuras.js';
import { ligarCelular } from './conexao.js';
import { el, estrelas, imagem, miolo, redondo } from './ui.js';

const tela = document.querySelector('#tela');
let sala, codigo, ultima = null;
const mostrar = (classe, ...filhos) => { tela.className = `controle ${classe}`; tela.replaceChildren(...filhos.filter(Boolean)); tela.scrollTop = 0; };
const aviso = el('p', { class: 'aviso', role: 'status', hidden: true });
document.body.append(aviso);
const avisar = (texto) => { aviso.textContent = texto; aviso.hidden = !texto; };

function pedirCodigo(erro = '') {
  avisar('');
  ultima = null;
  const campo = el('input', { type: 'text', maxlength: 4, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': 'Código da TV' });
  const recado = el('p', { role: 'alert' }, erro);
  campo.addEventListener('input', () => { campo.value = campo.value.toUpperCase().replace(/[^A-Z]/g, ''); });
  mostrar('codigo',
    el('div', { class: 'topo' }, el('a', { class: 'botao redondo', href: '/quem-esta-ai', 'aria-label': 'Voltar', html: '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg>' })),
    el('form', { onsubmit: (ev) => { ev.preventDefault(); if (campo.value.length === 4) entrar(campo.value); else recado.textContent = 'O código tem 4 letras.'; } },
      el('h1', {}, 'Código da TV'), el('p', {}, 'Na TV, abra o Quem Está Aí? e escolha Controlar pelo celular. O código aparece lá.'),
      campo, recado, el('button', { class: 'acerto' }, 'Ligar à TV')));
}

async function entrar(pedido) {
  codigo = pedido;
  try {
    sala = await ligarCelular(codigo, { aoMudar, aoCair: () => avisar('Sem conexão. Tentando de novo…'), aoPerder: () => pedirCodigo('A TV saiu do jogo. Confira o código que aparece nela.') });
    history.replaceState(null, '', `?sala=${codigo}`);
  } catch (e) { pedirCodigo(e.status ? e.message : 'Sem internet. Tente de novo.'); }
}

function aoMudar({ tv, tela: t }) {
  avisar(!tv ? 'A TV saiu do jogo. Abra o jogo nela de novo.' : t ? '' : 'A TV parou de usar o celular.');
  if (!t) { if (!ultima) mostrar('espera', el('h1', {}, 'Esperando a TV')); return; }
  if (t.n === ultima?.n) return; // a mesma tela: não refaz o botão debaixo do dedo
  ultima = t;
  desenhar(t);
}

const agir = (tipo, valor) => async () => {
  navigator.vibrate?.(15);
  try { await sala.agir(tipo, valor, ultima.n); } catch (e) { avisar(e.status ? e.message : 'Sem internet. Tente de novo.'); }
};
const botao = (classe, texto, tipo) => el('button', { class: classe, onclick: agir(tipo) }, texto);
const topo = (t) => el('div', { class: 'topo' }, redondo('voltar', 'Sair da partida', agir('inicio')), estrelas(t.notas, t.total), redondo('som', 'Falar de novo na TV', agir('falar')));
const ficha = (t, ...linhas) => el('section', { class: 'ficha', cor: t.cor }, t.texto ? el('b', {}, t.texto) : t.imagem ? el('img', { src: imagem(t.imagem), alt: '' }) : null, ...linhas);

function desenhar(t) {
  if (t.tipo === 'inicio') {
    return mostrar('inicio', el('h1', {}, 'Escolha o tema'),
      el('div', { class: 'temas' }, ...Object.entries(TEMAS).map(([c, tema]) => el('button', { class: 'tema', cor: tema.cor, onclick: agir('tema', c) }, ...miolo(c, tema))),
        el('button', { class: 'tema misturado', onclick: agir('misturado') }, el('span', {}, 'Tudo misturado')),
        t.casa ? el('button', { class: 'tema misturado', style: 'background:#fff', onclick: agir('casa') }, el('span', {}, 'Figuras da casa')) : null));
  }
  if (t.tipo === 'pergunta') {
    return mostrar('pergunta', topo(t), ficha(t, el('p', {}, 'Resposta, só neste celular'), el('h1', {}, t.nome)),
      el('div', { class: 'acoes' }, botao('erro', 'Não acertou', 'errou'), botao('acerto', 'Acertou', 'acertou')));
  }
  if (t.tipo === 'resposta') {
    const seguir = botao('seguir', t.ultima ? 'Ver as estrelas' : 'Próximo', 'seguir');
    seguir.disabled = true;
    setTimeout(() => { seguir.disabled = false; }, 700); // para o toque duplo não pular a resposta
    return mostrar('resposta', topo(t), ficha(t, el('p', {}, t.certo ? 'Acertou!' : 'Não foi dessa vez.'), el('h1', {}, t.nome), t.extra ? el('p', {}, t.extra) : null), el('div', { class: 'acoes' }, seguir));
  }
  if (t.tipo === 'fim') {
    return mostrar('fim', el('h1', {}, t.titulo), estrelas(t.notas, t.total), el('div', { class: 'acoes' }, botao('erro', 'Outro tema', 'inicio'), botao('acerto', 'Jogar de novo', 'denovo')));
  }
  mostrar('espera', el('h1', {}, 'A TV está em outra tela'), el('div', { class: 'acoes' }, botao('seguir', 'Ir para os temas', 'inicio')));
}

// A tela do celular não apaga no meio da partida.
let trava;
const acordado = async () => { if (document.visibilityState === 'visible') try { trava = await navigator.wakeLock?.request('screen'); } catch { /* sem suporte */ } };
document.addEventListener('visibilitychange', acordado);
document.addEventListener('click', () => { if (!trava || trava.released) acordado(); });

const pedida = new URLSearchParams(location.search).get('sala')?.toUpperCase();
if (/^[A-Z]{4}$/.test(pedida)) { mostrar('espera', el('h1', {}, 'Ligando à TV')); entrar(pedida); } else pedirCodigo();
