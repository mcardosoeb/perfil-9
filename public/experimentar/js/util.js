// Peças comuns das telas dos jogos de /experimentar e dos que saíram de lá.
import { miniatura } from '/js/animais.js';

export const CHAVE = 'experimentar.';
export const guardar = (nome, valor) => { try { localStorage.setItem(CHAVE + nome, JSON.stringify(valor)); } catch { /* sem armazenamento: segue sem lembrar */ } };
export const lembrar = (nome, padrao = null) => { try { return JSON.parse(localStorage.getItem(CHAVE + nome)) ?? padrao; } catch { return padrao; } };

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const figura = (nome, classe = '') => `<img class="fig ${classe}" src="/experimentar/figuras/${nome}.svg" alt="" draggable="false">`;
export const bicho = (cor, classe = '') => miniatura(cor, classe);
// Redesenha só quando o conteúdo mudou, para não repetir as entradas nem perder o toque.
const desenhado = new WeakMap();
export function pintar(no, html) {
  if (!no || desenhado.get(no) === html) return false;
  desenhado.set(no, html);
  no.innerHTML = html;
  return true;
}
export const acao = (a) => `data-a="${esc(JSON.stringify(a))}"`;
export const plural = (n, um, muitos) => `${n} ${n === 1 ? um : muitos}`;
export const baralhar = (lista) => { const l = [...lista]; for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; } return l; };
export const um = (lista) => lista[Math.floor(Math.random() * lista.length)];

let espera = 0;
export function avisar(texto) {
  const no = document.querySelector('#aviso');
  no.textContent = texto;
  no.classList.add('mostra');
  clearTimeout(espera);
  espera = setTimeout(() => no.classList.remove('mostra'), 3200);
}
export const vibrar = (p) => { try { navigator.vibrate?.(p); } catch { /* aparelho sem vibração */ } };

// Tela sempre acesa durante o jogo, onde o navegador deixa.
let trava = null;
export async function manterAcesa() {
  try { trava ??= await navigator.wakeLock.request('screen'); trava.addEventListener('release', () => { trava = null; }); } catch { /* sem esse recurso */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && trava === null) manterAcesa(); });

export const topo = (jogo) => `<header class="topo"><a href="${jogo.pronto ? '/' : '/experimentar'}" class="volta"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>${jogo.pronto ? 'Todos os jogos' : 'Jogos em teste'}</a><button type="button" class="recado">Erro ou sugestão</button></header>`;
