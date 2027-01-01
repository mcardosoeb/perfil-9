// Regras do CARDOSO 9, sem rede nem disco: recebem o estado da mesa e devolvem outro.
// Só o acervo (ctx.acervo), a memória das cartas da sala, é alterado no lugar.
import { chave, guardarNoAcervo, marcarVista, MAX_GUARDADAS, novoAcervo, palavrasDe, podeSair, prontasDe, vistaEm, voltaEm } from './acervo.js';
import { categoriaDaPalavra } from '../public/js/pistas.js';
import { maiusculas } from '../public/js/palpite.js';
import { CATEGORIAS, NIVEIS, PISTAS } from './cartas.js';
import { PERGUNTAS_EXERCITO } from './perguntas-exercito.js';
import { PERGUNTAS_RIO } from './perguntas-rio.js';

// Os personagens da família. A chave fica gravada nas mesas; o desenho está em public/js/animais.js.
export const PERSONAGENS = { vermelho: 'Arara', azul: 'Luke', branco: 'Lua', amarelo: 'Flora', turquesa: 'Bob', cinza: 'Billy', laranja: 'Estela', marinho: 'Mimi', roxo: 'Sapo', verde: 'Jacaré' };
export const TAMANHOS = [40, 60, 80, 150]; // 150 é o modo extremo: mesmas regras, com tempestade no tabuleiro
export const TEMPOS = [0, 30, 60]; // segundos para o palpite; 0 = sem relógio
export const TEMPO_DA_FICHA = 30; // a ficha tem sempre relógio, mesmo com o do palpite desligado
export const MAX_JOGADORES = Object.keys(PERSONAGENS).length;
export const NUMEROS = 20; // números de cada carta: 16 pistas e 4 surpresas
export const PALAVRAS = 5; // palavras secretas de cada jogador em uma partida
export const MAX_LARES = 6; // residências ligadas na mesma partida a distância
const MAX_CONVERSA = 80; // palpites guardados na conversa
const LIMITE_DESFAZER = 12;
const REGRAS = 3; // muda quando uma partida em andamento não puder continuar na versão nova

// Surpresas misturadas às pistas. Quem abre uma não dá palpite nessa vez.
const SURPRESAS = [
  { tipo: 'anda', casas: 1 }, { tipo: 'anda', casas: 2 }, { tipo: 'anda', casas: 3 },
  { tipo: 'volta', casas: 1 }, { tipo: 'volta', casas: 2 }, { tipo: 'volta', casas: 3 },
  { tipo: 'perde' }, { tipo: 'perde' }, { tipo: 'ficha' }, { tipo: 'ficha' },
  { tipo: 'manda', casas: 2 }, { tipo: 'recua', casas: 2 },
];

// Modos temáticos (Rio de Janeiro e Exército): em cada carta, duas das quatro surpresas viram perguntas. Acertou, avança; errou, volta.
// O número gravado na sala é o da lista mais `de`, para as perguntas de um modo não se confundirem com as de outro.
export const PERGUNTAS = { rio: { de: 0, lista: PERGUNTAS_RIO }, exercito: { de: 1000, lista: PERGUNTAS_EXERCITO } };
const pergunta = (qual) => (qual < 1000 ? PERGUNTAS_RIO[qual] : PERGUNTAS_EXERCITO[qual - 1000]);
const PERGUNTAS_POR_CARTA = 2;
export const PERGUNTA_CERTA = 2, PERGUNTA_ERRADA = -1;

// O que cada um viveu na partida, para as medalhas do fim. menos: o menor número de pistas que precisou para acertar.
const feitosZerados = () => ({ surpresas: 0, azares: 0, menos: null });
const anotar = (j, muda) => { j.feitos = { ...feitosZerados(), ...j.feitos }; muda(j.feitos); };
const azar = (f) => { f.azares += 1; };

// Quem empata divide a medalha.
export function medalhas(jogadores) {
  const melhores = (nome, valor, porque) => {
    const notas = jogadores.map((j) => (j.feitos ? valor(j.feitos) : 0)), maior = Math.max(...notas);
    return maior > 0 ? [{ nome, porque: porque(maior), ids: jogadores.filter((_, i) => notas[i] === maior).map((j) => j.id) }] : [];
  };
  const vezes = (n) => `${n} ${n === 1 ? 'vez' : 'vezes'}`;
  return [
    ...melhores('Mais rápido', (f) => (f.menos ? NUMEROS + 1 - f.menos : 0), (n) => { const p = NUMEROS + 1 - n; return `acertou com ${p} ${p === 1 ? 'número aberto' : 'números abertos'}`; }),
    ...melhores('Mais azarado', (f) => f.azares, (n) => `voltou casas ou perdeu a vez ${vezes(n)}`),
    ...melhores('Rei das surpresas', (f) => f.surpresas, (n) => `abriu ${n} ${n === 1 ? 'ordem' : 'ordens'} do dia`),
  ];
}

// A distância não há leitor (e.leitor é null): o jogo mostra a pista, confere a palavra escrita, e todos dão palpite.
// "Lar" é a residência de onde a pessoa joga; "casa", neste arquivo, é sempre a do tabuleiro.
const novosLares = () => [{ id: 1, nome: 'Casa 1' }, { id: 2, nome: 'Casa 2' }];

// A palavra tem de ser igual. Só não contam o espaço, o hífen, o ponto e o artigo do começo.
const semArtigo = (t) => chave(maiusculas(t).trim().replace(/^(O|A|OS|AS|UM|UMA) +(?=\S)/, ''));
export const mesmaPalavra = (a, b) => semArtigo(a) === semArtigo(b);

export class ErroJogo extends Error {}
const exigir = (condicao, mensagem) => { if (!condicao) throw new ErroJogo(mensagem); };

export function novaSala(codigo, nome = `Sala ${codigo}`) {
  return {
    codigo, nome, regras: REGRAS, rev: 0, fase: 'cadastro',
    config: { casas: 60, mostrarPistas: false, tempo: 0, categorias: [...CATEGORIAS], nivel: 'todos', distancia: false, modo: '' },
    lares: novosLares(), principal: null, conversa: [], proximaMensagem: 1,
    jogadores: [], proximoId: 1, vitorias: {}, perguntadas: [], usadas: [], palavras: [], historico: [],
    ...rodadaVazia(),
  };
}

// Mesa gravada por uma versão com outras regras: ficam o código, os nomes e as vitórias, e a partida recomeça.
export function completar(e, ctx = null) {
  if (ctx) ctx = comAcervo(ctx);
  if (e.regras === REGRAS) {
    e.config.nivel ??= 'todos';
    e.config.distancia ??= false;
    // Sala de antes do modo Exército: era só ligar ou desligar o do Rio. O desfazer guardava o formato antigo.
    if (e.config.modo === undefined) { e.config.modo = e.config.rio ? 'rio' : ''; delete e.config.rio; e.historico = []; }
    e.perguntadas ??= [];
    e.fichaDe ??= null;
    e.lares ??= novosLares();
    e.principal ??= null;
    e.conversa ??= [];
    for (const j of e.jogadores) j.lar ??= e.lares[0].id;
    e.proximaMensagem ??= 1;
    if (ctx) separarCoisas(e, ctx.cartas);
    e.palavras = e.fase === 'cadastro' ? [] : e.palavras ?? []; // antes de começar, elas estão no acervo
    usarPersonagens(e);
    // A carta em jogo saiu do baralho: a mesa segue com outra.
    if (ctx && e.carta && !acharCarta(e, ctx.cartas)) {
      if (e.fase === 'fim') ACOES.novoJogo(e);
      else if (e.fase === 'resultado') ACOES.proximaRodada(e, {}, ctx);
      else prepararRodada(e, ctx);
      Object.assign(e, { historico: [], prazo: null, rev: e.rev + 1 });
    }
    return e;
  }
  const nova = { ...novaSala(e.codigo, e.nome), rev: e.rev + 1, vitorias: e.vitorias ?? {} };
  for (const { cor } of e.jogadores) if (PERSONAGENS[cor]) ACOES.adicionarJogador(nova, { cor });
  return nova;
}

// Mesa do tempo em que se digitava o nome: cada jogador vira o seu personagem e leva as vitórias.
function usarPersonagens(e) {
  const antigos = e.jogadores.filter((j) => j.nome !== PERSONAGENS[j.cor]);
  if (!antigos.length) return;
  for (const j of antigos) {
    const nome = PERSONAGENS[j.cor], ganhas = e.vitorias[j.nome];
    delete e.vitorias[j.nome];
    if (ganhas) e.vitorias[nome] = (e.vitorias[nome] ?? 0) + ganhas;
    j.nome = nome;
  }
  Object.assign(e, { historico: [], rev: e.rev + 1 });
}

// Mesa do tempo da categoria "coisa", que virou cinco: animal, comida, objeto, natureza e tradição.
function separarCoisas(e, cartas) {
  const COISAS = ['animal', 'comida', 'objeto', 'natureza', 'tradicao'];
  const novo = (id) => (id?.startsWith('coisa:') ? cartas.find((c) => c.resposta === id.slice(6))?.id ?? id : id);
  if (e.config.categorias.includes('coisa')) e.config.categorias = CATEGORIAS.filter((c) => e.config.categorias.includes(COISAS.includes(c) ? 'coisa' : c));
  e.usadas = e.usadas.map(novo);
  // O histórico do desfazer guarda os nomes antigos das cartas.
  if (novo(e.carta) !== e.carta || e.historico.some((h) => h.includes('coisa:'))) Object.assign(e, { carta: novo(e.carta), historico: [], rev: e.rev + 1 });
  for (const p of e.palavras ?? []) if (p.categoria === 'coisa') p.categoria = categoriaDaPalavra(p);
}

const comAcervo = (ctx) => ({ ...ctx, acervo: ctx.acervo ?? novoAcervo(), agora: ctx.agora ?? Date.now() });

function rodadaVazia() {
  return { rodada: 0, leitor: 0, vez: 0, carta: null, ordem: [], abertas: [], naVez: [], surpresa: null, resultado: null, vencedor: null, aparelho: null, prazo: null, puladas: 0, fichaDe: null };
}

function embaralhar(lista, sorteio) {
  const r = [...lista];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(sorteio() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

const acharCarta = (e, cartas) => cartas.find((c) => c.id === e.carta) ?? e.palavras.find((p) => p.id === e.carta);

// As cartas do baralho que podem sair nesta mesa. Fica de fora a palavra que alguém dela cadastrou.
// As de um modo temático só saem nele. São poucas, e por isso não seguem o nível nem as categorias escolhidas.
function baralhoDaMesa(e, ctx, niveis = [e.config.nivel], modo = e.config.modo) {
  const deles = new Set(e.jogadores.flatMap((j) => palavrasDe(ctx.acervo, j.cor)).map((p) => chave(p.resposta)));
  if (modo) return ctx.cartas.filter((c) => c.modo === modo && !deles.has(chave(c.resposta)));
  return ctx.cartas.filter((c) => !c.modo && e.config.categorias.includes(c.categoria) && (niveis.includes('todos') || niveis.includes(c.nivel)) && !deles.has(chave(c.resposta)));
}

function sortearCarta(e, ctx) {
  const escolher = (lista) => lista[Math.floor(ctx.sorteio() * lista.length)];
  const livre = (c) => !e.usadas.includes(c.id) && podeSair(ctx.acervo, c, ctx.agora);
  // A palavra que o leitor cadastrou sai só quando ele lê, porque ele já sabe a resposta.
  const dele = e.palavras.filter((p) => p.dono === e.jogadores[e.leitor]?.id && livre(p));
  if (dele.length) return porNaMesa(e, escolher(dele), ctx);
  // Acabaram as cartas do nível escolhido: antes de repetir uma, valem as dos outros níveis.
  const todas = baralhoDaMesa(e, ctx, ['todos'], '');
  let livres = baralhoDaMesa(e, ctx).filter(livre);
  if (!livres.length && e.config.modo) livres = baralhoDaMesa(e, ctx, undefined, '').filter(livre); // acabaram as do modo: vêm as outras
  if (!livres.length) livres = todas.filter(livre);
  // Acabaram as inéditas: valem as que já descansaram.
  if (!livres.length) livres = todas.filter((c) => !e.usadas.includes(c.id) && !voltaEm(ctx.acervo, c, ctx.agora));
  if (livres.length) {
    // Toda carta tem a mesma chance: sortear antes a categoria gastaria logo as que têm poucas.
    return porNaMesa(e, escolher(livres), ctx);
  }
  // Tudo saiu há menos de dois meses: para o jogo não parar, volta a que apareceu há mais tempo.
  const [antiga] = todas.filter((c) => c.id !== e.carta).sort((a, b) => vistaEm(ctx.acervo, a) - vistaEm(ctx.acervo, b));
  porNaMesa(e, antiga, ctx);
}

// Até 5 palavras de cada um entram na partida: primeiro as que nunca saíram, depois as que saíram há mais tempo.
function separarPalavras(e, ctx) {
  if (e.config.distancia) { e.palavras = []; return; } // sem leitor, quem cadastrou a palavra daria palpite nela
  e.palavras = e.jogadores.flatMap((j) => embaralhar(prontasDe(ctx.acervo, j.cor, ctx.agora), ctx.sorteio)
    .sort((a, b) => vistaEm(ctx.acervo, a) - vistaEm(ctx.acervo, b)).slice(0, PALAVRAS)
    .map(({ id, resposta, categoria, pistas }) => ({ id, dono: j.id, resposta, categoria, pistas })));
}

function porNaMesa(e, carta, ctx) {
  e.carta = carta.id;
  e.usadas.push(carta.id);
  const surpresas = embaralhar(SURPRESAS, ctx.sorteio).slice(0, NUMEROS - PISTAS);
  if (e.config.modo) for (let i = 0; i < PERGUNTAS_POR_CARTA; i++) surpresas[i] = novaPergunta(e, ctx);
  e.ordem = embaralhar([...Array(PISTAS).keys(), ...surpresas], ctx.sorteio); // número -> pista ou surpresa
}

// Pergunta de um modo temático. Só volta a sair depois de todas as outras. ops: a ordem das três opções na tela; a certa é a 0.
function novaPergunta(e, ctx) {
  const { de, lista } = PERGUNTAS[e.config.modo], todas = lista.map((_, i) => de + i);
  let livres = todas.filter((i) => !e.perguntadas.includes(i));
  if (!livres.length) { e.perguntadas = e.perguntadas.filter((i) => !todas.includes(i)); livres = todas; }
  const qual = livres[Math.floor(ctx.sorteio() * livres.length)];
  e.perguntadas.push(qual);
  return { tipo: 'pergunta', qual, ops: embaralhar([0, 1, 2], ctx.sorteio) };
}

function prepararRodada(e, ctx) {
  sortearCarta(e, ctx);
  Object.assign(e, { fase: 'passar', aparelho: null, abertas: [], naVez: [], surpresa: null, resultado: null, puladas: 0, fichaDe: null, vez: e.leitor === null ? (e.rodada - 1) % e.jogadores.length : proximaVez(e, e.leitor) });
}

function proximaVez(e, de) {
  let i = (de + 1) % e.jogadores.length;
  if (i === e.leitor) i = (i + 1) % e.jogadores.length;
  return i;
}

function mover(e, indice, passos, motivo) {
  const j = e.jogadores[indice];
  const de = j.pos;
  j.pos = Math.min(de + passos, e.config.casas);
  e.resultado.movimentos.push({ id: j.id, motivo, passos, de, para: j.pos });
  if (j.pos === e.config.casas && !e.vencedor) {
    e.vencedor = j.id;
    e.vitorias[j.nome] = (e.vitorias[j.nome] ?? 0) + 1;
  }
}

// Surpresa mexe no máximo até a penúltima casa: só se chega ao fim com acerto ou lendo a carta.
function empurrar(e, j, passos) {
  j.pos = Math.max(0, Math.min(j.pos + passos, e.config.casas - 1));
}

function encerrarRodada(e, indiceAcertou) {
  const abertas = e.abertas.length;
  e.surpresa = null;
  e.fichaDe = null;
  e.resultado = { acertou: null, abertas, movimentos: [] };
  if (indiceAcertou === null) {
    if (e.leitor !== null) mover(e, e.leitor, NUMEROS, 'ninguem');
  } else {
    const j = e.jogadores[indiceAcertou];
    j.acertos += 1;
    anotar(j, (f) => { f.menos = Math.min(f.menos ?? NUMEROS, abertas); });
    e.resultado.acertou = j.id;
    mover(e, indiceAcertou, Math.max(1, NUMEROS - abertas), 'acertou');
    if (!e.vencedor && e.leitor !== null) mover(e, e.leitor, abertas, 'leitor');
  }
  e.fase = e.vencedor ? 'fim' : 'resultado';
}

function passarVez(e) {
  if (e.abertas.length === NUMEROS) return encerrarRodada(e, null);
  Object.assign(e, { vez: proximaVez(e, e.vez), naVez: [], surpresa: null });
}

const texto = (t, maximo) => (typeof t === 'string' ? t.replace(/\s+/g, ' ').trim().slice(0, maximo) : '');
const idAparelho = (a) => (a.aparelho ? String(a.aparelho).slice(0, 40) : null);

const ACOES = {
  // Cadastro
  adicionarJogador(e, a) {
    exigir(e.fase === 'cadastro', 'A partida já começou.');
    exigir(Object.hasOwn(PERSONAGENS, a.cor), 'Escolha um personagem.');
    const nome = PERSONAGENS[a.cor];
    exigir(!e.jogadores.some((j) => j.cor === a.cor), `${nome} já está no jogo.`);
    e.jogadores.push({ id: e.proximoId++, nome, cor: a.cor, pos: 0, fichas: 0, acertos: 0, feitos: feitosZerados(), lar: e.lares[0].id });
  },
  removerJogador(e, a) {
    exigir(e.fase === 'cadastro', 'A partida já começou.');
    e.jogadores = e.jogadores.filter((j) => j.id !== a.id);
  },
  // As pistas chegam prontas do celular, que as buscou; aqui se confere só a forma.
  guardarPalavra(e, a, { acervo }) {
    exigir(e.fase === 'cadastro', 'As palavras só entram antes de começar.');
    const dono = e.jogadores.find((j) => j.id === a.jogador), resposta = texto(a.resposta, 40);
    exigir(dono, 'Esse jogador saiu da sala.');
    exigir(palavrasDe(acervo, dono.cor).length < MAX_GUARDADAS, `${dono.nome} já tem ${MAX_GUARDADAS} palavras guardadas. Tire alguma.`);
    exigir(resposta, 'Escreva uma palavra.');
    exigir(CATEGORIAS.includes(a.categoria), 'Categoria inválida.');
    const pistas = Array.isArray(a.pistas) ? a.pistas.map((p) => texto(p, 160)) : [];
    exigir(pistas.length === PISTAS && pistas.every(Boolean) && new Set(pistas).size === PISTAS, 'As pistas dessa palavra não estão completas.');
    exigir(chave(resposta), 'Escreva uma palavra.');
    exigir(!palavrasDe(acervo, dono.cor).some((p) => chave(p.resposta) === chave(resposta)), 'Você já guardou essa palavra.');
    exigir(!acervo.palavras.some((p) => chave(p.resposta) === chave(resposta)), 'Essa palavra não pode ser usada. Escolha outra.');
    guardarNoAcervo(acervo, dono.cor, { resposta, categoria: a.categoria, pistas });
  },
  removerPalavra(e, a, { acervo }) {
    exigir(e.fase === 'cadastro', 'As palavras só mudam antes de começar.');
    const dono = e.jogadores.find((j) => j.id === a.jogador);
    exigir(dono, 'Esse jogador saiu da sala.');
    acervo.palavras = acervo.palavras.filter((p) => p.cor !== dono.cor || p.id !== a.palavra);
  },
  // As cartas e as palavras voltam a ser inéditas. As palavras guardadas e as vitórias ficam.
  zerarVistas(e, a, { acervo }) {
    exigir(e.fase === 'cadastro', 'O histórico só zera antes de começar.');
    acervo.vistas = {};
  },
  subirJogador(e, a) {
    exigir(e.fase === 'cadastro', 'A partida já começou.');
    const i = e.jogadores.findIndex((j) => j.id === a.id);
    if (i > 0) [e.jogadores[i - 1], e.jogadores[i]] = [e.jogadores[i], e.jogadores[i - 1]];
  },
  configurar(e, a, { acervo }) {
    if (a.ineditas !== undefined) {
      exigir(e.fase === 'cadastro', 'As cartas só mudam antes de começar.');
      acervo.ineditas = a.ineditas === true;
    }
    if (a.casas !== undefined) {
      exigir(e.fase === 'cadastro', 'O tamanho só muda antes de começar.');
      exigir(TAMANHOS.includes(a.casas), 'Tamanho inválido.');
      e.config.casas = a.casas;
    }
    if (a.tempo !== undefined) {
      exigir(TEMPOS.includes(a.tempo), 'Tempo inválido.');
      e.config.tempo = a.tempo;
    }
    if (a.categoria !== undefined) {
      exigir(e.fase === 'cadastro', 'As categorias só mudam antes de começar.');
      exigir(CATEGORIAS.includes(a.categoria), 'Categoria inválida.');
      const atuais = e.config.categorias;
      const novas = CATEGORIAS.filter((c) => (c === a.categoria ? !atuais.includes(c) : atuais.includes(c)));
      exigir(novas.length, 'Deixe pelo menos uma categoria.');
      e.config.categorias = novas;
    }
    if (a.nivel !== undefined) {
      exigir(e.fase === 'cadastro', 'O nível só muda antes de começar.');
      exigir(a.nivel === 'todos' || NIVEIS.includes(a.nivel), 'Nível inválido.');
      e.config.nivel = a.nivel;
    }
    if (a.distancia !== undefined) {
      exigir(e.fase === 'cadastro', 'O modo só muda antes de começar.');
      e.config.distancia = a.distancia === true;
      e.principal = e.config.distancia ? idAparelho(a) : null;
    }
    if (a.mostrarPistas !== undefined) e.config.mostrarPistas = a.mostrarPistas === true;
    if (a.modo !== undefined) {
      exigir(a.modo === '' || Object.hasOwn(PERGUNTAS, a.modo), 'Modo inválido.');
      e.config.modo = a.modo; // no meio da partida, as cartas mudam na rodada seguinte
    }
  },
  iniciar(e, a, ctx) {
    exigir(e.fase === 'cadastro', 'A partida já começou.');
    exigir(e.jogadores.length >= 2, 'Escolha pelo menos 2 personagens.');
    Object.assign(e, rodadaVazia(), { rodada: 1, historico: [], usadas: [], conversa: [], leitor: e.config.distancia ? null : 0 });
    separarPalavras(e, ctx);
    prepararRodada(e, ctx);
  },
  novoJogo(e) {
    for (const j of e.jogadores) Object.assign(j, { pos: 0, fichas: 0, acertos: 0, feitos: feitosZerados() });
    Object.assign(e, rodadaVazia(), { fase: 'cadastro', palavras: [], historico: [], conversa: [] });
  },

  // Rodada
  abrirCarta(e, a) {
    exigir(e.fase === 'passar', 'A carta já está aberta.');
    e.fase = 'pistas';
    e.aparelho = e.config.distancia ? null : idAparelho(a);
  },
  // Outro celular da mesa passa a mostrar a carta (bateria acabou, trocou de mão).
  assumirCarta(e, a) {
    exigir(e.fase === 'pistas', 'Não há carta aberta.');
    e.aparelho = idAparelho(a);
  },
  // Carta difícil demais: sai outra, com o mesmo leitor e a mesma vez. Ninguém anda por causa dela.
  pularCarta(e, a, ctx) {
    exigir(e.fase === 'passar' || e.fase === 'pistas', 'Não há carta para pular.');
    exigir(!e.surpresa, 'Cumpra a ordem do dia antes de pular.');
    exigirSemFicha(e);
    sortearCarta(e, ctx);
    Object.assign(e, { abertas: [], naVez: [], puladas: (e.puladas ?? 0) + 1 });
  },
  abrirPista(e, a) {
    exigir(e.fase === 'pistas', 'Espere a carta ser aberta.');
    exigirSemFicha(e);
    exigir(!e.naVez.length, 'Agora é hora do palpite.');
    exigir(Number.isInteger(a.numero) && a.numero >= 1 && a.numero <= NUMEROS, 'Número inválido.');
    exigir(!e.abertas.includes(a.numero), 'Esse número já foi aberto.');
    e.abertas.push(a.numero);
    e.naVez = [a.numero];
    const item = e.ordem[a.numero - 1];
    if (typeof item === 'number') return;
    const j = e.jogadores[e.vez];
    e.surpresa = { ...item, numero: a.numero };
    if (item.tipo === 'anda') empurrar(e, j, item.casas);
    if (item.tipo === 'volta') empurrar(e, j, -item.casas);
    if (item.tipo === 'ficha') j.fichas += 1;
    anotar(j, (f) => { f.surpresas += 1; if (item.tipo === 'volta' || item.tipo === 'perde') azar(f); });
  },
  seguir(e, a) {
    exigir(e.fase === 'pistas' && e.surpresa, 'Não há surpresa aberta.');
    const { tipo, casas } = e.surpresa;
    exigir(tipo !== 'pergunta' || e.surpresa.marcada !== undefined, 'Responda à pergunta primeiro.');
    if (tipo === 'manda' || tipo === 'recua') {
      const alvo = e.jogadores.find((j) => j.id === a.id);
      exigir(alvo && alvo !== e.jogadores[e.vez], 'Escolha outro jogador.');
      empurrar(e, alvo, tipo === 'manda' ? casas : -casas);
      if (tipo === 'recua') anotar(alvo, azar);
    }
    passarVez(e);
  },
  // opcao: a posição na tela, de 0 a 2.
  responderPergunta(e, a) {
    exigir(e.fase === 'pistas' && e.surpresa?.tipo === 'pergunta', 'Não há pergunta aberta.');
    exigir(e.surpresa.marcada === undefined, 'Essa pergunta já foi respondida.');
    exigir([0, 1, 2].includes(a.opcao), 'Escolha uma das três respostas.');
    const j = e.jogadores[e.vez], certo = e.surpresa.ops[a.opcao] === 0;
    Object.assign(e.surpresa, { marcada: a.opcao, certo });
    empurrar(e, j, certo ? PERGUNTA_CERTA : PERGUNTA_ERRADA);
    if (!certo) anotar(j, azar);
  },
  errou(e) {
    exigirSemFicha(e);
    exigir(e.fase === 'pistas' && palpiteLiberado(e), 'Abra uma pista primeiro.');
    passarVez(e);
  },
  acertou(e) {
    exigirSemFicha(e);
    exigir(e.fase === 'pistas' && palpiteLiberado(e), 'Abra uma pista primeiro.');
    encerrarRodada(e, e.vez);
  },
  // A ficha de palpite vale fora da vez. Quem pede para usar tem um tempo para responder, e a rodada espera.
  pedirFicha(e, a) {
    exigirSemFicha(e);
    const i = conferirFicha(e, a.id);
    exigir(i !== e.vez || !e.naVez.length, `É a vez de ${e.jogadores[i].nome}: não precisa da ficha.`);
    e.fichaDe = a.id;
  },
  // Desistiu, ou foi toque sem querer: a ficha continua com ele.
  guardarFicha(e) {
    exigir(e.fichaDe, 'Ninguém está usando a ficha.');
    e.fichaDe = null;
  },
  // Errou: perde só a ficha, e a rodada segue de onde estava.
  usarFicha(e, a) {
    if (e.fichaDe !== a.id) exigirSemFicha(e);
    const i = conferirFicha(e, a.id);
    e.jogadores[i].fichas -= 1;
    e.fichaDe = null;
    if (a.certo === true) encerrarRodada(e, i);
  },
  proximaRodada(e, a, ctx) {
    exigir(e.fase === 'resultado', 'A rodada ainda não acabou.');
    if (e.leitor !== null) e.leitor = (e.leitor + 1) % e.jogadores.length;
    e.rodada += 1;
    prepararRodada(e, ctx);
  },

  // A distância: o aparelho principal diz quem está em cada residência, no cadastro e no começo de cada rodada.
  assumirPrincipal(e, a) { e.principal = idAparelho(a); },
  mudarDeLar(e, a) {
    exigirArrumacao(e);
    const j = e.jogadores.find((x) => x.id === a.id);
    exigir(j && e.lares.some((l) => l.id === a.lar), 'Escolha uma casa da lista.');
    j.lar = a.lar;
  },
  adicionarLar(e) {
    exigirArrumacao(e);
    exigir(e.lares.length < MAX_LARES, `São até ${MAX_LARES} casas.`);
    const id = Math.max(...e.lares.map((l) => l.id)) + 1;
    e.lares.push({ id, nome: `Casa ${id}` });
  },
  removerLar(e, a) {
    exigirArrumacao(e);
    exigir(e.lares.length > 2, 'São pelo menos 2 casas.');
    e.lares = e.lares.filter((l) => l.id !== a.lar);
    for (const j of e.jogadores) if (!e.lares.some((l) => l.id === j.lar)) j.lar = e.lares[0].id;
  },
  renomearLar(e, a) {
    exigirArrumacao(e);
    const lar = e.lares.find((l) => l.id === a.lar), nome = texto(a.nome, 18);
    exigir(lar && nome, 'Escreva o nome da casa.');
    lar.nome = nome;
  },
  // Palpite escrito. Fora da vez, gasta a ficha. Texto vazio: passou a vez sem arriscar.
  responder(e, a, { cartas }) {
    exigir(e.config.distancia, 'Nesta partida o leitor é que marca o palpite.');
    exigir(e.fase === 'pistas' && !e.surpresa, 'Abra uma pista primeiro.');
    const i = a.id === undefined ? e.vez : e.jogadores.findIndex((j) => j.id === a.id), j = e.jogadores[i];
    exigir(j, 'Esse jogador saiu da sala.');
    const escrito = texto(maiusculas(a.texto ?? ''), 40);
    // Quem ficou sem internet não escolhe nem o número: o aparelho principal passa a vez dele.
    const comFicha = e.fichaDe === j.id;
    if (!comFicha) exigirSemFicha(e);
    const naVez = !comFicha && i === e.vez && (e.naVez.length > 0 || (!escrito && e.principal === idAparelho(a)));
    exigir(naVez || comFicha, i === e.vez ? 'Escolha um número primeiro.' : `Agora é a vez de ${e.jogadores[e.vez].nome}.`);
    exigir(escrito || naVez, 'Escreva o palpite.');
    exigir(!escrito || !e.conversa.some((m) => m.rodada === e.rodada && m.puladas === e.puladas && m.texto && mesmaPalavra(m.texto, escrito)), `${escrito} já foi tentada nesta carta.`);
    const certo = escrito !== '' && mesmaPalavra(escrito, acharCarta(e, cartas).resposta);
    conversar(e, { jogador: j.id, lar: j.lar, texto: escrito, certo, ficha: comFicha });
    if (comFicha) { j.fichas -= 1; e.fichaDe = null; }
    if (certo) encerrarRodada(e, i);
    else if (naVez) passarVez(e);
  },
  // A distância não há leitor para marcar: quem deixa o tempo da ficha acabar perde a ficha. Qualquer aparelho avisa.
  fichaVenceu(e, a, ctx) {
    exigir(e.config.distancia && e.fichaDe && ctx.agora >= e.prazo, 'O tempo da ficha ainda não acabou.');
    const j = e.jogadores.find((x) => x.id === e.fichaDe);
    j.fichas -= 1;
    e.fichaDe = null;
    conversar(e, { jogador: j.id, lar: j.lar, texto: '', certo: false, ficha: true });
  },
};

const exigirSemFicha = (e) => exigir(!e.fichaDe, `Espere: ${e.jogadores.find((j) => j.id === e.fichaDe)?.nome} está usando a ficha de palpite.`);
function conferirFicha(e, id) {
  const i = e.jogadores.findIndex((j) => j.id === id);
  exigir(e.fase === 'pistas' && e.abertas.length && !e.surpresa, 'Agora não dá para usar a ficha.');
  exigir(i >= 0 && i !== e.leitor, 'O leitor não dá palpite.');
  exigir(e.jogadores[i].fichas > 0, `${e.jogadores[i].nome} não tem ficha.`);
  return i;
}
function conversar(e, fala) {
  e.conversa.push({ id: e.proximaMensagem++, rodada: e.rodada, puladas: e.puladas, numero: e.abertas.at(-1) ?? null, ...fala });
  e.conversa = e.conversa.slice(-MAX_CONVERSA);
}
const exigirArrumacao = (e) => exigir(e.config.distancia && ['cadastro', 'passar'].includes(e.fase), 'As casas só mudam antes de a rodada começar.');
// Quem joga de longe não mexe na partida dos outros: o cadastro e o começo da rodada são do aparelho principal,
// e cada residência só joga com quem está nela.
const DO_PRINCIPAL = ['adicionarJogador', 'removerJogador', 'subirJogador', 'zerarVistas', 'iniciar', 'novoJogo', 'abrirCarta', 'proximaRodada', 'mudarDeLar', 'adicionarLar', 'removerLar', 'renomearLar'];
const DO_LAR = ['abrirPista', 'seguir', 'responderPergunta', 'responder', 'pularCarta', 'pedirFicha', 'guardarFicha'];
function conferirDistancia(e, a) {
  exigir(!['errou', 'acertou', 'usarFicha', 'assumirCarta', 'desfazer'].includes(a.tipo), 'A distância, o jogo confere a palavra escrita.');
  const principal = e.principal === idAparelho(a);
  if (DO_PRINCIPAL.includes(a.tipo) || (a.tipo === 'configurar' && e.fase === 'cadastro')) exigir(principal, 'Quem cuida disso é o aparelho principal.');
  if (!DO_LAR.includes(a.tipo)) return;
  const id = a.tipo === 'guardarFicha' ? e.fichaDe : ['responder', 'pedirFicha'].includes(a.tipo) ? a.id : undefined;
  const j = id !== undefined ? e.jogadores.find((x) => x.id === id) : e.jogadores[e.vez];
  const socorro = principal && a.tipo === 'responder' && !a.texto; // o principal passa a vez de quem ficou sem internet
  exigir(!j || j.lar === a.lar || socorro, `Agora é a vez de ${j?.nome}, em ${e.lares.find((l) => l.id === j?.lar)?.nome}.`);
}

const palpiteLiberado = (e) => e.naVez.length > 0 && !e.surpresa;
const DESFAZ = ['abrirPista', 'seguir', 'responderPergunta', 'errou', 'acertou', 'usarFicha', 'pularCarta'];

const segundosDoPalpite = (e) => (e.fichaDe ? e.config.tempo || TEMPO_DA_FICHA : palpiteLiberado(e) ? e.config.tempo : 0);
// O relógio só avisa: quem marca acertou ou errou é sempre o leitor. A exceção é a ficha a distância (fichaVenceu).
function marcarPrazo(e, ctx) {
  const segundos = e.fase === 'pistas' ? segundosDoPalpite(e) : 0;
  e.prazo = segundos ? ctx.agora + segundos * 1000 : null;
  return e;
}

export function aplicar(estado, acao, contexto) {
  const ctx = comAcervo(contexto);
  if (estado.config.distancia) conferirDistancia(estado, acao);
  if (acao.tipo === 'desfazer') {
    exigir(estado.historico.length, 'Não há o que desfazer.');
    exigirSemFicha(estado);
    const volta = { ...JSON.parse(estado.historico.at(-1)), config: estado.config, palavras: estado.palavras, historico: estado.historico.slice(0, -1), rev: estado.rev + 1 };
    return marcarPrazo(volta, ctx);
  }
  exigir(Object.hasOwn(ACOES, acao.tipo), 'Ação desconhecida.');
  const { historico, palavras, ...semHistorico } = estado; // as palavras não mudam durante a partida
  const novo = structuredClone(estado);
  ACOES[acao.tipo](novo, acao, ctx);
  // O descanso conta de quando o leitor vê a resposta: ao abrir a carta, ou ao pular para outra já aberta.
  if (novo.fase === 'pistas' && (acao.tipo === 'abrirCarta' || novo.carta !== estado.carta)) marcarVista(ctx.acervo, acharCarta(novo, ctx.cartas), ctx.agora);
  if (DESFAZ.includes(acao.tipo) && !novo.config.distancia) novo.historico = [...historico, JSON.stringify(semHistorico)].slice(-LIMITE_DESFAZER);
  if (acao.tipo === 'proximaRodada') novo.historico = [];
  novo.rev = estado.rev + 1;
  if (!['configurar', 'assumirCarta', 'assumirPrincipal'].includes(acao.tipo)) marcarPrazo(novo, ctx);
  return novo;
}

// A resposta da pergunta só sai do servidor depois que alguém marca.
function verSurpresa(s) {
  if (s.tipo !== 'pergunta') return s;
  const [texto, ...resto] = pergunta(s.qual), respondida = s.marcada !== undefined;
  return { tipo: s.tipo, numero: s.numero, texto, opcoes: s.ops.map((i) => resto[i]), ...(respondida && { marcada: s.marcada, certo: s.certo, certa: s.ops.indexOf(0), depois: resto[3], casas: s.certo ? PERGUNTA_CERTA : -PERGUNTA_ERRADA }) };
}

// O que cada aparelho pode ver. A resposta só vai para o tabuleiro depois que a rodada acaba.
export function visao(e, papel, cartas, aparelho = null, contexto = {}) {
  const { aparelho: aparelhoLeitor, historico, usadas, ordem, proximoId, regras, carta: idCarta, palavras, principal, proximaMensagem, perguntadas, ...publico } = e;
  const carta = acharCarta(e, cartas);
  const v = {
    ...publico, podeDesfazer: historico.length > 0 && !e.fichaDe, segundos: segundosDoPalpite(e), podePalpitar: e.fase === 'pistas' && palpiteLiberado(e),
    categoria: carta?.categoria ?? null, palavraDe: carta?.dono ?? null, carta: null, pistaAtual: null, pistasLidas: [],
    surpresa: e.surpresa && verSurpresa(e.surpresa),
    souPrincipal: e.config.distancia && principal !== null && principal === aparelho,
  };
  if (e.fase === 'cadastro') {
    const ctx = comAcervo({ ...contexto, cartas }), baralho = baralhoDaMesa(e, ctx);
    v.palavras = Object.fromEntries(e.jogadores.map((j) => [j.id, prontasDe(ctx.acervo, j.cor, ctx.agora).length])); // quantas, nunca quais
    v.baralho = { prontas: baralho.filter((c) => podeSair(ctx.acervo, c, ctx.agora)).length, total: baralho.length, ineditas: ctx.acervo.ineditas, vistas: Object.keys(ctx.acervo.vistas).length };
  }
  if (e.fase === 'fim') v.medalhas = medalhas(e.jogadores);
  if (!carta) return v;
  const texto = (n) => carta.pistas[ordem[n - 1]] ?? null; // null: o número é uma surpresa
  const acabou = e.fase === 'resultado' || e.fase === 'fim';
  if (acabou) v.carta = { resposta: carta.resposta };
  if (e.config.distancia && e.fase === 'pistas') v.palavrasNaResposta = carta.resposta.split(/[ -]+/).length;
  if (v.podePalpitar) v.pistaAtual = { n: e.naVez.at(-1), texto: texto(e.naVez.at(-1)) }; // a pista da vez aparece também no tabuleiro
  if (e.config.mostrarPistas) v.pistasLidas = e.abertas.map((n) => ({ n, texto: texto(n) })).filter((p) => p.texto);
  // Só o celular que abriu a carta a recebe; em "passar", ainda trocando de mão, nem ele.
  if (papel === 'cartas' && !e.config.distancia && e.fase !== 'passar' && aparelhoLeitor === aparelho) {
    v.carta = { resposta: carta.resposta, pistas: ordem.map((_, i) => texto(i + 1)) };
  }
  return v;
}
