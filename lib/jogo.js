// Regras do CARDOSO 9. Funções puras: recebem o estado e devolvem outro, sem rede nem disco.
import { CATEGORIAS, PISTAS } from './cartas.js';

export const CORES = ['vermelho', 'azul', 'amarelo', 'verde', 'roxo', 'laranja', 'branco', 'rosa'];
export const TAMANHOS = [30, 45, 60];
export const TEMPOS = [0, 30, 60]; // segundos para o palpite; 0 = sem relógio
export const MAX_JOGADORES = 8;
export const FAROIS = 2;
const CONSOLO_LEITOR = 6; // ninguém acertou
const LIMITE_DESFAZER = 12;

const ESPECIAIS = {
  6: 'posto', 10: 'buraco', 14: 'farol', 19: 'carona', 23: 'buraco', 27: 'posto',
  33: 'farol', 37: 'buraco', 41: 'carona', 46: 'posto', 51: 'buraco', 55: 'farol',
};

export class ErroJogo extends Error {}
const exigir = (condicao, mensagem) => { if (!condicao) throw new ErroJogo(mensagem); };

export function casasEspeciais(casas) {
  return Object.fromEntries(Object.entries(ESPECIAIS).filter(([n]) => Number(n) < casas - 1));
}

export function novaSala(codigo) {
  return {
    codigo, rev: 0, fase: 'cadastro',
    config: { casas: 45, mostrarPistas: false, tempo: 0, categorias: [...CATEGORIAS] },
    jogadores: [], proximoId: 1, vitorias: {}, usadas: [], historico: [],
    ...rodadaVazia(),
  };
}

// Mesas gravadas por versões antigas ganham os campos que faltam.
export function completar(e) {
  const base = novaSala(e.codigo);
  const categorias = e.config.categorias?.filter((c) => CATEGORIAS.includes(c));
  const nova = { ...base, ...e, config: { ...base.config, ...e.config, categorias: categorias?.length ? categorias : [...CATEGORIAS] } };
  // As categorias mudaram na versão 1.1: a carta que estava na mesa pode não existir mais.
  const mapa = { gente: 'pessoa', objeto: 'coisa', natureza: 'coisa', sabor: 'coisa' };
  const trocar = (id) => id?.replace(/^\w+/, (c) => mapa[c] ?? c) ?? null;
  return { ...nova, carta: trocar(nova.carta), usadas: nova.usadas.map(trocar), historico: e.vitorias ? nova.historico : [] };
}

function rodadaVazia() {
  return { rodada: 0, leitor: 0, vez: 0, carta: null, ordem: [], abertas: [], naVez: [], farolLigado: false, resultado: null, vencedor: null, aparelho: null, prazo: null };
}

function embaralhar(lista, sorteio) {
  const r = [...lista];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(sorteio() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

function sortearCarta(e, ctx) {
  // Primeiro a categoria, depois a carta: assim todas saem com a mesma chance.
  const { categorias } = e.config;
  const categoria = categorias[Math.floor(ctx.sorteio() * categorias.length)];
  const baralho = ctx.cartas.filter((c) => c.categoria === categoria);
  let livres = baralho.filter((c) => !e.usadas.includes(c.id));
  if (!livres.length) { // a categoria acabou: recomeça, menos a carta que acabou de sair
    livres = baralho.filter((c) => c.id !== e.carta);
    e.usadas = e.usadas.filter((id) => !baralho.some((c) => c.id === id));
  }
  const carta = livres[Math.floor(ctx.sorteio() * livres.length)];
  e.carta = carta.id;
  e.usadas.push(carta.id);
  e.ordem = embaralhar([...Array(PISTAS).keys()], ctx.sorteio);
}

function prepararRodada(e, ctx) {
  sortearCarta(e, ctx);
  Object.assign(e, { fase: 'passar', aparelho: null, abertas: [], naVez: [], farolLigado: false, resultado: null, vez: proximaVez(e, e.leitor) });
}

function proximaVez(e, de) {
  let i = (de + 1) % e.jogadores.length;
  if (i === e.leitor) i = (i + 1) % e.jogadores.length;
  return i;
}

function mover(e, indice, passos, motivo) {
  const j = e.jogadores[indice];
  const { casas } = e.config;
  const m = { id: j.id, motivo, passos, de: j.pos, para: Math.min(j.pos + passos, casas), final: 0, evento: null };
  m.final = m.para;
  const evento = passos > 0 ? casasEspeciais(casas)[m.para] : null;
  if (evento) {
    m.evento = evento;
    if (evento === 'posto') m.final += 3;
    if (evento === 'buraco') m.final -= 2;
    if (evento === 'farol') j.farois += 1;
  }
  j.pos = m.final;
  e.resultado.movimentos.push(m);
  if (evento === 'carona') {
    // Quem está mais atrás ganha 3 casas, sem passar da penúltima e sem ativar casa especial.
    const ultimo = e.jogadores.filter((x) => x.id !== j.id).sort((a, b) => a.pos - b.pos)[0];
    const destino = Math.max(ultimo.pos, Math.min(ultimo.pos + 3, casas - 1));
    e.resultado.movimentos.push({ id: ultimo.id, motivo: 'carona', passos: destino - ultimo.pos, de: ultimo.pos, para: destino, final: destino, evento: null });
    ultimo.pos = destino;
  }
  if (j.pos >= casas && !e.vencedor) {
    e.vencedor = j.id;
    e.vitorias[j.nome] = (e.vitorias[j.nome] ?? 0) + 1;
  }
}

function encerrarRodada(e, indiceAcertou) {
  const abertas = e.abertas.length;
  e.resultado = { acertou: null, abertas, movimentos: [] };
  if (indiceAcertou === null) {
    mover(e, e.leitor, CONSOLO_LEITOR, 'ninguem');
  } else {
    const j = e.jogadores[indiceAcertou];
    j.acertos += 1;
    e.resultado.acertou = j.id;
    mover(e, indiceAcertou, PISTAS + 1 - abertas, 'acertou');
    if (!e.vencedor && abertas > 1) mover(e, e.leitor, abertas - 1, 'leitor');
  }
  e.fase = e.vencedor ? 'fim' : 'resultado';
}

const idAparelho = (a) => (a.aparelho ? String(a.aparelho).slice(0, 40) : null);
const limparNome = (n) => String(n ?? '').replace(/\s+/g, ' ').trim().slice(0, 14);

const ACOES = {
  // Cadastro
  adicionarJogador(e, a) {
    exigir(e.fase === 'cadastro', 'A partida já começou.');
    const nome = limparNome(a.nome);
    exigir(nome, 'Escreva o nome do jogador.');
    exigir(e.jogadores.length < MAX_JOGADORES, `O máximo é de ${MAX_JOGADORES} jogadores.`);
    exigir(!e.jogadores.some((j) => j.nome.toLowerCase() === nome.toLowerCase()), 'Já existe um jogador com esse nome.');
    const livres = CORES.filter((c) => !e.jogadores.some((j) => j.cor === c));
    const cor = livres.includes(a.cor) ? a.cor : livres[0];
    e.jogadores.push({ id: e.proximoId++, nome, cor, pos: 0, farois: FAROIS, acertos: 0 });
  },
  removerJogador(e, a) {
    exigir(e.fase === 'cadastro', 'A partida já começou.');
    e.jogadores = e.jogadores.filter((j) => j.id !== a.id);
  },
  subirJogador(e, a) {
    exigir(e.fase === 'cadastro', 'A partida já começou.');
    const i = e.jogadores.findIndex((j) => j.id === a.id);
    if (i > 0) [e.jogadores[i - 1], e.jogadores[i]] = [e.jogadores[i], e.jogadores[i - 1]];
  },
  configurar(e, a) {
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
    if (a.mostrarPistas !== undefined) e.config.mostrarPistas = a.mostrarPistas === true;
  },
  iniciar(e, a, ctx) {
    exigir(e.fase === 'cadastro', 'A partida já começou.');
    exigir(e.jogadores.length >= 2, 'Cadastre pelo menos 2 jogadores.');
    Object.assign(e, rodadaVazia(), { rodada: 1, historico: [] });
    prepararRodada(e, ctx);
  },
  novoJogo(e) {
    for (const j of e.jogadores) Object.assign(j, { pos: 0, farois: FAROIS, acertos: 0 });
    Object.assign(e, rodadaVazia(), { fase: 'cadastro', historico: [] });
  },

  // Rodada
  abrirCarta(e, a) {
    exigir(e.fase === 'passar', 'A carta já está aberta.');
    e.fase = 'pistas';
    e.aparelho = idAparelho(a);
  },
  // Outro celular da mesa passa a mostrar a carta (bateria acabou, trocou de mão).
  assumirCarta(e, a) {
    exigir(e.fase === 'pistas' || e.fase === 'ultima', 'Não há carta aberta.');
    e.aparelho = idAparelho(a);
  },
  trocarCarta(e, a, ctx) {
    exigir((e.fase === 'passar' || e.fase === 'pistas') && !e.abertas.length, 'Só dá para trocar antes da primeira pista.');
    sortearCarta(e, ctx);
  },
  abrirPista(e, a) {
    exigir(e.fase === 'pistas', 'Espere a carta ser aberta.');
    exigir(!e.naVez.length || (e.farolLigado && e.naVez.length === 1), 'Agora é hora do palpite.');
    exigir(Number.isInteger(a.numero) && a.numero >= 1 && a.numero <= PISTAS, 'Pista inválida.');
    exigir(!e.abertas.includes(a.numero), 'Essa pista já foi aberta.');
    e.abertas.push(a.numero);
    e.naVez.push(a.numero);
  },
  usarFarol(e) {
    const j = e.jogadores[e.vez];
    exigir(e.fase === 'pistas' && e.naVez.length === 1 && !e.farolLigado, 'O farol só vale depois da primeira pista da vez.');
    exigir(j.farois > 0, `${j.nome} não tem mais farol.`);
    exigir(e.abertas.length < PISTAS, 'Não há mais pistas para abrir.');
    j.farois -= 1;
    e.farolLigado = true;
  },
  errou(e) {
    exigir(e.fase === 'pistas' && palpiteLiberado(e), 'Abra uma pista primeiro.');
    if (e.abertas.length === PISTAS) { e.fase = 'ultima'; return; }
    Object.assign(e, { vez: proximaVez(e, e.vez), naVez: [], farolLigado: false });
  },
  acertou(e, a) {
    if (e.fase === 'ultima') {
      const i = e.jogadores.findIndex((j) => j.id === a.id);
      exigir(i >= 0 && i !== e.leitor, 'Escolha quem acertou.');
      return encerrarRodada(e, i);
    }
    exigir(e.fase === 'pistas' && palpiteLiberado(e), 'Abra uma pista primeiro.');
    encerrarRodada(e, e.vez);
  },
  ninguem(e) {
    exigir(e.fase === 'ultima', 'Ainda há pistas para abrir.');
    encerrarRodada(e, null);
  },
  proximaRodada(e, a, ctx) {
    exigir(e.fase === 'resultado', 'A rodada ainda não acabou.');
    e.leitor = (e.leitor + 1) % e.jogadores.length;
    e.rodada += 1;
    prepararRodada(e, ctx);
  },
};

const palpiteLiberado = (e) => e.naVez.length > 0 && !(e.farolLigado && e.naVez.length === 1);
const DESFAZ = ['abrirPista', 'usarFarol', 'errou', 'acertou', 'ninguem'];

// O relógio só avisa: quem marca acertou ou errou é sempre o leitor.
function marcarPrazo(e, ctx) {
  const correndo = e.config.tempo && e.fase === 'pistas' && palpiteLiberado(e);
  e.prazo = correndo ? (ctx.agora ?? Date.now()) + e.config.tempo * 1000 : null;
  return e;
}

export function aplicar(estado, acao, ctx) {
  if (acao.tipo === 'desfazer') {
    exigir(estado.historico.length, 'Não há o que desfazer.');
    const volta = { ...JSON.parse(estado.historico.at(-1)), config: estado.config, historico: estado.historico.slice(0, -1), rev: estado.rev + 1 };
    return marcarPrazo(volta, ctx);
  }
  exigir(Object.hasOwn(ACOES, acao.tipo), 'Ação desconhecida.');
  const { historico, ...semHistorico } = estado;
  const novo = structuredClone(estado);
  ACOES[acao.tipo](novo, acao, ctx);
  if (DESFAZ.includes(acao.tipo)) novo.historico = [...historico, JSON.stringify(semHistorico)].slice(-LIMITE_DESFAZER);
  if (acao.tipo === 'proximaRodada' || acao.tipo === 'trocarCarta') novo.historico = [];
  novo.rev = estado.rev + 1;
  if (!['configurar', 'assumirCarta'].includes(acao.tipo)) marcarPrazo(novo, ctx);
  return novo;
}

// O que cada aparelho pode ver. A resposta só vai para o tabuleiro depois que a rodada acaba.
export function visao(e, papel, cartas, aparelho = null) {
  const { aparelho: aparelhoLeitor, historico, usadas, ordem, proximoId, carta: idCarta, ...publico } = e;
  const carta = cartas.find((c) => c.id === idCarta);
  const v = {
    ...publico, podeDesfazer: historico.length > 0, podePalpitar: e.fase === 'pistas' && palpiteLiberado(e),
    especiais: casasEspeciais(e.config.casas), categoria: carta?.categoria ?? null, carta: null, pistasLidas: [],
  };
  if (!carta) return v;
  const texto = (n) => carta.pistas[ordem[n - 1]];
  const acabou = e.fase === 'resultado' || e.fase === 'fim';
  if (acabou) v.carta = { resposta: carta.resposta };
  if (e.config.mostrarPistas) v.pistasLidas = e.abertas.map((n) => ({ n, texto: texto(n) }));
  // Só o celular que abriu a carta a recebe; em "passar", ainda trocando de mão, nem ele.
  if (papel === 'cartas' && e.fase !== 'passar' && aparelhoLeitor === aparelho) {
    v.carta = { resposta: carta.resposta, pistas: ordem.map((_, i) => texto(i + 1)) };
  }
  return v;
}
