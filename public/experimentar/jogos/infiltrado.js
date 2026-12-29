// O aparelho passa de mão em mão: todos veem a palavra, menos um.
import { tocar } from '../js/som.js';
import { baralhar, esc, guardar, lembrar, plural, um, vibrar } from '../js/util.js';

export const SONS = ['carimbo', 'papel', 'palmas', 'tempo', 'tambor'];
const TEMAS = {
  Comida: ['Pinhão', 'Churrasco', 'Pastel', 'Sorvete', 'Pizza', 'Polenta', 'Pipoca', 'Macarrão', 'Brigadeiro', 'Pão de queijo', 'Feijoada', 'Melancia'],
  Animais: ['Capivara', 'Cachorro', 'Galinha', 'Jacaré', 'Cavalo', 'Tartaruga', 'Macaco', 'Coruja', 'Elefante', 'Formiga', 'Pinguim', 'Tubarão'],
  Lugares: ['Praia', 'Padaria', 'Escola', 'Igreja', 'Cinema', 'Hospital', 'Sítio', 'Aeroporto', 'Supermercado', 'Estádio', 'Cachoeira', 'Dentista'],
  'Coisas de casa': ['Geladeira', 'Vassoura', 'Chuveiro', 'Travesseiro', 'Controle remoto', 'Panela', 'Espelho', 'Ventilador', 'Escada', 'Tesoura', 'Guarda-chuva', 'Rede'],
  Profissões: ['Bombeiro', 'Professora', 'Pescador', 'Médica', 'Padeiro', 'Motorista', 'Cantora', 'Palhaço', 'Eletricista', 'Veterinária', 'Cabeleireiro', 'Juiz de futebol'],
  Festas: ['Natal', 'Páscoa', 'Festa junina', 'Carnaval', 'Aniversário', 'Casamento', 'Ano-novo', 'Dia das Mães'],
};

export function jogar(no, { nomes, sair }) {
  const pontos = Object.fromEntries(nomes.map((n) => [n, 0]));
  let rodada = 0, relogio = 0;
  const tela = (html, acoes = {}) => { clearInterval(relogio); no.innerHTML = html; scrollTo(0, 0); for (const [s, f] of Object.entries(acoes)) for (const b of no.querySelectorAll(s)) b.addEventListener('click', () => f(b)); };

  function nova() {
    rodada += 1;
    const ditas = lembrar('infiltrado.ditas', []), todas = Object.entries(TEMAS).flatMap(([tema, l]) => l.map((palavra) => ({ tema, palavra })));
    let livres = todas.filter((x) => !ditas.includes(x.palavra));
    if (livres.length < 5) { livres = todas; guardar('infiltrado.ditas', []); }
    const caso = { ...um(livres), infiltrado: um(nomes), ordem: baralhar(nomes) };
    guardar('infiltrado.ditas', [...lembrar('infiltrado.ditas', []), caso.palavra]);
    entregar(caso, 0);
  }
  function entregar(caso, i) {
    if (i === nomes.length) return dicas(caso);
    const quem = nomes[i];
    tela(`<p>Passe o aparelho para</p><h1>${esc(quem)}</h1><div class="ficha"><div class="capa-ficha">Segure para ver</div><div class="miolo" hidden></div></div><button type="button" class="grande" disabled>Já vi</button>`, { '.grande': () => entregar(caso, i + 1) });
    // A palavra só existe na tela enquanto o dedo está em cima.
    const ficha = no.querySelector('.ficha'), miolo = no.querySelector('.miolo'), capa = no.querySelector('.capa-ficha');
    const ver = (sim) => {
      miolo.innerHTML = !sim ? '' : quem === caso.infiltrado ? `<strong>Você é o infiltrado</strong><span>O tema é ${caso.tema}. Finja que sabe a palavra.</span>` : `<span>${caso.tema}</span><strong>${caso.palavra}</strong><span>Alguém aqui não sabe.</span>`;
      miolo.hidden = !sim; capa.hidden = sim;
      if (sim) { no.querySelector('.grande').disabled = false; tocar('papel', { volume: 0.5 }); }
    };
    ficha.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ficha.setPointerCapture?.(ev.pointerId); ver(true); });
    for (const t of ['pointerup', 'pointercancel']) ficha.addEventListener(t, () => ver(false));
    ficha.addEventListener('contextmenu', (ev) => ev.preventDefault());
  }
  function dicas(caso) {
    let falta = 180;
    const hora = () => `${Math.floor(falta / 60)}:${String(falta % 60).padStart(2, '0')}`;
    tela(`<h1>Uma dica de cada vez</h1><p>Tema: <b>${caso.tema}</b>. Cada um diz uma palavra que combine com o segredo, sem entregar demais.</p><ol class="fila">${caso.ordem.map((n) => `<li>${esc(n)}</li>`).join('')}</ol><p class="hora-caso">${hora()}</p><button type="button" class="grande">Votar agora</button>`, { '.grande': () => votar(caso) });
    relogio = setInterval(() => { falta = Math.max(0, falta - 1); const n = no.querySelector('.hora-caso'); if (n) n.textContent = falta ? hora() : 'Hora de votar'; if (!falta) { clearInterval(relogio); tocar('tempo'); } }, 1000);
  }
  function votar(caso) {
    tela(`<h1>Quem está fingindo?</h1><p>No três, todos apontam para alguém. Toque em quem levou mais dedos.</p><div class="suspeitos">${nomes.map((n) => `<button type="button" data-nome="${esc(n)}">${esc(n)}</button>`).join('')}</div>`, { '[data-nome]': (b) => acusar(caso, b.dataset.nome) });
  }
  function acusar(caso, nome) {
    tocar('tambor');
    if (nome !== caso.infiltrado) { pontos[caso.infiltrado] += 2; tocar('tempo'); return fim(caso, `${nome} era inocente`, `Quem estava fingindo era ${caso.infiltrado}, que ganha 2 pontos.`); }
    tocar('carimbo');
    tela(`<div class="carimbo">Pego!</div><h1>${esc(nome)}</h1><p>Última chance: qual é a palavra secreta? Diga em voz alta.</p><button type="button" class="grande mostra">Mostrar a palavra</button>`, { '.mostra': () => tela(`<p>A palavra era</p><h1>${caso.palavra}</h1><p>${esc(nome)} acertou?</p><button type="button" class="grande sim">Acertou</button><button type="button" class="grande claro nao">Errou</button>`, {
      '.sim': () => { pontos[nome] += 1; fim(caso, 'Escapou por pouco', `${nome} foi pego, mas descobriu a palavra: 1 ponto.`); },
      '.nao': () => { for (const n of nomes) if (n !== nome) pontos[n] += 1; tocar('palmas'); fim(caso, 'Caso resolvido', 'Um ponto para cada um dos outros.'); },
    }) });
  }
  function fim(caso, titulo, texto) {
    vibrar(60);
    tela(`<h1>${esc(titulo)}</h1><p>${esc(texto)} A palavra era <b>${caso.palavra}</b>.</p><ul class="placar">${Object.entries(pontos).sort((a, b) => b[1] - a[1]).map(([n, p]) => `<li><b>${esc(n)}</b><span>${plural(p, 'ponto', 'pontos')}</span></li>`).join('')}</ul><button type="button" class="grande mais">Outra rodada</button><button type="button" class="grande claro chega">Terminar</button>`, { '.mais': nova, '.chega': sair });
  }
  nova();
  return () => clearInterval(relogio);
}
