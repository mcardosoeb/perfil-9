// Os personagens são os do CARDOSO 9 (public/js/animais.js), recortados como adesivos para a oficina de cartazes.
import { ANIMAIS, animal } from '../../js/animais.js';

export const PERSONAGENS = Object.fromEntries(Object.entries(ANIMAIS).map(([cor, a]) => [cor, a.nome]));
const RISCOS = 'M-24 -56l-6 -6M24 -56l6 -6M-29 -44h-5M29 -44h5';

// O desenho entra duas vezes por baixo, só em traço grosso: a borda branca e o contorno preto (css: .borda e .contorno).
export function personagem({ cor, time = 0 }, humor = 'normal') {
  const silhueta = ANIMAIS[cor].arte(), base = `<ellipse class="chao" cy="0" rx="23" ry="8" fill="var(--time${time})"/>`;
  return `<svg class="personagem ${humor}" viewBox="-36 -70 72 82" aria-hidden="true">${base}<g class="pose"><g class="borda">${silhueta}</g><g class="contorno">${silhueta}</g>${animal(cor)}</g>${humor === 'feliz' ? `<path class="riscos" d="${RISCOS}"/>` : ''}</svg>`;
}
