// O aparelho é o narrador: fala com a voz do próprio navegador, e o texto aparece junto.
import { tocar } from '../js/som.js';
import { baralhar, esc, figura, plural, um, vibrar } from '../js/util.js';

export const SONS = ['sino', 'trovao', 'rasgo', 'palmas', 'tambor'];
const PAPEIS = {
  lobo: ['Lobo', 'wolf', 'De noite você escolhe quem some. De dia, finja que é morador.'],
  vidente: ['Vidente', 'crystal-ball', 'Toda noite você descobre se uma pessoa é lobo.'],
  curandeira: ['Curandeira', 'herb', 'Toda noite você protege uma pessoa do lobo.'],
  morador: ['Morador', 'house', 'De dia, descubra quem está mentindo.'],
};
const NOITES = ['A neblina subiu do rio e cobriu a vila. As janelas se fecharam uma a uma.', 'O vento balança as araucárias, e os cachorros da vila pararam de latir.', 'A lua cheia apareceu atrás da igreja. Alguém ouviu um uivo perto da ponte.', 'Acabou a luz na vila inteira. Só se ouve o ranger do portão da praça.', 'Choveu o dia todo, e a estrada virou barro. Ninguém entra, ninguém sai.'];
const SUMIU = ['De manhã, acharam a porta da casa de {n} aberta e a cama vazia.', 'O chapéu de {n} apareceu boiando no rio.', 'O café de {n} esfriou na mesa. {n} não voltou.', 'No galinheiro, só havia pegadas e uma bota de {n}.'];
const SALVOU = ['O lobo rondou uma casa, mas o chá da curandeira o fez correr. Ninguém sumiu.', 'Amanheceu com arranhões numa porta. Quem estava dentro foi protegido, e ninguém sumiu.'];

export function jogar(no, { nomes, sair }) {
  let vivo = true, espera = 0, dia = 0, falando = null;
  const lobos = nomes.length >= 8 ? 2 : 1;
  const sorteio = baralhar([...Array(lobos).fill('lobo'), 'vidente', 'curandeira', ...Array(nomes.length - lobos - 2).fill('morador')]);
  const gente = nomes.map((nome, i) => ({ nome, papel: sorteio[i], vivo: true }));
  const vivos = () => gente.filter((p) => p.vivo), tem = (papel) => gente.some((p) => p.vivo && p.papel === papel);
  const tela = (html, acoes = {}, noite = false) => { no.innerHTML = html; no.classList.toggle('noite', noite); scrollTo(0, 0); for (const [s, f] of Object.entries(acoes)) for (const b of no.querySelectorAll(s)) b.addEventListener('click', () => f(b)); };

  const calar = () => { clearTimeout(espera); try { speechSynthesis.cancel(); } catch { /* sem voz */ } falando = null; };
  // Fala e, quando termina (ou no tempo de ler, se não houver voz), segue.
  function narrar(texto, depois, pausa = 900) {
    calar();
    let foi = false;
    const seguir = () => { if (foi || !vivo) return; foi = true; clearTimeout(espera); espera = setTimeout(() => { if (vivo) depois?.(); }, pausa); };
    const leitura = 1500 + texto.length * 75;
    try {
      const f = falando = new SpeechSynthesisUtterance(texto);
      const voz = speechSynthesis.getVoices().find((v) => /^pt[-_]BR/i.test(v.lang)) ?? speechSynthesis.getVoices().find((v) => /^pt/i.test(v.lang));
      if (voz) f.voice = voz;
      f.lang = 'pt-BR'; f.rate = 0.95; f.pitch = 0.9;
      f.onend = seguir;
      f.onerror = () => { clearTimeout(espera); espera = setTimeout(seguir, leitura); };
      speechSynthesis.speak(f);
      espera = setTimeout(seguir, leitura * 1.7); // alguns aparelhos não avisam o fim
    } catch { espera = setTimeout(seguir, leitura); }
  }

  function entregar(i) {
    if (i === gente.length) return tela(`<h1>A vila está pronta</h1><p>${lobos === 1 ? 'Há um lobo' : 'Há dois lobos'} entre vocês. Aumente o volume, ponha o aparelho no meio da mesa e deixe que ele conte a história.</p><button type="button" class="grande">Começar a noite</button>`, { '.grande': anoitecer });
    const p = gente[i], [nome, fig, texto] = PAPEIS[p.papel], socio = p.papel === 'lobo' && gente.find((o) => o.papel === 'lobo' && o !== p);
    tela(`<p>Passe o aparelho para</p><h1>${esc(p.nome)}</h1><p>Só você pode olhar.</p><button type="button" class="grande">Ver quem eu sou</button>`, { '.grande': () => tela(`${figura(fig, 'carta-papel')}<h1>${nome}</h1><p>${texto}${socio ? ` O outro lobo é ${esc(socio.nome)}.` : ''}</p><button type="button" class="grande">Esconder</button>`, { '.grande': () => entregar(i + 1) }) });
  }
  const lista = (quem) => `<div class="moradores">${quem.map((p) => `<button type="button" data-nome="${esc(p.nome)}">${esc(p.nome)}</button>`).join('')}</div>`;
  const deOlhosFechados = (texto, depois) => { tela(`<div class="lua"></div><p class="historia">${esc(texto)}</p>`, {}, true); narrar(texto, depois, 1800); };

  function anoitecer() {
    dia += 1;
    tocar('sino');
    const escolhas = {};
    // Quem já saiu também é chamado, para ninguém deduzir nada pelo silêncio.
    const chamar = (papel, fala, pergunta, quem, guardar, depois) => {
      deOlhosFechados(fala, () => {
        const fechar = () => deOlhosFechados(`Agora feche os olhos${papel === 'lobo' && lobos > 1 ? ', lobos' : ''}.`, depois);
        if (!tem(papel)) { espera = setTimeout(fechar, 5000 + Math.random() * 4000); return; }
        tela(`<p>${pergunta}</p>${lista(quem())}`, { '[data-nome]': (b) => { vibrar(15); guardar(gente.find((p) => p.nome === b.dataset.nome), fechar); } }, true);
      });
    };
    deOlhosFechados(`Noite ${dia}. ${um(NOITES)} Vila, feche os olhos.`, () =>
      chamar('lobo', lobos > 1 ? 'Lobos, abram os olhos e escolham, sem fazer barulho, quem vai sumir.' : 'Lobo, abra os olhos e escolha, sem fazer barulho, quem vai sumir.', 'Quem vai sumir?', () => vivos().filter((p) => p.papel !== 'lobo'), (p, f) => { escolhas.alvo = p; f(); }, () =>
        chamar('vidente', 'Vidente, abra os olhos e escolha quem você quer conhecer.', 'Quem você quer conhecer?', () => vivos().filter((p) => p.papel !== 'vidente'), (p, f) => {
          tela(`${figura(p.papel === 'lobo' ? 'wolf' : 'house', 'carta-papel')}<h2>${esc(p.nome)} ${p.papel === 'lobo' ? 'é lobo' : 'não é lobo'}</h2><button type="button" class="grande">Entendi</button>`, { '.grande': f }, true);
        }, () =>
          chamar('curandeira', 'Curandeira, abra os olhos e escolha quem você vai proteger.', 'Quem você protege?', vivos, (p, f) => { escolhas.salvo = p; f(); }, () => amanhecer(escolhas)))));
  }
  function amanhecer({ alvo, salvo }) {
    const some = alvo && alvo !== salvo ? alvo : null;
    if (some) some.vivo = false;
    const texto = `Amanheceu. Vila, abra os olhos. ${some ? um(SUMIU).replaceAll('{n}', some.nome) : um(SALVOU)}`;
    tocar(some ? 'trovao' : 'sino');
    tela(`<h1>${some ? `${esc(some.nome)} sumiu` : 'Ninguém sumiu'}</h1><p class="historia">${esc(texto)}</p>${some ? `<p>${esc(some.nome)} sai do jogo e não pode mais falar.</p>` : ''}<button type="button" class="grande">Conversar e votar</button>`, { '.grande': () => { calar(); if (!acabou()) votar(); } });
    narrar(texto);
  }
  function votar() {
    const texto = 'Moradores, conversem. Quem está mentindo? Depois, apontem todos juntos.';
    tela(`<h1>Quem é o lobo?</h1><p>${texto} Toque em quem levou mais dedos.</p>${lista(vivos())}<button type="button" class="grande claro ninguem">Empatou: ninguém sai</button>`, {
      '[data-nome]': (b) => julgar(gente.find((p) => p.nome === b.dataset.nome)), '.ninguem': anoitecer,
    });
    narrar(texto);
  }
  function julgar(p) {
    p.vivo = false;
    const texto = `A vila expulsou ${p.nome}. ${p.papel === 'lobo' ? 'E era mesmo um lobo!' : `Mas era ${p.papel === 'morador' ? 'só um morador' : `a ${PAPEIS[p.papel][0].toLowerCase()}`}.`}`;
    tocar('tambor');
    tela(`${figura(PAPEIS[p.papel][1], 'carta-papel')}<h1>${esc(p.nome)}</h1><p class="historia">${esc(texto)}</p><button type="button" class="grande">Continuar</button>`, { '.grande': () => { calar(); if (!acabou()) anoitecer(); } });
    narrar(texto);
  }
  function acabou() {
    const l = vivos().filter((p) => p.papel === 'lobo').length, outros = vivos().length - l;
    if (l && l < outros) return false;
    const texto = l ? 'Os lobos tomaram conta da vila. Nesta noite, só se ouvem uivos.' : 'O último lobo foi embora. A vila pode dormir em paz.';
    tocar('palmas');
    tela(`${figura(l ? 'wolf' : 'house', 'carta-papel')}<h1>${l ? (lobos > 1 ? 'Os lobos venceram' : 'O lobo venceu') : 'A vila venceu'}</h1><p class="historia">${texto}</p><ul class="placar">${gente.map((p) => `<li><b>${esc(p.nome)}</b><span>${PAPEIS[p.papel][0]}</span></li>`).join('')}</ul><button type="button" class="grande chega">Terminar</button>`, { '.chega': sair });
    narrar(texto);
    return true;
  }
  try { speechSynthesis.getVoices(); } catch { /* sem voz */ }
  entregar(0);
  return () => { vivo = false; calar(); };
}
