// O tabuleiro: um caminho de terra dá a volta no quartel, do Início ao Fim, e o meio mostra o dado e a ampulheta.
// O cenário é uma imagem pronta: na TV ela fica atrás, no CSS, para não ser redesenhada a cada passo.
// São dois SVG, um sobre o outro: as casas, que ficam paradas, e o que tem vida (bichos, dado e cenas), para a TV redesenhar pouco.
// Serve à TV e ao modo de um celular. Só `transform` e `opacity` se mexem.
import { ANIMAIS, CACHORROS } from '../js/animais.js';
import { estouro } from '../js/cenas.js';
import { tipoDaCasa } from './tipos.js';
import { arte, calmo, CATEGORIAS, LETRAS, peca } from './comum.js';
import { LUGARES } from './lugares.js';

// O caminho é o mesmo pintado na imagem (fundo.cjs, fora do repositório, pinta os dois); `meio` é onde ficam o dado e a ampulheta.
// No grande, o caminho dá duas voltas, e o miolo da imagem encolhe: `miolo` é [escala, x, y].
const CENARIOS = {
  normal: { fundo: 'militar/quartel.jpg', meio: [640, 560], miolo: [1, 0, 0], caminho: 'M108 955V640C108 560 84 520 84 440V250C84 140 150 92 260 92H520C600 92 640 118 720 118S850 92 930 92H1010C1120 92 1172 150 1172 260V420C1172 500 1150 540 1150 620V800C1150 910 1100 962 990 962H800C730 962 690 940 620 940S500 962 430 962H285' },
  grande: { fundo: 'militar/quartel-grande.jpg', meio: [634, 560], miolo: [0.8, 134.4, 126], caminho: 'M92 985V240C92 130 140 82 250 82H1010C1120 82 1172 130 1172 240V830C1172 940 1120 988 1010 988H360C260 988 212 940 212 850V340C212 244 256 202 352 202H910C1008 202 1052 244 1052 340V740C1052 830 1008 868 910 868H350' },
};
const GRANDE = 80;
const TODOS = '<g class="sinal"><circle cx="-13" cy="-7" r="5.500"/><circle cx="13" cy="-7" r="5.500"/><circle cy="-11" r="7"/><path d="M-22 12c0 -16 18 -16 18 0zM4 12c0 -16 18 -16 18 0z"/><path d="M-12 16c0 -24 24 -24 24 0z"/></g>';
const ESCOLHA = '<g class="sinal"><path d="M-6 18C-15 9 -19 3 -15 0 -12 -2 -9 1 -6 4V-17a4.500 4.500 0 0 1 9 0V-4C14 -5 18 -1 17 7L14 18Z"/></g>';
const PONTOS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
const SONO = 28_000; // quem espera demais deita e dorme
const esperarMs = (ms) => new Promise((r) => { setTimeout(r, ms); });

const pontos6 = (f, cor, d, r) => PONTOS[f].map(([x, y]) => `<circle cx="${x * d}" cy="${y * d}" r="${r}" fill="${cor}"/>`).join('');
// O dado de madeira: a face lisa da imagem recebe os pontos ou a letra.
const madeira = (f) => `<image href="${arte('dado')}" x="-122" y="-164" width="244" height="276"/>${typeof f === 'number' ? pontos6(f, '#fff3d0', 50, 19) : `<text y="50" class="face">${f}</text>`}`;

const serieDePo = (x, y) => [[-16, 4, 9], [14, 6, 11], [0, 10, 8]].map(([a, b, raio]) => `<circle cx="${(x + a).toFixed(0)}" cy="${(y + b + 8).toFixed(0)}" r="${raio}"/>`).join('');

export function criarTabuleiro(caixa, { som = null, um = false } = {}) {
  const quadro = um ? '30 20 1195 1020' : '0 0 1920 1080';
  caixa.innerHTML = `<svg class="tabuleiro" viewBox="${quadro}" role="img" aria-label="Tabuleiro">${um ? '<image class="cenario" width="1920" height="1080"/>' : ''}<path class="trilho"/><g class="casas"></g></svg>
    <svg class="tabuleiro vivo" viewBox="${quadro}" aria-hidden="true"><g class="lugares"></g><g class="poeiras"></g><g class="coreto"></g><g class="pecas"></g><g class="festa"></g></svg>`;
  const svg = caixa.firstChild, vivo = caixa.lastChild, trilho = svg.querySelector('.trilho'), [lugares, poeiras, coreto, pecas, festa] = ['lugares', 'poeiras', 'coreto', 'pecas', 'festa'].map((c) => vivo.querySelector(`.${c}`));
  let cenario = null, inteiro = 0, pontos = [], casas = 0, noCoreto = '', fechado = false;
  const onde = {}, humores = new Map(), sonos = new Map(); // onde: equipe -> casa em que o bicho está desenhado
  const cores = {}; // equipe -> bicho
  let passeio = 0, sossego = false;

  function armar(qual) {
    cenario = qual;
    const { fundo, meio, miolo: [escala, mx, my], caminho } = CENARIOS[cenario];
    caixa.dataset.cenario = cenario;
    lugares.setAttribute('transform', `translate(${mx} ${my}) scale(${escala})`);
    trilho.setAttribute('d', caminho);
    inteiro = trilho.getTotalLength();
    coreto.setAttribute('transform', `translate(${meio})`);
    svg.querySelector('.cenario')?.setAttribute('href', new URL(fundo, import.meta.url).href);
    casas = 0;
    lugares.innerHTML = LUGARES.map(({ zona: [x, y, l, h] }, i) => `<g class="lugar" data-lugar="${i}"><rect x="${x}" y="${y}" width="${l}" height="${h}"/><g class="reacao"></g></g>`).join('');
  }

  // ---- o que tem vida
  function por(camada, classe, html, dura) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', classe);
    g.innerHTML = html;
    camada.append(g);
    setTimeout(() => g.remove(), dura);
  }
  function balao(texto, x, y) {
    const l = texto.length * 17 + 44;
    por(festa, 'balao', `<g transform="translate(${Math.min(1235 - l / 2, Math.max(l / 2 + 8, x)).toFixed(0)} ${Math.max(64, y).toFixed(0)})"><g class="brota"><path d="M-11 -4L0 18 11 -4Z"/><rect x="${-l / 2}" y="-54" width="${l}" height="54" rx="27"/><text y="-17">${texto}</text></g></g>`, 2600);
  }
  const doBicho = (id) => pecas.querySelector(`[data-id="${id}"]`);
  // Liga uma animação do CSS por um tempo.
  function humor(id, nome, dura) {
    const g = doBicho(id), chave = `${id} ${nome}`;
    if (!g || calmo()) return;
    acordar(id);
    clearTimeout(humores.get(chave));
    g.classList.remove(nome);
    void g.getBoundingClientRect();
    g.classList.add(nome);
    humores.set(chave, setTimeout(() => g.classList.remove(nome), dura));
  }
  function acordar(id) {
    clearTimeout(sonos.get(id));
    sonos.delete(id);
    const g = doBicho(id);
    g?.classList.remove('dorme');
    g?.querySelector('.zzz')?.remove();
  }
  function darSono(id, i) {
    if (sonos.has(id) || calmo()) return;
    sonos.set(id, setTimeout(() => {
      const g = doBicho(id);
      if (!g) return;
      g.classList.add('dorme');
      g.insertAdjacentHTML('beforeend', '<g class="zzz"><text x="16" y="-38">z</text><text x="16" y="-38">z</text><text x="16" y="-38">Z</text></g>');
    }, SONO + i * 7000));
  }
  function reagir(i, tocado) {
    const g = lugares.children[i], { cena, fala, som: nome, sentido } = LUGARES[i], dentro = g?.lastChild;
    if (!dentro || calmo()) return;
    clearTimeout(g.volta);
    dentro.innerHTML = cena(Object.values(cores));
    g.volta = setTimeout(() => { dentro.innerHTML = ''; }, 3600);
    if (fala) { const [escala, mx, my] = CENARIOS[cenario].miolo; balao(fala[0], fala[1] * escala + mx, fala[2] * escala + my); }
    if (sentido) for (const id of Object.keys(onde)) humor(id, 'sentido', 1500);
    if (tocado && nome) som?.tocar(`../../sons/${nome}`, { volume: 0.45 });
  }
  const tocarLugar = (ev) => { const g = ev.target.closest('.lugar'); if (g) reagir(Number(g.dataset.lugar), true); };
  vivo.addEventListener('click', tocarLugar);
  // A TV não tem toque: de tempos em tempos, um lugar se mexe sozinho, sem som.
  function passear() {
    clearTimeout(passeio);
    passeio = setTimeout(() => { if (sossego && !document.hidden) reagir(Math.floor(Math.random() * LUGARES.length), false); passear(); }, 13_000 + Math.random() * 11_000);
  }
  if (!um) passear();

  function desenharCasas(n) {
    casas = n;
    pontos = Array.from({ length: n + 1 }, (_, i) => { const p = trilho.getPointAtLength(inteiro * i / n); return [p.x, p.y]; });
    const raio = Math.min(37, inteiro / n * 0.45);
    svg.querySelector('.casas').innerHTML = pontos.map(([x, y], i) => {
      const tipo = tipoDaCasa(i, n), ponta = i === 0 || i === n, s = (ponta ? 46 : raio) / 33;
      return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})"><circle class="casa ${ponta ? 'ponta' : tipo}" r="33"/>${ponta ? '' : tipo === 'todos' ? TODOS : tipo === 'escolha' ? ESCOLHA : ''}</g>`;
    }).join('') + [[0, 'Início'], [n, 'Fim']].map(([i, t]) => `<text class="placa" x="${pontos[i][0]}" y="${pontos[i][1] + 10}" text-anchor="middle">${t}</text>`).join('');
  }

  const tam = () => (cenario === 'grande' ? 1.35 : 1.55);
  // Mais de um bicho na mesma casa: eles se afastam um pouco.
  function lugar(id, casa) {
    const juntos = Object.keys(onde).filter((k) => onde[k] === casa), i = juntos.indexOf(String(id)), n = juntos.length;
    const [x, y] = pontos[casa];
    return `translate(${(x + (i - (n - 1) / 2) * 44).toFixed(1)}px, ${(y + 8 + (i % 2) * 14).toFixed(1)}px) scale(${tam() * (n > 2 ? 0.86 : 1)})`;
  }
  const arrumar = () => { for (const g of pecas.children) g.style.transform = lugar(g.dataset.id, onde[g.dataset.id]); };

  function mostrar(e, { menos = null } = {}) {
    const qual = e.config.casas === GRANDE ? 'grande' : 'normal';
    if (cenario !== qual) armar(qual);
    if (casas !== e.config.casas) desenharCasas(e.config.casas);
    const chave = e.equipes.map((q) => q.id + q.cor).join();
    if (pecas.dataset.chave !== chave) {
      pecas.dataset.chave = chave;
      for (const k of Object.keys(onde)) delete onde[k];
      for (const k of Object.keys(cores)) delete cores[k];
      for (const t of sonos.values()) clearTimeout(t);
      sonos.clear();
      pecas.innerHTML = e.equipes.map((q) => `<g class="peca" data-id="${q.id}">${peca(q.cor)}</g>`).join('');
      for (const q of e.equipes) { onde[q.id] = q.casa; cores[q.id] = q.cor; }
    }
    // `menos`: o bicho que ainda vai andar, na casa de onde ele sai.
    for (const q of e.equipes) onde[q.id] = menos && q.id === menos.equipe ? menos.de : q.casa;
    arrumar();
    const vez = e.fase === 'cadastro' ? null : e.equipes[e.vez]?.id;
    for (const g of pecas.children) g.classList.toggle('vez', Number(g.dataset.id) === vez);
    sossego = ['cadastro', 'vez', 'carta'].includes(e.fase) && !menos;
    let espera = 0;
    for (const q of e.equipes) if (['cadastro', 'fim'].includes(e.fase) || q.id === vez || q.id === e.reps[0]?.equipe) acordar(q.id); else darSono(q.id, espera++);
  }

  // O bicho corre de casa em casa, levantando poeira.
  async function andar({ equipe, de, para }) {
    const g = doBicho(equipe);
    if (!g) return;
    acordar(equipe);
    pecas.append(g); // por cima dos outros
    const acenam = () => Object.keys(onde).find((k) => k !== String(equipe) && onde[k] === para);
    for (let c = de + 1; c <= para && !fechado; c++) {
      const [x, y] = pontos[c - 1];
      onde[equipe] = c;
      if (!calmo()) {
        g.classList.add('anda', 'corre');
        por(poeiras, 'poeira', serieDePo(x, y), 480);
      }
      arrumar();
      som?.tocar('carimbo', { volume: 0.25 });
      await esperarMs(calmo() ? 60 : 340);
    }
    g.classList.remove('anda', 'corre');
    if (fechado || calmo()) return;
    chegou(equipe, para, acenam());
  }
  // Surpresas de chegada: não mudam a regra, só mostram que casa é aquela.
  function chegou(id, casa, outro) {
    const [x, y] = pontos[casa], tipo = tipoDaCasa(casa, casas);
    if (casa === casas) {
      balao('Cheguei!', x, y - 110);
      humor(id, 'danca', 3600);
      for (let i = 0; i < 5; i++) setTimeout(() => { if (!fechado) { estouro(festa, x + (i - 2) * 90, y - 130 - (i % 2) * 90, 80, ['#ffc928', '#fff6ea', '#e0592f']); som?.tocar('../../sons/fogos', { volume: 0.4 }); } }, i * 260);
    } else if (tipo !== 'comum') {
      por(poeiras, `onda-da-casa ${tipo}`, `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><circle r="40"/><circle r="40"/>${tipo === 'escolha' ? [0, 1, 2, 3, 4, 5].map((i) => `<g transform="rotate(${i * 60})"><path class="centelha" d="M0 -62l7 14 15 2 -11 10 3 15 -14 -7 -14 7 3 -15 -11 -10 15 -2z"/></g>`).join('') : ''}</g>`, 1500);
      balao(tipo === 'todos' ? 'Todos jogam!' : 'Eu escolho!', x, y - 110);
      if (tipo === 'todos') for (const k of Object.keys(onde)) humor(k, 'sentido', 1500); else humor(id, 'danca', 2400);
    } else if (outro) {
      const caes = [cores[id], cores[outro]].every((c) => CACHORROS.includes(c));
      humor(id, 'acena-e', 2600);
      humor(outro, 'acena-d', 2600);
      balao(caes ? 'snif, snif' : `Oi, ${ANIMAIS[cores[outro]].nome}!`, x, y - 110);
    }
  }

  function noMeio(html) { if (noCoreto !== html) { noCoreto = html; coreto.innerHTML = html; } }
  const dado = (f, t = '') => `<g class="dado" transform="${t}">${madeira(f)}</g>`;
  // O resultado já veio do servidor: o dado só rola até ele.
  async function rolar(final) {
    const faces = typeof final === 'number' ? [1, 2, 3, 4, 5, 6] : LETRAS;
    if (!calmo()) {
      som?.tocar('../../sons/tambor', { volume: 0.5 });
      for (let i = 0; i < 11 && !fechado; i++) {
        noMeio(dado(faces[(i * 5 + 1) % 6], `translate(${Math.sin(i * 1.7) * 70} ${-Math.abs(Math.sin(i * 1.1)) * 60}) rotate(${i * 67}) scale(.8)`));
        await esperarMs(70 + i * 8);
      }
    }
    som?.tocar('carimbo', { volume: 0.8 });
    noMeio(dado(final));
    await esperarMs(calmo() ? 300 : 750);
  }

  return {
    mostrar, andar, rolar, humor,
    dado: (f) => noMeio(dado(f)),
    vazio: () => noMeio(''),
    ampulheta(s) {
      noMeio(`<rect class="placar" x="-236" y="-150" width="472" height="300" rx="44"/><image href="${arte('ampulheta')}" x="-212" y="-134" width="160" height="268"/><text class="segundos" x="100" y="58"></text>`);
      const texto = coreto.querySelector('.segundos');
      texto.textContent = s;
      texto.classList.toggle('pouco', s <= 10);
    },
    fechar() { fechado = true; clearTimeout(passeio); for (const t of [...sonos.values(), ...humores.values()]) clearTimeout(t); },
  };
}
