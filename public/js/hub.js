// Escolha do jogo: um por vez, e a página muda de cor com ele.
import { jaJogou } from './jogou.js';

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
const mostrarAjuda = () => { document.querySelector('.ajuda').hidden = !jaJogou(); };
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
const PONTOS = ['#d62839', '#0b6478', '#1d5fd1', '#2c7a3a', '#8a3fb0'], VELOCIDADE = 70; // pontos por segundo
async function mostrarTarja() {
  const r = await fetch('/api/apoio');
  if (!r.ok) return;
  const { nomes } = await r.json();
  if (!nomes.length) return;
  const tarja = document.querySelector('.tarja'), fita = tarja.querySelector('.fita');
  const lista = () => nomes.map(({ nome, dia }, i) => {
    const item = document.createElement('span'), quem = document.createElement('em'), [, mes, d] = dia.split('-');
    quem.textContent = nome;
    item.append(quem, ` contribuiu em ${d}/${mes}`);
    item.style.setProperty('--ponto', PONTOS[i % PONTOS.length]);
    return item;
  });
  document.body.classList.add('com-tarja');
  tarja.hidden = false;
  fita.append(...lista());
  await document.fonts.ready;
  const vezes = Math.ceil(Math.max(screen.width, innerWidth) / fita.offsetWidth);
  for (let i = 1; i < vezes * 2; i++) for (const item of lista()) { item.ariaHidden = 'true'; fita.append(item); }
  fita.style.setProperty('--tempo', `${fita.offsetWidth / 2 / VELOCIDADE}s`);
}
mostrarTarja().catch(() => { /* sem a tarja, o resto da página segue igual */ });
