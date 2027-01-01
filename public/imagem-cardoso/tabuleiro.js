// O tabuleiro: um caminho de terra dá a volta na praça da cidade ou no quartel, do Início ao Fim, e o meio mostra o dado e a ampulheta.
// O cenário é uma imagem pronta: na TV ela fica atrás, no CSS, para não ser redesenhada a cada passo.
// São dois SVG, um sobre o outro: as casas, que ficam paradas, e o que tem vida (bichos, dado e cenas), para a TV redesenhar pouco.
// Serve à TV e ao modo de um celular. Só `transform` e `opacity` se mexem.
import { ANIMAIS, CACHORROS, DE_PERFIL } from '../js/animais.js';
import { estouro } from '../js/cenas.js';
import { tipoDaCasa } from './tipos.js';
import { arte, calmo, CATEGORIAS, LETRAS, peca, tema } from './comum.js';
import { LUGARES } from './lugares.js';

// O caminho é o mesmo pintado na imagem; `meio` é onde ficam o dado e a ampulheta.
const CENARIOS = {
  praca: { fundo: 'praca.jpg', meio: [655, 510], caminho: 'M165 955C70 830 150 720 125 600C100 470 62 395 130 280C195 172 305 205 395 155C500 92 565 92 645 150C725 208 800 98 920 104C1085 112 1172 210 1132 340C1098 450 1180 540 1158 680C1136 825 1062 800 1000 890C945 972 842 980 765 925C690 872 620 975 515 965C400 952 395 850 300 840' },
  militar: { fundo: 'militar/quartel.jpg', meio: [640, 560], caminho: 'M108 955V640C108 560 84 520 84 440V250C84 140 150 92 260 92H520C600 92 640 118 720 118S850 92 930 92H1010C1120 92 1172 150 1172 260V420C1172 500 1150 540 1150 620V800C1150 910 1100 962 990 962H800C730 962 690 940 620 940S500 962 430 962H285' },
};
const TODOS = '<g class="sinal"><circle cx="-13" cy="-7" r="5.500"/><circle cx="13" cy="-7" r="5.500"/><circle cy="-11" r="7"/><path d="M-22 12c0 -16 18 -16 18 0zM4 12c0 -16 18 -16 18 0z"/><path d="M-12 16c0 -24 24 -24 24 0z"/></g>';
const ESCOLHA = '<g class="sinal"><path d="M-6 18C-15 9 -19 3 -15 0 -12 -2 -9 1 -6 4V-17a4.500 4.500 0 0 1 9 0V-4C14 -5 18 -1 17 7L14 18Z"/></g>';
const PONTOS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
const VIDRO = 'M-62 -112H62C62 -50 12 -26 12 0S62 50 62 112H-62C-62 50 -12 26 -12 0S-62 -50 -62 -112Z';
const ANDAR = { vermelho: 'voa', roxo: 'pula', verde: 'rebola' }; // os outros correm
const SONO = 28_000; // quem espera demais deita e dorme
const esperarMs = (ms) => new Promise((r) => { setTimeout(r, ms); });

const pontos6 = (f, cor, d, r) => PONTOS[f].map(([x, y]) => `<circle cx="${x * d}" cy="${y * d}" r="${r}" fill="${cor}"/>`).join('');
const face = (f) => (typeof f === 'number'
  ? `<rect x="-105" y="-105" width="210" height="210" rx="42" fill="#fff"/>${pontos6(f, '#1c1418', 56, 21)}`
  : `<rect x="-105" y="-105" width="210" height="210" rx="42" fill="${CATEGORIAS[f].cor}"/><text y="57" class="face">${f}</text>`);
// No quartel, o dado de madeira: a face lisa da imagem recebe os pontos ou a letra.
const madeira = (f) => `<image href="${arte('dado')}" x="-122" y="-164" width="244" height="276"/>${typeof f === 'number' ? pontos6(f, '#fff3d0', 50, 19) : `<text y="50" class="face">${f}</text>`}`;

const serieDePo = (x, y) => [[-16, 4, 9], [14, 6, 11], [0, 10, 8]].map(([a, b, raio]) => `<circle cx="${(x + a).toFixed(0)}" cy="${(y + b + 8).toFixed(0)}" r="${raio}"/>`).join('');

export function criarTabuleiro(caixa, { som = null, um = false } = {}) {
  const quadro = um ? '30 20 1195 1020' : '0 0 1920 1080';
  caixa.innerHTML = `<svg class="tabuleiro" viewBox="${quadro}" role="img" aria-label="Tabuleiro">${um ? '<image class="cenario" width="1920" height="1080"/>' : ''}<path class="trilho"/><g class="casas"></g></svg>
    <svg class="tabuleiro vivo" viewBox="${quadro}" aria-hidden="true"><defs><clipPath id="ampola"><path d="${VIDRO}"/></clipPath></defs><g class="lugares"></g><g class="poeiras"></g><g class="coreto"></g><g class="pecas"></g><g class="festa"></g></svg>`;
  const svg = caixa.firstChild, vivo = caixa.lastChild, trilho = svg.querySelector('.trilho'), [lugares, poeiras, coreto, pecas, festa] = ['lugares', 'poeiras', 'coreto', 'pecas', 'festa'].map((c) => vivo.querySelector(`.${c}`));
  let cenario = null, inteiro = 0, pontos = [], casas = 0, noCoreto = '', fechado = false, areia = null;
  const onde = {}, humores = new Map(), sonos = new Map(); // onde: equipe -> casa em que o bicho está desenhado
  const cores = {}; // equipe -> bicho
  let passeio = 0, sossego = false;

  function armar() {
    cenario = tema;
    const { fundo, meio, caminho } = CENARIOS[tema];
    trilho.setAttribute('d', caminho);
    inteiro = trilho.getTotalLength();
    coreto.setAttribute('transform', `translate(${meio})`);
    svg.querySelector('.cenario')?.setAttribute('href', new URL(fundo, import.meta.url).href);
    casas = 0;
    lugares.innerHTML = LUGARES[tema].map(({ zona: [x, y, l, h] }, i) => `<g class="lugar" data-lugar="${i}"><rect x="${x}" y="${y}" width="${l}" height="${h}"/><g class="reacao"></g></g>`).join('');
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
    const g = lugares.children[i], { cena, fala, som: nome, sentido } = LUGARES[tema][i], dentro = g?.lastChild;
    if (!dentro || calmo()) return;
    clearTimeout(g.volta);
    dentro.innerHTML = cena(Object.values(cores));
    g.volta = setTimeout(() => { dentro.innerHTML = ''; }, 3600);
    if (fala) balao(...fala);
    if (sentido) for (const id of Object.keys(onde)) humor(id, 'sentido', 1500);
    if (tocado && nome) som?.tocar(`../../sons/${nome}`, { volume: 0.45 });
  }
  const tocarLugar = (ev) => { const g = ev.target.closest('.lugar'); if (g) reagir(Number(g.dataset.lugar), true); };
  vivo.addEventListener('click', tocarLugar);
  // A TV não tem toque: de tempos em tempos, um lugar se mexe sozinho, sem som.
  function passear() {
    clearTimeout(passeio);
    passeio = setTimeout(() => { if (sossego && !document.hidden) reagir(Math.floor(Math.random() * LUGARES[tema].length), false); passear(); }, 13_000 + Math.random() * 11_000);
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

  const TAM = 1.55;
  // Mais de um bicho na mesma casa: eles se afastam um pouco.
  function lugar(id, casa) {
    const juntos = Object.keys(onde).filter((k) => onde[k] === casa), i = juntos.indexOf(String(id)), n = juntos.length;
    const [x, y] = pontos[casa];
    return `translate(${(x + (i - (n - 1) / 2) * 44).toFixed(1)}px, ${(y + 8 + (i % 2) * 14).toFixed(1)}px) scale(${n > 2 ? TAM * 0.86 : TAM})`;
  }
  const arrumar = () => { for (const g of pecas.children) g.style.transform = lugar(g.dataset.id, onde[g.dataset.id]); };

  function mostrar(e, { menos = null } = {}) {
    if (cenario !== tema) armar();
    if (casas !== e.config.casas) desenharCasas(e.config.casas);
    const chave = e.equipes.map((q) => q.id + q.cor).join() + tema;
    if (pecas.dataset.chave !== chave) {
      pecas.dataset.chave = chave;
      for (const k of Object.keys(onde)) delete onde[k];
      for (const k of Object.keys(cores)) delete cores[k];
      for (const t of sonos.values()) clearTimeout(t);
      sonos.clear();
      pecas.innerHTML = e.equipes.map((q) => `<g class="peca" data-id="${q.id}"><g class="rumo">${peca(q.cor)}</g></g>`).join('');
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

  // Cada bicho anda do seu jeito: a arara voa, o sapo pula, o jacaré rebola, e os outros correm levantando poeira.
  async function andar({ equipe, de, para }) {
    const g = doBicho(equipe), cor = cores[equipe], jeito = ANDAR[cor] ?? 'corre', rumo = g?.firstChild;
    if (!g) return;
    acordar(equipe);
    pecas.append(g); // por cima dos outros
    const acenam = () => Object.keys(onde).find((k) => k !== String(equipe) && onde[k] === para);
    for (let c = de + 1; c <= para && !fechado; c++) {
      const [x, y] = pontos[c - 1], vai = pontos[c][0] - x;
      if (DE_PERFIL.includes(cor) && tema === 'praca' && Math.abs(vai) > 4) rumo.style.transform = vai < 0 ? 'scaleX(-1)' : '';
      onde[equipe] = c;
      if (!calmo()) {
        g.classList.add('anda', jeito);
        if (jeito !== 'voa') por(poeiras, 'poeira', serieDePo(x, y), 480);
      }
      arrumar();
      som?.tocar('carimbo', { volume: 0.25 });
      await esperarMs(calmo() ? 60 : 340);
    }
    g.classList.remove('anda', jeito);
    rumo.style.transform = '';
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

  function noMeio(html) { if (noCoreto !== html) { noCoreto = html; coreto.innerHTML = html; areia = null; } }
  const dado = (f, t = '') => (tema === 'militar' ? `<g class="dado" transform="${t}">${madeira(f)}</g>` : `<g class="dado" transform="${t}"><rect x="-105" y="-93" width="210" height="210" rx="42" class="lado"/>${face(f)}<rect x="-105" y="-105" width="210" height="210" rx="42" class="borda"/></g>`);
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
    ampulheta(s, total) {
      const placar = '<rect class="placar" x="-236" y="-150" width="472" height="300" rx="44"/>', numero = '<text class="segundos" x="100" y="58"></text>';
      if (tema === 'militar') noMeio(`${placar}<image href="${arte('ampulheta')}" x="-212" y="-134" width="160" height="268"/>${numero}`);
      else noMeio(`${placar}<g class="ampulheta" transform="translate(-130 0)"><path class="vidro" d="${VIDRO}"/>
        ${[['some', -112], ['sobe', 0]].map(([c, y]) => `<svg x="-62" y="${y}" width="124" height="112" viewBox="-62 ${y} 124 112"><g clip-path="url(#ampola)"><rect class="areia ${c}" x="-62" y="${y}" width="124" height="112"/></g></svg>`).join('')}
        <path class="contorno" d="${VIDRO}"/><path class="tampa" d="M-78 -118H78M-78 118H78"/></g>${numero}`);
      areia ??= { some: coreto.querySelector('.some'), sobe: coreto.querySelector('.sobe'), texto: coreto.querySelector('.segundos') };
      const foi = 1 - s / total;
      if (areia.some) areia.some.style.transform = `translateY(${112 * foi}px)`;
      if (areia.sobe) areia.sobe.style.transform = `translateY(${112 * (1 - foi * 0.8)}px)`;
      areia.texto.textContent = s;
      areia.texto.classList.toggle('pouco', s <= 10);
    },
    fechar() { fechado = true; clearTimeout(passeio); for (const t of [...sonos.values(), ...humores.values()]) clearTimeout(t); },
  };
}
