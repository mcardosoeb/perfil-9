// Regras do CARDOSO 9, sem rede nem disco: recebem o estado da mesa e devolvem outro.
// Só o acervo (ctx.acervo), a memória das cartas da sala, é alterado no lugar.
import { chave, guardarNoAcervo, marcarVista, MAX_GUARDADAS, novoAcervo, palavrasDe, podeSair, prontasDe, vistaEm, voltaEm } from './acervo.js';
import { categoriaDaPalavra } from '../public/js/pistas.js';
import { CATEGORIAS, NIVEIS, PISTAS } from './cartas.js';

// Os personagens da família. A chave fica gravada nas mesas; o desenho está em public/js/animais.js.
export const PERSONAGENS = { vermelho: 'Arara', azul: 'Luke', branco: 'Lua', amarelo: 'Flora', turquesa: 'Bob', cinza: 'Billy', laranja: 'Estela', marinho: 'Mimi', roxo: 'Sapo', verde: 'Jacaré' };
export const TAMANHOS = [40, 60, 80, 150]; // 150 é o modo extremo: mesmas regras, com tempestade no tabuleiro
export const TEMPOS = [0, 30, 60]; // segundos para o palpite; 0 = sem relógio
export const MAX_JOGADORES = Object.keys(PERSONAGENS).length;
export const NUMEROS = 20; // números de cada carta: 16 pistas e 4 surpresas
export const PALAVRAS = 5; // palavras secretas de cada jogador em uma partida
const LIMITE_DESFAZER = 12;
const REGRAS = 3; // muda quando uma partida em andamento não puder continuar na versão nova

// Surpresas misturadas às pistas. Quem abre uma não dá palpite nessa vez.
const SURPRESAS = [
  { tipo: 'anda', casas: 1 }, { tipo: 'anda', casas: 2 }, { tipo: 'anda', casas: 3 },
  { tipo: 'volta', casas: 1 }, { tipo: 'volta', casas: 2 }, { tipo: 'volta', casas: 3 },
  { tipo: 'perde' }, { tipo: 'perde' }, { tipo: 'ficha' }, { tipo: 'ficha' },
  { tipo: 'manda', casas: 2 }, { tipo: 'recua', casas: 2 },
];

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

export class ErroJogo extends Error {}
const exigir = (condicao, mensagem) => { if (!condicao) throw new ErroJogo(mensagem); };

export function novaSala(codigo, nome = `Sala ${codigo}`) {
  return {
    codigo, nome, regras: REGRAS, rev: 0, fase: 'cadastro',
    config: { casas: 60, mostrarPistas: false, tempo: 0, categorias: [...CATEGORIAS], nivel: 'todos' },
    jogadores: [], proximoId: 1, vitorias: {}, usadas: [], palavras: [], historico: [],
    ...rodadaVazia(),
  };
}

// Mesa gravada por uma versão com outras regras: ficam o código, os nomes e as vitórias, e a partida recomeça.
export function completar(e, ctx = null) {
  if (ctx) ctx = comAcervo(ctx);
  if (e.regras === REGRAS) {
    e.config.nivel ??= 'todos';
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
  return { rodada: 0, leitor: 0, vez: 0, carta: null, ordem: [], abertas: [], naVez: [], surpresa: null, resultado: null, vencedor: null, aparelho: null, prazo: null, puladas: 0 };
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
function baralhoDaMesa(e, ctx, niveis = [e.config.nivel]) {
  const deles = new Set(e.jogadores.flatMap((j) => palavrasDe(ctx.acervo, j.cor)).map((p) => chave(p.resposta)));
  return ctx.cartas.filter((c) => e.config.categorias.includes(c.categoria) && (niveis.includes('todos') || niveis.includes(c.nivel)) && !deles.has(chave(c.resposta)));
}

function sortearCarta(e, ctx) {
  const escolher = (lista) => lista[Math.floor(ctx.sorteio() * lista.length)];
  const livre = (c) => !e.usadas.includes(c.id) && podeSair(ctx.acervo, c, ctx.agora);
  // A palavra que o leitor cadastrou sai só quando ele lê, porque ele já sabe a resposta.
  const dele = e.palavras.filter((p) => p.dono === e.jogadores[e.leitor].id && livre(p));
  if (dele.length) return porNaMesa(e, escolher(dele), ctx);
  // Acabaram as cartas do nível escolhido: antes de repetir uma, valem as dos outros níveis.
  const todas = baralhoDaMesa(e, ctx, ['todos']);
  let livres = baralhoDaMesa(e, ctx).filter(livre);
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
  e.palavras = e.jogadores.flatMap((j) => embaralhar(prontasDe(ctx.acervo, j.cor, ctx.agora), ctx.sorteio)
    .sort((a, b) => vistaEm(ctx.acervo, a) - vistaEm(ctx.acervo, b)).slice(0, PALAVRAS)
    .map(({ id, resposta, categoria, pistas }) => ({ id, dono: j.id, resposta, categoria, pistas })));
}

function porNaMesa(e, carta, ctx) {
  e.carta = carta.id;
  e.usadas.push(carta.id);
  const surpresas = embaralhar(SURPRESAS, ctx.sorteio).slice(0, NUMEROS - PISTAS);
  e.ordem = embaralhar([...Array(PISTAS).keys(), ...surpresas], ctx.sorteio); // número -> pista ou surpresa
}

function prepararRodada(e, ctx) {
  sortearCarta(e, ctx);
  Object.assign(e, { fase: 'passar', aparelho: null, abertas: [], naVez: [], surpresa: null, resultado: null, puladas: 0, vez: proximaVez(e, e.leitor) });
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
  e.resultado = { acertou: null, abertas, movimentos: [] };
  if (indiceAcertou === null) {
    mover(e, e.leitor, NUMEROS, 'ninguem');
  } else {
    const j = e.jogadores[indiceAcertou];
    j.acertos += 1;
    anotar(j, (f) => { f.menos = Math.min(f.menos ?? NUMEROS, abertas); });
    e.resultado.acertou = j.id;
    mover(e, indiceAcertou, Math.max(1, NUMEROS - abertas), 'acertou');
    if (!e.vencedor) mover(e, e.leitor, abertas, 'leitor');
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
    e.jogadores.push({ id: e.proximoId++, nome, cor: a.cor, pos: 0, fichas: 0, acertos: 0, feitos: feitosZerados() });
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
    if (a.mostrarPistas !== undefined) e.config.mostrarPistas = a.mostrarPistas === true;
  },
  iniciar(e, a, ctx) {
    exigir(e.fase === 'cadastro', 'A partida já começou.');
    exigir(e.jogadores.length >= 2, 'Escolha pelo menos 2 personagens.');
    Object.assign(e, rodadaVazia(), { rodada: 1, historico: [], usadas: [] });
    separarPalavras(e, ctx);
    prepararRodada(e, ctx);
  },
  novoJogo(e) {
    for (const j of e.jogadores) Object.assign(j, { pos: 0, fichas: 0, acertos: 0, feitos: feitosZerados() });
    Object.assign(e, rodadaVazia(), { fase: 'cadastro', palavras: [], historico: [] });
  },

  // Rodada
  abrirCarta(e, a) {
    exigir(e.fase === 'passar', 'A carta já está aberta.');
    e.fase = 'pistas';
    e.aparelho = idAparelho(a);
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
    sortearCarta(e, ctx);
    Object.assign(e, { abertas: [], naVez: [], puladas: (e.puladas ?? 0) + 1 });
  },
  abrirPista(e, a) {
    exigir(e.fase === 'pistas', 'Espere a carta ser aberta.');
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
    if (tipo === 'manda' || tipo === 'recua') {
      const alvo = e.jogadores.find((j) => j.id === a.id);
      exigir(alvo && alvo !== e.jogadores[e.vez], 'Escolha outro jogador.');
      empurrar(e, alvo, tipo === 'manda' ? casas : -casas);
      if (tipo === 'recua') anotar(alvo, azar);
    }
    passarVez(e);
  },
  errou(e) {
    exigir(e.fase === 'pistas' && palpiteLiberado(e), 'Abra uma pista primeiro.');
    passarVez(e);
  },
  acertou(e) {
    exigir(e.fase === 'pistas' && palpiteLiberado(e), 'Abra uma pista primeiro.');
    encerrarRodada(e, e.vez);
  },
  // A ficha de palpite vale fora da vez. Errou: perde só a ficha, e a rodada segue de onde estava.
  usarFicha(e, a) {
    const i = e.jogadores.findIndex((j) => j.id === a.id);
    exigir(e.fase === 'pistas' && e.abertas.length && !e.surpresa, 'Agora não dá para usar a ficha.');
    exigir(i >= 0 && i !== e.leitor, 'O leitor não dá palpite.');
    exigir(e.jogadores[i].fichas > 0, `${e.jogadores[i].nome} não tem ficha.`);
    e.jogadores[i].fichas -= 1;
    if (a.certo === true) encerrarRodada(e, i);
  },
  proximaRodada(e, a, ctx) {
    exigir(e.fase === 'resultado', 'A rodada ainda não acabou.');
    e.leitor = (e.leitor + 1) % e.jogadores.length;
    e.rodada += 1;
    prepararRodada(e, ctx);
  },
};

const palpiteLiberado = (e) => e.naVez.length > 0 && !e.surpresa;
const DESFAZ = ['abrirPista', 'seguir', 'errou', 'acertou', 'usarFicha', 'pularCarta'];

// O relógio só avisa: quem marca acertou ou errou é sempre o leitor.
function marcarPrazo(e, ctx) {
  const correndo = e.config.tempo && e.fase === 'pistas' && palpiteLiberado(e);
  e.prazo = correndo ? ctx.agora + e.config.tempo * 1000 : null;
  return e;
}

export function aplicar(estado, acao, contexto) {
  const ctx = comAcervo(contexto);
  if (acao.tipo === 'desfazer') {
    exigir(estado.historico.length, 'Não há o que desfazer.');
    const volta = { ...JSON.parse(estado.historico.at(-1)), config: estado.config, palavras: estado.palavras, historico: estado.historico.slice(0, -1), rev: estado.rev + 1 };
    return marcarPrazo(volta, ctx);
  }
  exigir(Object.hasOwn(ACOES, acao.tipo), 'Ação desconhecida.');
  const { historico, palavras, ...semHistorico } = estado; // as palavras não mudam durante a partida
  const novo = structuredClone(estado);
  ACOES[acao.tipo](novo, acao, ctx);
  // O descanso conta de quando o leitor vê a resposta: ao abrir a carta, ou ao pular para outra já aberta.
  if (novo.fase === 'pistas' && (acao.tipo === 'abrirCarta' || novo.carta !== estado.carta)) marcarVista(ctx.acervo, acharCarta(novo, ctx.cartas), ctx.agora);
  if (DESFAZ.includes(acao.tipo)) novo.historico = [...historico, JSON.stringify(semHistorico)].slice(-LIMITE_DESFAZER);
  if (acao.tipo === 'proximaRodada') novo.historico = [];
  novo.rev = estado.rev + 1;
  if (!['configurar', 'assumirCarta'].includes(acao.tipo)) marcarPrazo(novo, ctx);
  return novo;
}

// O que cada aparelho pode ver. A resposta só vai para o tabuleiro depois que a rodada acaba.
export function visao(e, papel, cartas, aparelho = null, contexto = {}) {
  const { aparelho: aparelhoLeitor, historico, usadas, ordem, proximoId, regras, carta: idCarta, palavras, ...publico } = e;
  const carta = acharCarta(e, cartas);
  const v = {
    ...publico, podeDesfazer: historico.length > 0, podePalpitar: e.fase === 'pistas' && palpiteLiberado(e),
    categoria: carta?.categoria ?? null, palavraDe: carta?.dono ?? null, carta: null, pistaAtual: null, pistasLidas: [],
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
  if (v.podePalpitar) v.pistaAtual = { n: e.naVez.at(-1), texto: texto(e.naVez.at(-1)) }; // a pista da vez aparece também no tabuleiro
  if (e.config.mostrarPistas) v.pistasLidas = e.abertas.map((n) => ({ n, texto: texto(n) })).filter((p) => p.texto);
  // Só o celular que abriu a carta a recebe; em "passar", ainda trocando de mão, nem ele.
  if (papel === 'cartas' && e.fase !== 'passar' && aparelhoLeitor === aparelho) {
    v.carta = { resposta: carta.resposta, pistas: ordem.map((_, i) => texto(i + 1)) };
  }
  return v;
}
