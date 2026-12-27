// Peças usadas por todas as telas.
export const CATEGORIAS = { gente: 'Gente', lugar: 'Lugar', objeto: 'Objeto', natureza: 'Natureza', sabor: 'Sabor' };
export const CORES = {
  vermelho: '#d8322a', azul: '#1f74c9', amarelo: '#ffc72c', verde: '#35a853',
  roxo: '#8447b8', laranja: '#f07818', branco: '#f4f4f0', rosa: '#ee6fa5',
};
export const ESPECIAIS = {
  posto: { nome: 'Posto', regra: 'mais 3 casas' },
  buraco: { nome: 'Buraco', regra: 'volta 2 casas' },
  farol: { nome: 'Farol', regra: 'ganha 1 farol' },
  carona: { nome: 'Carona', regra: 'quem está mais atrás anda 3' },
};

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ESCAPES[c]);
export const casas = (n) => `${n} ${n === 1 ? 'casa' : 'casas'}`;

const traco = (d) => `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const ICONES = {
  tema: traco('M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z'),
  som: traco('M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11'),
  mudo: traco('M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM16 9.5l5 5M21 9.5l-5 5'),
  cheia: traco('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'),
  menu: traco('M4 7h16M4 12h16M4 17h16'),
  celular: traco('M7.5 3h9v18h-9ZM11 18h2'),
  subir: traco('M12 19V5M6 11l6-6 6 6'),
  tirar: traco('M6 6l12 12M18 6L6 18'),
  desfazer: traco('M9 6L4 11l5 5M4 11h10a5.5 5.5 0 0 1 0 8h-3'),
  voltar: traco('M14 6l-6 6 6 6'),
};

// Carro visto de cima, apontando para a direita, centrado em 0,0.
export function carro(cor, letra = '') {
  const c = CORES[cor];
  const escuro = ['amarelo', 'branco'].includes(cor) ? '#23262b' : '#fff';
  return `<g class="carro-corpo"><rect x="-21" y="-11.5" width="42" height="23" rx="7.5" fill="${c}" stroke="#16181b" stroke-width="1.6"/>
    <path d="M9 -8.5q5 8.5 0 17l-4.5-1.5v-14Z" fill="#23303a"/><path d="M-16 -7.5q-2.5 7.5 0 15l3.5-1.5v-12Z" fill="#23303a"/>
    <rect x="17" y="-9" width="3.5" height="4.5" rx="1.5" fill="#fff6cf"/><rect x="17" y="4.5" width="3.5" height="4.5" rx="1.5" fill="#fff6cf"/></g>
    <text class="carro-letra" text-anchor="middle" x="-4" y="4.8" font-size="13" font-weight="900" fill="${escuro}">${esc(letra)}</text>`;
}
export const carrinho = (j) => `<svg class="carrinho" viewBox="-23 -14 46 28" aria-hidden="true">${carro(j.cor, j.nome[0]?.toUpperCase())}</svg>`;

let sumir;
export function avisar(texto) {
  const a = document.getElementById('aviso');
  a.textContent = texto;
  a.classList.add('visivel');
  clearTimeout(sumir);
  sumir = setTimeout(() => a.classList.remove('visivel'), 3500);
}

const janela = document.getElementById('janela');
janela.addEventListener('click', (ev) => { if (ev.target === janela || ev.target.closest('[data-fechar]')) janela.close(); });
export function abrirJanela(titulo, html, aoClicar) {
  janela.innerHTML = `<div class="janela-corpo"><header><h2>${titulo}</h2><button class="redondo" data-fechar aria-label="Fechar">${ICONES.tirar}</button></header>${html}</div>`;
  janela.onclick = (ev) => {
    const b = ev.target.closest('[data-j]');
    if (b) { janela.close(); aoClicar?.(b.dataset.j, b); }
  };
  if (!janela.open) janela.showModal();
}
export const confirmar = (titulo, texto, botao, fazer) =>
  abrirJanela(titulo, `<p>${texto}</p><div class="fila"><button class="botao vazado" data-fechar>Cancelar</button><button class="botao" data-j="sim">${botao}</button></div>`, fazer);

export function guardar(chave, valor) { try { valor === null ? localStorage.removeItem(chave) : localStorage.setItem(chave, valor); } catch { /* modo privado */ } }
export function ler(chave) { try { return localStorage.getItem(chave); } catch { return null; } }

export function trocarTema() {
  const novo = document.documentElement.dataset.tema === 'noite' ? 'dia' : 'noite';
  document.documentElement.dataset.tema = novo;
  guardar('tema', novo);
}

// Tela acesa enquanto a partida está aberta.
let trava = null;
export async function manterAcesa() {
  if (trava || !navigator.wakeLock || document.visibilityState !== 'visible') return;
  try {
    trava = await navigator.wakeLock.request('screen');
    trava.addEventListener('release', () => { trava = null; });
  } catch { trava = null; }
}

// Redesenha sem perder o que estava sendo digitado.
export function desenhar(el, html) {
  if (el.ultimoHtml === html) return;
  const campo = el.querySelector('input[data-manter]');
  const antes = campo && { valor: campo.value, foco: document.activeElement === campo, i: campo.selectionStart };
  const rolagem = el.scrollTop;
  el.innerHTML = html;
  el.ultimoHtml = html;
  el.scrollTop = rolagem;
  const novo = el.querySelector('input[data-manter]');
  if (antes && novo) {
    novo.value = antes.valor;
    if (antes.foco) { novo.focus(); novo.setSelectionRange(antes.i, antes.i); }
  }
}

// Cadastro de jogadores: igual no tabuleiro e no celular.
export function cadastro(e) {
  const usadas = e.jogadores.map((j) => j.cor);
  return `<section class="cadastro"><h2>Jogadores</h2>
    <form data-form="jogador" class="fila"><input data-manter name="nome" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="done" placeholder="Nome" aria-label="Nome do jogador" ${e.jogadores.length >= 8 ? 'disabled' : ''}>
    <button class="botao" ${e.jogadores.length >= 8 ? 'disabled' : ''}>Adicionar</button></form>
    <div class="cores" role="radiogroup" aria-label="Cor do carro">${Object.entries(CORES).map(([n, c]) =>
      `<label class="cor" style="--c:${c}"><input type="radio" name="cor" value="${n}" ${usadas.includes(n) ? 'disabled' : ''}><span></span><i class="so-leitor">${n}</i></label>`).join('')}</div>
    <ol class="lista-jogadores">${e.jogadores.map((j, i) => `<li>${carrinho(j)}<b>${esc(j.nome)}</b>
      ${i ? `<button class="redondo" data-a="subirJogador" data-id="${j.id}" aria-label="Subir ${esc(j.nome)}">${ICONES.subir}</button>` : ''}
      <button class="redondo" data-a="removerJogador" data-id="${j.id}" aria-label="Tirar ${esc(j.nome)}">${ICONES.tirar}</button></li>`).join('')}</ol>
    ${e.jogadores.length < 2 ? '<p class="fraco">Cadastre de 2 a 8 jogadores, na ordem em que estão sentados.</p>' : ''}
    <h3>Tamanho da estrada</h3>
    <div class="segmentos">${[[30, 'Curta'], [45, 'Média'], [60, 'Longa']].map(([n, t]) => `<button data-a="configurar" data-casas="${n}" aria-pressed="${e.config.casas === n}">${t}<small>${n} casas</small></button>`).join('')}</div>
    <button class="botao grande" data-a="iniciar" ${e.jogadores.length < 2 ? 'disabled' : ''}>Começar partida</button></section>`;
}

export const jogador = (e, id) => e.jogadores.find((j) => j.id === id);

export function resumo(e) {
  const r = e.resultado;
  const linhas = r.movimentos.map((m) => {
    const j = jogador(e, m.id);
    const extra = m.evento ? `<small>${ESPECIAIS[m.evento].nome}: ${ESPECIAIS[m.evento].regra}</small>` : '';
    const porque = { acertou: 'acertou', leitor: 'leu a carta', ninguem: 'ninguém acertou', carona: 'pegou carona' }[m.motivo];
    return `<li>${carrinho(j)}<span><b>${esc(j.nome)}</b> ${porque}${extra}</span><strong>+${m.passos}</strong></li>`;
  });
  return `<ul class="resumo">${linhas.join('')}</ul>`;
}
