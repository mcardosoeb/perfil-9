// Escolha do jogo: um por vez, e a página muda de cor com ele.
import { jaJogou } from './jogou.js';
import { abrirRecado } from './recado.js';

const lista = document.querySelector('ul'), itens = [...lista.children], setas = [...document.querySelectorAll('[data-passo]')];
const janela = document.querySelector('dialog');
let atual = -1;

function marcar(n) {
  if (n === atual) return;
  atual = n;
  const { cor, tinta } = itens[n].dataset;
  itens.forEach((li, i) => li.classList.toggle('atual', i === n));
  document.body.style.setProperty('--cor', cor);
  document.body.style.setProperty('--tinta', tinta);
  document.querySelector('meta[name=theme-color]').content = cor;
  for (const s of setas) s.disabled = !itens[n + Number(s.dataset.passo)];
}

function passo(p) {
  const alvo = itens[atual + p];
  if (!alvo) return;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  lista.scrollTo({ left: alvo.offsetLeft - (lista.clientWidth - alvo.offsetWidth) / 2, behavior: calmo ? 'auto' : 'smooth' });
}

function acompanhar() {
  const meio = lista.scrollLeft + lista.clientWidth / 2;
  marcar(Math.max(0, itens.findIndex((li) => meio < li.offsetLeft + li.offsetWidth)));
}

lista.addEventListener('scroll', acompanhar, { passive: true });
document.querySelector('nav').hidden = itens.length < 2;
for (const s of setas) s.addEventListener('click', () => passo(Number(s.dataset.passo)));
addEventListener('keydown', (ev) => {
  if (janela.open) return;
  const p = { ArrowLeft: -1, ArrowRight: 1 }[ev.key];
  if (p) { ev.preventDefault(); passo(p); }
});
acompanhar();

// Apoio por Pix: só o QR code pequeno no canto (ou o link, no celular), e só para quem já jogou. A janela abre apenas quando a pessoa toca nele.
const PEDIR_APOIO = false; // pausado pelo dono em 2026-12-28; só ele manda voltar (true)
const mostrarAjuda = () => { document.querySelector('.ajuda').hidden = !PEDIR_APOIO || !jaJogou(); };
document.querySelector('.ajuda').addEventListener('click', () => janela.showModal());
document.querySelector('.fechar').addEventListener('click', () => janela.close());
janela.addEventListener('click', (ev) => { if (ev.target === janela) janela.close(); });
mostrarAjuda();
addEventListener('pageshow', (ev) => { if (ev.persisted) mostrarAjuda(); }); // voltou do jogo pelo botão do navegador

// Quem abre o site no próprio celular não tem como apontar a câmera para o QR code: copia o código e cola no banco.
const pix = document.querySelector('[data-pix]'), rotulo = pix.textContent;
pix.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(atob(pix.dataset.pix));
    pix.textContent = 'Código copiado';
  } catch { pix.textContent = 'Não copiou. Use o QR code'; }
  setTimeout(() => { pix.textContent = rotulo; }, 2500);
});

// Tarja de quem ajudou. A lista se repete até passar da largura da tela, para a volta não deixar buraco.
const MOSTRAR_TARJA = false; // escondida pelo dono em 2026-12-28, junto com o pedido de Pix; só ele manda voltar (true)
const VELOCIDADE = 28; // pontos por segundo; eram 70, e ele pediu mais devagar
function mostrarTarja(nomes) {
  if (!MOSTRAR_TARJA || !nomes.length) return;
  const tarja = document.querySelector('.tarja'), fita = tarja.querySelector('.fita');
  const lista = () => nomes.map(({ nome, dia }) => {
    const item = document.createElement('span'), quem = document.createElement('em'), [, mes, d] = dia.split('-');
    quem.textContent = nome;
    item.append(quem, ` contribuiu em ${d}/${mes}`);
    return item;
  });
  document.body.classList.add('com-tarja');
  tarja.hidden = false;
  fita.append(...lista());
  const vezes = Math.ceil(Math.max(screen.width, innerWidth) / fita.offsetWidth);
  for (let i = 1; i < vezes * 2; i++) for (const item of lista()) { item.ariaHidden = 'true'; fita.append(item); }
  fita.style.setProperty('--tempo', `${fita.offsetWidth / 2 / VELOCIDADE}s`);
}

// Entrada da Central, só para o dono: segurar 2 segundos na assinatura. Quem achar por acaso para na senha.
const assinatura = document.querySelector('.assinatura');
let segurando = 0;
assinatura.addEventListener('pointerdown', () => { clearTimeout(segurando); segurando = setTimeout(() => { location.href = '/central'; }, 2000); });
for (const tipo of ['pointerup', 'pointerleave', 'pointercancel']) assinatura.addEventListener(tipo, () => clearTimeout(segurando));
assinatura.addEventListener('contextmenu', (ev) => ev.preventDefault());

// `novos` só vem no aparelho em que o dono entrou com a senha.
function mostrarCentral(novos) {
  const atalho = document.querySelector('.central');
  atalho.hidden = novos === undefined;
  atalho.textContent = 'Central';
  if (!novos) return;
  const numero = document.createElement('i');
  numero.textContent = novos;
  atalho.append(numero);
  atalho.setAttribute('aria-label', `Central: ${novos} ${novos === 1 ? 'recado novo' : 'recados novos'}`);
}
const buscar = async () => { const r = await fetch('/api/apoio'); if (!r.ok) throw new Error('sem resposta'); return r.json(); };
buscar().then(async ({ nomes, novos }) => {
  mostrarCentral(novos);
  await document.fonts.ready;
  mostrarTarja(nomes);
}).catch(() => { /* sem a tarja, o resto da página segue igual */ });
document.addEventListener('visibilitychange', () => { // o dono volta ao aplicativo: confere se chegou recado
  if (!document.hidden && !document.querySelector('.central').hidden) buscar().then(({ novos }) => mostrarCentral(novos)).catch(() => { /* fica o número de antes */ });
});
document.querySelector('.recado').addEventListener('click', () => abrirRecado('site'));
