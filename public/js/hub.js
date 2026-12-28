// Escolha do jogo: um por vez, e a página muda de cor com ele.
const lista = document.querySelector('ul'), itens = [...lista.children], setas = [...document.querySelectorAll('[data-passo]')];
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
  const p = { ArrowLeft: -1, ArrowRight: 1 }[ev.key];
  if (p) { ev.preventDefault(); passo(p); }
});
acompanhar();

// Quem abre o site no próprio celular não tem como apontar a câmera para o QR code: copia o código e cola no banco.
const pix = document.querySelector('[data-pix]'), rotulo = pix.textContent;
pix.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(pix.dataset.pix);
    pix.textContent = 'Código copiado';
  } catch { pix.textContent = 'Não copiou. Use o QR code'; }
  setTimeout(() => { pix.textContent = rotulo; }, 2500);
});
