// Peças comuns à tela do jogo e ao celular que comanda.
export const imagem = (id) => new URL(`figuras/${id}.svg`, import.meta.url).href;
export const ICONES = {
  voltar: '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg>',
  som: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM17 8.500a5 5 0 0 1 0 7M19.500 6a8.500 8.500 0 0 1 0 12"/></svg>',
};
export function el(tag, atributos = {}, ...filhos) {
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
export const redondo = (icone, rotulo, onclick) => el('button', { class: 'redondo', 'aria-label': rotulo, html: ICONES[icone], onclick });
export const estrelas = (notas, total) => el('div', { class: 'passos', role: 'img', 'aria-label': `${notas.filter(Boolean).length} acertos` }, ...Array.from({ length: total }, (_, i) => el('i', { class: notas[i] === undefined ? '' : notas[i] ? 'sim' : 'nao' })));
export const miolo = (chave, t) => [t.letra ? el('i', {}, t.letra) : el('img', { src: imagem(t.capa), alt: '' }), el('span', {}, t.nome)];
