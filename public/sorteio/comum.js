// Peças usadas pela TV e pelo celular.
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ESCAPES[c]);
export const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Do toque em Sortear até o nome aparecer na TV. O celular espera o mesmo tempo, para não contar antes.
export const SUSPENSE = 3700;

// Cenário da época: 'ano-novo' ou '' (o amarelo de sempre). As cores ficam no fim de estilo.css.
export const TEMA = 'ano-novo';

export const nomeDe = (e, id) => e.nomes.find((n) => n.id === id)?.nome ?? '';
export const noBalde = (e) => e.nomes.filter((n) => !e.saiu.includes(n.id));
export const acabou = (e) => e.nomes.length > 0 && e.saiu.length === e.nomes.length;
// Saiu mais um nome enquanto esta tela olhava.
export const saiuAgora = (antes, e) => Boolean(antes) && e.saiu.length > antes.saiu.length;

export function guardar(chave, valor) { try { localStorage.setItem(chave, valor); } catch { /* modo privado */ } }
export function ler(chave) { try { return localStorage.getItem(chave); } catch { return null; } }

let trava = null;
export async function manterAcesa() {
  if (trava || !navigator.wakeLock || document.visibilityState !== 'visible') return;
  try {
    trava = await navigator.wakeLock.request('screen');
    trava.addEventListener('release', () => { trava = null; });
  } catch { trava = null; }
}
