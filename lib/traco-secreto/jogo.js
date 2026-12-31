// Regras do Traço Secreto e o que cada aparelho pode ver. Sem rede nem arquivos: a prévia usa este mesmo código.
export const META = 15;
export const TEMPO = 60; // segundos de desenho
export const DESCANSO = 7 * 24 * 60 * 60_000; // uma palavra desenhada só volta depois de uma semana
// Os mesmos do CARDOSO 9 (PERSONAGENS em lib/jogo.js); o teste confere.
export const PERSONAGENS = { vermelho: 'Arara', azul: 'Luke', branco: 'Lua', amarelo: 'Flora', turquesa: 'Bob', cinza: 'Billy', laranja: 'Estela', marinho: 'Mimi', roxo: 'Sapo', verde: 'Jacaré' };
export const DESAFIOS = ['um-traco', 'cabeca-baixo', 'some'];
const POR_TIME = 5, MINIMO = 2, MAX_HISTORICO = 12, FOLGA = 10_000;
const LIMITE_PONTOS = 24_000, LIMITE_TRACOS = 400, RISCO_CURTO = 40;

export class ErroJogo extends Error {}
const exigir = (certo, mensagem) => { if (!certo) throw new ErroJogo(mensagem); };

export function novaSala(codigo, nome = `Sala ${codigo}`) {
  return {
    codigo, nome, rev: 0, fase: 'cadastro', jogadores: [], proximoId: 1, config: { desafios: true, duplas: true },
    vitorias: [0, 0], folha: 0, contador: 0, historico: [], ...partidaVazia(),
  };
}
const partidaVazia = () => ({
  pontos: [0, 0], rodada: 0, vez: 0, fila: [0, 0], artistas: [], aparelhos: [], desafio: null, opcoes: null, palavra: null,
  metades: [], prazo: null, resultado: null, galeria: [], votos: {}, oferecidas: [], semPalavras: false,
});

export const doTime = (e, time) => e.jogadores.filter((j) => j.time === time);
const jogador = (e, id) => {
  const j = e.jogadores.find((x) => x.id === id);
  exigir(j, 'Essa pessoa não está na sala.');
  return j;
};
// O número da folha nunca se repete, nem depois de desfazer: cada uma guarda o seu desenho.
const folhaNova = (e) => { e.folha = ++e.contador; };
const sortear = (lista, sorteio) => lista[Math.floor(sorteio() * lista.length)];

// Uma palavra de cada valor. Quem descansa não sai; as só oferecidas nesta partida voltam se faltar.
function sortearOpcoes(e, lista, { vistas, sorteio, agora }) {
  const prontas = lista.filter((p) => !(agora - vistas[p.texto] < DESCANSO));
  const opcoes = {};
  for (const valor of [1, 2, 3]) {
    const doValor = prontas.filter((p) => p.valor === valor), novas = doValor.filter((p) => !e.oferecidas.includes(p.texto));
    const escolhida = sortear(novas.length ? novas : doValor, sorteio);
    if (escolhida) opcoes[valor] = escolhida;
  }
  return Object.keys(opcoes).length ? opcoes : null;
}

function oferecer(e, ctx) {
  e.opcoes = sortearOpcoes(e, e.artistas.length > 1 ? ctx.duplas : ctx.palavras, ctx);
  if (e.opcoes) e.oferecidas.push(...Object.values(e.opcoes).map((p) => p.texto));
  return Boolean(e.opcoes);
}

function novaRodada(e, ctx) {
  const time = doTime(e, e.vez), { sorteio } = ctx;
  Object.assign(e, { rodada: e.rodada + 1, fase: 'passar', aparelhos: [], metades: [], desafio: null, palavra: null, prazo: null, resultado: null });
  folhaNova(e);
  const pegar = () => time[e.fila[e.vez]++ % time.length].id;
  e.artistas = [pegar()];
  // Quatro mãos pede dois celulares e alguém do time livre para adivinhar.
  const jaDuplas = e.galeria.filter((g) => g.artistas.length > 1).length;
  if (e.config.duplas && ctx.celulares > 1 && time.length > 2 && e.rodada > 2 && jaDuplas * 4 < e.rodada && sorteio() < 0.4) {
    e.artistas.push(pegar());
    if (oferecer(e, ctx)) return;
    e.artistas.pop();
    e.fila[e.vez]--;
  }
  if (e.config.desafios && e.rodada > 2 && sorteio() < 0.45) e.desafio = sortear(DESAFIOS, sorteio);
  if (!oferecer(e, ctx)) abrirGaleria(e, { semPalavras: true });
}

function abrirGaleria(e, extra = {}) {
  Object.assign(e, { fase: e.galeria.length ? 'galeria' : 'fim', prazo: null, resultado: null, palavra: null, opcoes: null, ...extra });
  if (e.fase === 'fim') contarVitoria(e);
}
function contarVitoria(e) {
  const [a, b] = e.pontos;
  if (a !== b) e.vitorias[a > b ? 0 : 1] += 1;
}

const oponente = (time) => 1 - time;
const podeDesenhar = (e, aparelho) => Boolean(aparelho) && e.aparelhos.includes(aparelho);
const doArtista = (e, aparelho) => exigir(podeDesenhar(e, aparelho), 'O desenho está em outro celular.');
const naFase = (e, ...fases) => exigir(fases.includes(e.fase), 'Isso já passou.');

function terminar(e, quem) {
  exigir(['vez', 'outro', 'ninguem'].includes(quem), 'Resultado inválido.');
  const time = quem === 'vez' ? e.vez : quem === 'outro' ? oponente(e.vez) : null;
  e.resultado = { quem, time, pontos: time === null ? 0 : e.palavra.valor };
  if (time !== null) e.pontos[time] += e.palavra.valor;
  e.galeria.push({ folha: e.folha, rodada: e.rodada, artistas: [...e.artistas], time: e.vez, palavra: e.palavra.texto, quem, valor: e.palavra.valor, desafio: e.desafio });
  Object.assign(e, { fase: 'resultado', prazo: null, historico: [] });
}

function nomeLivre(e, nome, dono = null) {
  const limpo = typeof nome === 'string' ? nome.replace(/\s+/g, ' ').trim().slice(0, 16) : '';
  exigir(limpo, 'Escreva um nome.');
  exigir(!e.jogadores.some((x) => x !== dono && x.nome.toLowerCase() === limpo.toLowerCase()), 'Já existe alguém com esse nome.');
  return limpo;
}

const ACOES = {
  // A pessoa só digita o nome; o personagem é sorteado entre os que sobraram.
  adicionar(e, { time, nome }, { sorteio }) {
    naFase(e, 'cadastro');
    exigir([0, 1].includes(time), 'Escolha um time.');
    exigir(doTime(e, time).length < POR_TIME, 'Cada time tem até 5 pessoas.');
    const limpo = nomeLivre(e, nome);
    const cor = sortear(Object.keys(PERSONAGENS).filter((c) => !e.jogadores.some((j) => j.cor === c)), sorteio);
    e.jogadores.push({ id: e.proximoId++, time, cor, nome: limpo });
  },
  remover(e, { id }) { naFase(e, 'cadastro'); const j = jogador(e, id); e.jogadores = e.jogadores.filter((x) => x !== j); },
  renomear(e, { id, nome }) {
    const j = jogador(e, id);
    j.nome = nomeLivre(e, nome, j);
  },
  trocarTime(e, { id }) {
    naFase(e, 'cadastro');
    const j = jogador(e, id);
    exigir(doTime(e, oponente(j.time)).length < POR_TIME, 'Cada time tem até 5 pessoas.');
    j.time = oponente(j.time);
  },
  configurar(e, { desafios, duplas }) {
    naFase(e, 'cadastro');
    if (typeof desafios === 'boolean') e.config.desafios = desafios;
    if (typeof duplas === 'boolean') e.config.duplas = duplas;
  },
  iniciar(e, _, ctx) {
    naFase(e, 'cadastro');
    exigir([0, 1].every((t) => doTime(e, t).length >= MINIMO), 'Cada time precisa de pelo menos 2 pessoas.');
    Object.assign(e, partidaVazia(), { vez: ctx.sorteio() < 0.5 ? 0 : 1, fila: [0, 1].map((t) => Math.floor(ctx.sorteio() * doTime(e, t).length)) });
    novaRodada(e, ctx);
    exigir(e.fase === 'passar', 'Todas as palavras desta sala estão descansando. Elas voltam uma semana depois de sair.');
  },
  abrir(e, { artista, aparelho }) {
    naFase(e, 'passar');
    exigir(Number.isInteger(artista) && artista >= 0 && artista < e.artistas.length && aparelho, 'Escolha quem vai desenhar.');
    exigir(!e.aparelhos[artista], 'Esse desenhista já está com um celular.');
    exigir(!e.aparelhos.includes(aparelho), 'A outra metade é para o outro celular.');
    e.aparelhos[artista] = aparelho;
    if (e.artistas.every((_, i) => e.aparelhos[i])) e.fase = 'escolher';
  },
  // Faltou o segundo celular: a rodada vira um desenho comum.
  sozinho(e, { aparelho }, ctx) {
    naFase(e, 'passar');
    exigir(e.artistas.length > 1 && aparelho, 'Isso já passou.');
    e.artistas = [e.artistas[0]];
    e.aparelhos = [aparelho];
    e.fila[e.vez]--;
    e.fase = 'escolher';
    if (!oferecer(e, ctx)) abrirGaleria(e, { semPalavras: true });
  },
  assumir(e, { artista, aparelho }) {
    naFase(e, 'escolher', 'desenhar', 'roubo');
    exigir(Number.isInteger(artista) && artista >= 0 && artista < e.artistas.length && aparelho, 'Escolha quem vai desenhar.');
    exigir(!e.aparelhos.includes(aparelho), 'Este celular já está com o outro desenhista.');
    e.aparelhos[artista] = aparelho;
  },
  escolher(e, { valor, aparelho }, { vistas, agora }) {
    naFase(e, 'escolher');
    doArtista(e, aparelho);
    const palavra = [1, 2, 3].includes(valor) ? e.opcoes[valor] : null;
    exigir(palavra, 'Escolha uma das palavras.');
    vistas[palavra.texto] = agora;
    folhaNova(e);
    Object.assign(e, { palavra, opcoes: null, fase: 'desenhar', prazo: agora + TEMPO * 1000, metades: [] });
  },
  pular(e, { aparelho }, ctx) {
    naFase(e, 'escolher', 'desenhar');
    doArtista(e, aparelho);
    folhaNova(e);
    Object.assign(e, { fase: 'escolher', palavra: null, prazo: null, metades: [] });
    if (!oferecer(e, ctx)) abrirGaleria(e, { semPalavras: true });
  },
  // Nas quatro mãos cada um só conhece a sua metade: o ponto sai quando o mesmo time disse as duas.
  // `metades` guarda as do time da vez nas posições 0 e 1, e as do outro time em 2 e 3.
  metade(e, { aparelho, quem }) {
    naFase(e, 'desenhar');
    doArtista(e, aparelho);
    exigir(e.artistas.length > 1, 'Isso já passou.');
    exigir(['vez', 'outro'].includes(quem), 'Escolha o time que acertou.');
    const base = quem === 'outro' ? 2 : 0;
    e.metades[base + e.aparelhos.indexOf(aparelho)] = true;
    if (e.metades[base] && e.metades[base + 1]) terminar(e, quem);
  },
  acabou(e, { aparelho }) { naFase(e, 'desenhar'); doArtista(e, aparelho); Object.assign(e, { fase: 'roubo', prazo: null }); },
  tempo(e, _, { agora }) { exigir(e.fase === 'desenhar' && agora >= e.prazo, 'O tempo ainda não acabou.'); Object.assign(e, { fase: 'roubo', prazo: null, historico: [] }); },
  julgar(e, { quem, aparelho }) {
    naFase(e, 'desenhar', 'roubo');
    doArtista(e, aparelho);
    exigir(e.fase === 'roubo' || (quem !== 'ninguem' && e.artistas.length === 1), 'O desenho ainda não acabou.');
    terminar(e, quem);
  },
  // A palavra já apareceu na TV, então não dá para voltar ao desenho: só se troca quem acertou.
  corrigir(e, { quem }) {
    naFase(e, 'resultado');
    if (e.resultado.time !== null) e.pontos[e.resultado.time] -= e.resultado.pontos;
    e.galeria.pop();
    terminar(e, quem);
  },
  proxima(e, _, ctx) {
    naFase(e, 'resultado');
    if (Math.max(...e.pontos) >= META) return abrirGaleria(e);
    e.vez = oponente(e.vez);
    novaRodada(e, ctx);
  },
  votar(e, { id, folha }) {
    naFase(e, 'galeria');
    jogador(e, id);
    const g = e.galeria.find((x) => x.folha === folha);
    exigir(g, 'Escolha um desenho.');
    exigir(!g.artistas.includes(id), 'Vale votar só no desenho dos outros.');
    e.votos[id] = folha;
    // Quem só tem desenho próprio na galeria não precisa votar.
    if (e.jogadores.every((j) => e.votos[j.id] || e.galeria.every((x) => x.artistas.includes(j.id)))) ACOES.encerrarVotos(e);
  },
  encerrarVotos(e) { naFase(e, 'galeria'); e.fase = 'fim'; contarVitoria(e); },
  novoJogo(e) {
    exigir(e.fase !== 'cadastro', 'A sala já está pronta para começar.');
    Object.assign(e, partidaVazia(), { fase: 'cadastro' });
  },
  desfazer() { /* tratado em aplicar */ },
};
// Estas não têm volta: mexem em aparelho, ou a sala já viu a palavra.
const SEM_VOLTA = new Set(['abrir', 'assumir', 'sozinho', 'tempo', 'renomear', 'configurar', 'julgar', 'corrigir', 'iniciar', 'novoJogo']);

export function aplicar(estado, acao, ctx) {
  exigir(Object.hasOwn(ACOES, acao.tipo), 'Não entendi esse comando.');
  const agora = ctx.agora ?? Date.now(), contexto = { ...ctx, agora };
  const { historico, ...foto } = estado;
  let e;
  if (acao.tipo === 'desfazer') {
    const ultimo = historico.at(-1);
    exigir(ultimo, 'Não há o que desfazer.');
    e = structuredClone(ultimo.foto);
    e.historico = historico.slice(0, -1);
    // Quem segura o celular pode ter mudado desde então.
    if (e.rodada === estado.rodada) e.aparelhos = [...estado.aparelhos];
    if (e.prazo) e.prazo = agora + Math.max(FOLGA, e.prazo - ultimo.em);
    e.contador = estado.contador;
  } else {
    e = structuredClone(foto);
    e.historico = [...historico];
    ACOES[acao.tipo](e, acao, contexto);
    // Quem acertou já está na TV: depois do resultado, "desfazer" vira "corrigir".
    if (e.fase === 'resultado' && estado.fase !== 'resultado') e.historico = [];
    else if (SEM_VOLTA.has(acao.tipo)) { if (!['renomear', 'configurar', 'abrir', 'assumir'].includes(acao.tipo)) e.historico = []; }
    else e.historico = [...e.historico, { foto: structuredClone(foto), em: agora }].slice(-MAX_HISTORICO);
  }
  e.rev = estado.rev + 1;
  return e;
}

// Salas da 1.17.0, em que as pessoas eram ferramentas: cada uma vira um personagem e guarda o nome que tiver digitado.
export function completar(e) {
  if (!e.jogadores.some((j) => j.tipo)) return e;
  const livres = Object.keys(PERSONAGENS);
  const jogadores = e.jogadores.map(({ id, time, nome }, i) => ({ id, time, cor: livres[i], nome: /^(Lápis|Pincel|Giz|Carimbo)( de |$)/.test(nome) ? PERSONAGENS[livres[i]] : nome }));
  return { ...e, jogadores, historico: [] };
}

// As folhas que ainda podem aparecer; as outras podem ser jogadas fora.
export const folhasEmUso = (e) => new Set([e.folha, ...e.galeria.map((g) => g.folha), ...e.historico.map((h) => h.foto.folha)]);

const CORES = 6; // as de `CORES` em folha.js; 0 é a tinta do time, dos desenhos antigos
// Traço: { i: número do traço, a: artista, c: cor, g: grossura, p: [x, y, x, y...] }, numa folha de 1000 x 1000.
const comprimento = (p) => {
  let total = 0;
  for (let k = 2; k < p.length; k += 2) total += Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]);
  return total;
};
export const riscoCurto = (traco) => comprimento(traco.p) < RISCO_CURTO;
const inteiro = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;

// Recebe um pedaço de traço do celular. Devolve o que mandar para os outros aparelhos, ou null se não vale.
export function riscar(e, desenho, aparelho, m, agora = Date.now()) {
  if (e.fase !== 'desenhar' || agora > e.prazo || !podeDesenhar(e, aparelho) || m?.f !== e.folha) return null;
  const a = e.aparelhos.indexOf(aparelho), meus = desenho.filter((t) => t.a === a);
  if (m.t === 'desfazer') {
    // Com o número do traço, o pedido pode chegar repetido depois de uma queda sem apagar outro.
    const ultimo = meus.find((t) => t.i === m.i);
    if (!ultimo || (e.desafio === 'um-traco' && !riscoCurto(ultimo))) return null;
    desenho.splice(desenho.indexOf(ultimo), 1);
    return { t: 'desfazer', f: e.folha, a, i: ultimo.i };
  }
  if (m.t !== 'traco' || !inteiro(m.i, 1e6) || !inteiro(m.o, LIMITE_PONTOS) || m.o % 2 || !Array.isArray(m.p) || m.p.length % 2 || m.p.length > 2000 || !m.p.every((n) => inteiro(n, 1000))) return null;
  let traco = meus.find((t) => t.i === m.i);
  if (!traco) {
    if (m.o !== 0 || !m.p.length || desenho.length >= LIMITE_TRACOS) return null;
    if (e.desafio === 'um-traco' && meus.length) return null;
    traco = { i: m.i, a, c: inteiro(m.c, CORES) ? m.c : 0, g: m.g === 1 ? 1 : 0, p: [] };
    desenho.push(traco);
  }
  // Depois de uma queda o celular repete o traço inteiro: aproveita só o que falta.
  const falta = traco.p.length - m.o;
  if (falta < 0) return null;
  const novos = m.p.slice(falta);
  if (!novos.length || desenho.reduce((n, t) => n + t.p.length, 0) + novos.length > LIMITE_PONTOS) return null;
  const o = traco.p.length;
  traco.p.push(...novos);
  return { t: 'traco', f: e.folha, i: traco.i, a, c: traco.c, g: traco.g, o, p: novos };
}

export function premios(e) {
  const votos = {};
  for (const folha of Object.values(e.votos)) votos[folha] = (votos[folha] ?? 0) + 1;
  const mais = Math.max(0, ...Object.values(votos));
  const porArtista = {};
  for (const g of e.galeria) if (g.quem === 'vez') for (const id of g.artistas) porArtista[id] = (porArtista[id] ?? 0) + g.valor;
  const melhor = Math.max(0, ...Object.values(porArtista));
  return {
    votos,
    engracado: mais ? e.galeria.filter((g) => votos[g.folha] === mais).map((g) => g.folha) : [],
    traco: melhor ? { pontos: melhor, ids: Object.keys(porArtista).filter((id) => porArtista[id] === melhor).map(Number) } : null,
  };
}

// O que cada aparelho recebe. A palavra só sai daqui para o celular do desenhista ou depois do fim da rodada.
export function visao(e, papel, aparelho) {
  const { codigo, nome, rev, fase, jogadores, config, vitorias, pontos, rodada, vez, artistas, desafio, folha, metades, prazo, resultado, galeria, votos, semPalavras } = e;
  const v = {
    codigo, nome, rev, fase, jogadores, config, vitorias, pontos, rodada, vez, artistas, desafio, folha, prazo, resultado, galeria, votos, semPalavras,
    meta: META, tempo: TEMPO, metades: [0, 2].map((base) => artistas.map((_, i) => Boolean(metades[base + i]))), abertos: artistas.map((_, i) => Boolean(e.aparelhos[i])),
    valor: e.palavra?.valor ?? null, podeDesfazer: e.historico.length > 0,
  };
  if (fase === 'resultado') v.palavra = e.palavra.texto;
  if (fase === 'fim') v.premios = premios(e);
  if (papel !== 'celular' || !podeDesenhar(e, aparelho)) return v;
  v.eu = e.aparelhos.indexOf(aparelho);
  const dupla = artistas.length > 1;
  if (fase === 'escolher') v.segredo = { opcoes: Object.entries(e.opcoes).map(([valor, p]) => ({ valor: Number(valor), texto: dupla ? null : p.texto })) };
  if (fase === 'desenhar') v.segredo = { texto: dupla ? e.palavra.metades[v.eu] : e.palavra.texto };
  if (fase === 'roubo') v.segredo = { texto: e.palavra.texto };
  return v;
}
