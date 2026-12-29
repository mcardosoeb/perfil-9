// A batata explode em uma hora que ninguém sabe. Quem está com ela perde uma vida.
import { tocar } from '../js/som.js';
import { baralhar, esc, figura, um, vibrar } from '../js/util.js';

export const SONS = ['tique', 'trovao', 'cesto', 'palmas'];
const VIDAS = 3;
const TEMAS = ['Frutas', 'Bichos com quatro patas', 'Coisas que têm na cozinha', 'Cidades do Paraná', 'Coisas que são redondas', 'Marcas de carro', 'Coisas geladas', 'Nomes de mulher com A', 'Coisas que fazem barulho', 'Sabores de sorvete', 'Coisas da praia', 'Times de futebol', 'Coisas verdes', 'Peças de roupa', 'Coisas da escola', 'Doces de festa', 'Coisas que voam', 'Profissões', 'Partes do corpo', 'Coisas que têm no banheiro',
  'Sabores de pizza', 'Coisas que dão medo', 'Instrumentos de música', 'Coisas de festa junina', 'Verduras e legumes', 'Bichos do rio e do mar', 'Países', 'Coisas que têm rodas', 'Nomes de homem com J', 'Coisas do Natal', 'Ferramentas', 'Flores e árvores', 'Coisas moles', 'Personagens de desenho', 'Coisas que cabem no bolso', 'Cidades de Santa Catarina'];
const batata = (calor) => `<svg class="tuberculo" viewBox="0 0 300 240" aria-hidden="true"><path d="M40 130Q30 50 110 34 170 14 226 48 286 84 266 150 246 218 160 216 60 220 40 130Z" fill="#c98b45"/><path d="M40 130Q30 50 110 34 170 14 226 48 286 84 266 150 246 218 160 216 60 220 40 130Z" fill="#e2260f" opacity="${calor}"/><g fill="#8a5a24"><ellipse cx="86" cy="86" rx="9" ry="5"/><ellipse cx="214" cy="174" rx="10" ry="5"/><ellipse cx="226" cy="92" rx="7" ry="4"/><ellipse cx="96" cy="178" rx="7" ry="4"/></g><g fill="#fff"><ellipse cx="124" cy="112" rx="21" ry="25"/><ellipse cx="180" cy="112" rx="21" ry="25"/></g><g fill="#22160a"><circle cx="128" cy="116" r="10"/><circle cx="176" cy="116" r="10"/></g><path d="M122 162Q152 ${150 - calor * 30} 182 162Q152 ${186 + calor * 14} 122 162Z" fill="#22160a"/><path d="M98 78L140 88M206 78L164 88" stroke="#22160a" stroke-width="8"/></svg>`;

export function jogar(no, { nomes, sair }) {
  const vidas = Object.fromEntries(nomes.map((n) => [n, VIDAS]));
  let temas = baralhar(TEMAS), vez = Math.floor(Math.random() * nomes.length), fim = 0, inicio = 0, dura = 0, batida = 0;
  const vivos = () => nomes.filter((n) => vidas[n] > 0);
  const proximo = (i) => { do i = (i + 1) % nomes.length; while (!vidas[nomes[i]]); return i; };
  const coracoes = () => `<ul class="vidas">${nomes.map((n) => `<li class="${vidas[n] ? '' : 'saiu'}"><b>${esc(n)}</b><span>${Array.from({ length: VIDAS }, (_, i) => figura(i < vidas[n] ? 'red-heart' : 'black-heart')).join('')}</span></li>`).join('')}</ul>`;
  const tela = (html) => { no.innerHTML = html; };

  function preparar() {
    if (!temas.length) temas = baralhar(TEMAS);
    const tema = temas.pop();
    tela(`<p>O tema é</p><h1>${tema}</h1><p><b>${esc(nomes[vez])}</b> começa. Diga uma palavra e toque na batata para passar.</p><button type="button" class="grande vai">Acender a batata</button><button type="button" class="grande claro outro">Outro tema</button>${coracoes()}`);
    no.querySelector('.outro').addEventListener('click', preparar);
    no.querySelector('.vai').addEventListener('click', () => acender(tema));
  }
  function acender(tema) {
    dura = 14 + Math.random() * 28; inicio = performance.now();
    tela(`<p class="tema-vivo">${tema}</p><button type="button" class="batata" aria-label="Passar a batata"></button><h1 class="com-quem"></h1><p>Disse a palavra? Toque na batata e passe o aparelho.</p>`);
    const b = no.querySelector('.batata'), quem = no.querySelector('.com-quem');
    let mostrado = -1;
    const passar = () => { quem.textContent = nomes[vez]; quem.animate?.([{ transform: 'translateX(70vw)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' }); };
    passar();
    b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); vez = proximo(vez); tocar('cesto'); vibrar(25); passar(); });
    b.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.repeat) { vez = proximo(vez); tocar('cesto'); passar(); } });
    // O calor sobe com o tempo, mas só até um ponto que não entrega a hora.
    const bater = () => {
      const passou = (performance.now() - inicio) / 1000, calor = Math.min(0.75, passou / 40), nivel = Math.round(calor * 8);
      if (nivel !== mostrado) { mostrado = nivel; b.innerHTML = batata(calor); b.style.setProperty('--pressa', `${0.5 - calor * 0.4}s`); }
      tocar('tique', { volume: 0.8 });
      batida = setTimeout(bater, 620 - calor * 420);
    };
    bater();
    fim = setTimeout(() => explodir(), dura * 1000);
  }
  function explodir() {
    clearTimeout(batida);
    const nome = nomes[vez];
    vidas[nome] -= 1;
    tocar('trovao'); vibrar([300, 80, 300]);
    const sobrou = vivos();
    tela(`<div class="bum">${figura('collision')}</div><h1>${esc(nome)}</h1><p>${vidas[nome] ? 'Perdeu uma vida.' : 'Saiu do jogo.'}</p>${sobrou.length === 1 ? `<h2>${esc(sobrou[0])} venceu!</h2><button type="button" class="grande chega">Terminar</button>` : '<button type="button" class="grande segue">Próxima batata</button>'}${coracoes()}`);
    if (sobrou.length === 1) setTimeout(() => tocar('palmas'), 900);
    else if (!vidas[nome]) vez = proximo(vez);
    no.querySelector('.segue')?.addEventListener('click', preparar);
    no.querySelector('.chega')?.addEventListener('click', sair);
  }
  preparar();
  return () => { clearTimeout(fim); clearTimeout(batida); };
}
