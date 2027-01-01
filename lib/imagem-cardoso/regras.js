// Regras do Imagem Cardoso e o que cada aparelho pode ver. Sem rede nem arquivos: a prévia usa este mesmo código.
// Começa no Início, com todos jogando. O dado de letras dá a categoria; quem acerta joga o dado de números, anda e continua.
import { tipoDaCasa } from '../../public/imagem-cardoso/tipos.js';

export { tipoDaCasa };
export const LETRAS = ['P', 'O', 'A', 'D', 'L', 'M'];
export const TEMPOS = [30, 60, 90, 120], TAMANHOS = [30, 50], FORMAS = ['mimica', 'desenho', 'sorteio'];
// Os mesmos do CARDOSO 9 (PERSONAGENS em lib/jogo.js); o teste confere.
export const PERSONAGENS = { vermelho: 'Arara', azul: 'Luke', branco: 'Lua', amarelo: 'Flora', turquesa: 'Bob', cinza: 'Billy', laranja: 'Estela', marinho: 'Mimi', roxo: 'Sapo', verde: 'Jacaré' };
export const MAX_EQUIPES = 4;
const POR_EQUIPE = 10, MINIMO = 2, MAX_HISTORICO = 12;

export class ErroJogo extends Error {}
const exigir = (certo, mensagem) => { if (!certo) throw new ErroJogo(mensagem); };
const sortear = (lista, sorteio) => lista[Math.floor(sorteio() * lista.length)];

const partidaVazia = () => ({
  vez: 0, jogada: 0, reps: [], aparelho: null, outros: [], tipo: null, letra: null, carta: null, forma: null, prazo: null,
  resultado: null, passo: null, folha: 0, placar: {},
});
export function novaSala(codigo, nome = '') {
  return {
    codigo, nome: nome || `Sala ${codigo}`, rev: 0, fase: 'cadastro', proximo: 3, contador: 0, vitorias: {}, historico: [],
    equipes: [{ id: 1, cor: 'amarelo', gente: [], casa: 0, fila: 0 }, { id: 2, cor: 'roxo', gente: [], casa: 0, fila: 0 }],
    config: { forma: 'mimica', tempo: 60, casas: 50, continua: true }, ...partidaVazia(),
  };
}

export const equipe = (e, id) => e.equipes.find((x) => x.id === id);
const achar = (e, id) => { const q = equipe(e, id); exigir(q, 'Essa equipe não está na sala.'); return q; };
const naFase = (e, ...fases) => exigir(fases.includes(e.fase), 'Isso já passou.');
const livres = (e) => Object.keys(PERSONAGENS).filter((c) => !e.equipes.some((q) => q.cor === c));
const daFila = (q) => q.gente[q.fila % q.gente.length];

// Quem representa: um da equipe da vez ou, quando todos jogam, um de cada equipe. A da vez vem primeiro.
function abrirVez(e) {
  const daVez = e.equipes[e.vez], tipo = tipoDaCasa(daVez.casa, e.config.casas);
  const jogam = tipo === 'comum' ? [daVez] : e.equipes.map((_, i) => e.equipes[(e.vez + i) % e.equipes.length]);
  Object.assign(e, { fase: 'vez', jogada: e.jogada + 1, tipo, aparelho: null, outros: [], letra: null, carta: null, forma: null, prazo: null, resultado: null });
  e.reps = jogam.map((q) => ({ equipe: q.id, id: daFila(q).id }));
}
const avancarFilas = (e) => { for (const r of e.reps) achar(e, r.equipe).fila += 1; };
const passarVez = (e) => { e.vez = (e.vez + 1) % e.equipes.length; abrirVez(e); };

// Carta que ninguém viu; se a categoria acabou, a que saiu há mais tempo. `vistas` é da sala: { 'P12': quando }.
function tirarCarta(e, { cartas, vistas, sorteio, agora }) {
  const chave = (n) => e.letra + n, todas = cartas.map((_, n) => n), novas = todas.filter((n) => !vistas[chave(n)]);
  e.carta = novas.length ? sortear(novas, sorteio) : todas.reduce((a, b) => (vistas[chave(b)] < vistas[chave(a)] ? b : a));
  vistas[chave(e.carta)] = agora;
  e.prazo = null;
  e.folha = ++e.contador;
  e.fase = 'carta';
}

function terminar(e, qual) {
  const q = qual === null ? null : achar(e, qual);
  exigir(!q || e.reps.some((r) => r.equipe === q.id), 'Nesta rodada só joga a equipe da vez.');
  const ganhou = Boolean(q) && q.casa === e.config.casas;
  Object.assign(e, { resultado: { equipe: qual, ganhou }, prazo: null, fase: ganhou ? 'fim' : q ? 'acertou' : 'errou' });
  if (q) e.placar[qual] = (e.placar[qual] ?? 0) + 1;
  if (ganhou) e.vitorias[q.cor] = (e.vitorias[q.cor] ?? 0) + 1;
}
function desmarcar(e) {
  const { equipe: qual, ganhou } = e.resultado;
  if (qual !== null) e.placar[qual] -= 1;
  if (ganhou) e.vitorias[equipe(e, qual).cor] -= 1;
}

const ACOES = {
  // ---- antes da partida
  novaEquipe(e, _, { sorteio }) {
    naFase(e, 'cadastro');
    exigir(e.equipes.length < MAX_EQUIPES, 'São até 4 equipes.');
    e.equipes.push({ id: e.proximo++, cor: sortear(livres(e), sorteio), gente: [], casa: 0, fila: 0 });
  },
  tirarEquipe(e, { equipe: id }) {
    naFase(e, 'cadastro');
    const q = achar(e, id);
    exigir(e.equipes.length > 2, 'São pelo menos 2 equipes.');
    e.equipes = e.equipes.filter((x) => x !== q);
  },
  trocarBicho(e, { equipe: id, cor }) {
    naFase(e, 'cadastro');
    const q = achar(e, id);
    exigir(Object.hasOwn(PERSONAGENS, cor), 'Escolha um personagem.');
    const dono = e.equipes.find((x) => x.cor === cor);
    if (dono) dono.cor = q.cor; // as duas equipes trocam entre si
    q.cor = cor;
  },
  adicionar(e, { equipe: id, nome }) {
    naFase(e, 'cadastro');
    const q = achar(e, id), limpo = typeof nome === 'string' ? nome.replace(/\s+/g, ' ').trim().slice(0, 16) : '';
    exigir(limpo, 'Escreva um nome.');
    exigir(q.gente.length < POR_EQUIPE, `Cada equipe tem até ${POR_EQUIPE} pessoas.`);
    exigir(!e.equipes.some((x) => x.gente.some((g) => g.nome.toLowerCase() === limpo.toLowerCase())), 'Já existe alguém com esse nome.');
    q.gente.push({ id: e.proximo++, nome: limpo });
  },
  remover(e, { id }) {
    naFase(e, 'cadastro');
    const q = e.equipes.find((x) => x.gente.some((g) => g.id === id));
    exigir(q, 'Essa pessoa não está na sala.');
    q.gente = q.gente.filter((g) => g.id !== id);
  },
  configurar(e, { forma, tempo, casas, continua }) {
    naFase(e, 'cadastro');
    if (FORMAS.includes(forma)) e.config.forma = forma;
    if (TEMPOS.includes(tempo)) e.config.tempo = tempo;
    if (TAMANHOS.includes(casas)) e.config.casas = casas;
    if (typeof continua === 'boolean') e.config.continua = continua;
  },
  zerarVistas(e, _, { vistas }) { naFase(e, 'cadastro'); for (const k of Object.keys(vistas)) delete vistas[k]; },
  iniciar(e, _, { sorteio }) {
    naFase(e, 'cadastro');
    exigir(e.equipes.every((q) => q.gente.length >= MINIMO), 'Cada equipe precisa de pelo menos 2 pessoas.');
    Object.assign(e, partidaVazia(), { vez: Math.floor(sorteio() * e.equipes.length) });
    for (const q of e.equipes) Object.assign(q, { casa: 0, fila: Math.floor(sorteio() * q.gente.length) });
    abrirVez(e);
  },

  // ---- a vez
  trocarRep(e, { equipe: id }) {
    naFase(e, 'vez');
    const r = e.reps.find((x) => x.equipe === id);
    exigir(r, 'Essa equipe não joga agora.');
    const q = achar(e, id);
    q.fila += 1;
    r.id = daFila(q).id;
  },
  // Joga o dado de letras, ou usa a categoria escolhida. A carta vai só para este celular.
  abrir(e, { aparelho, letra }, ctx) {
    naFase(e, 'vez');
    exigir(aparelho, 'Escolha quem vai representar.');
    if (e.tipo === 'escolha') exigir(LETRAS.includes(letra), 'Escolha a categoria.');
    e.letra = e.tipo === 'escolha' ? letra : sortear(LETRAS, ctx.sorteio);
    e.forma = e.config.forma === 'sorteio' ? sortear(['mimica', 'desenho'], ctx.sorteio) : e.config.forma;
    Object.assign(e, { aparelho, outros: [], passo: null });
    avancarFilas(e);
    tirarCarta(e, ctx);
  },
  // Quando todos jogam por mímica, quem representa as outras equipes pode ler a carta no próprio celular.
  verCarta(e, { aparelho }) {
    naFase(e, 'carta', 'valendo');
    exigir(e.reps.length > 1 && e.forma === 'mimica' && aparelho && aparelho !== e.aparelho, 'Nesta rodada só um celular vê a carta.');
    if (e.outros.includes(aparelho)) return;
    exigir(e.outros.length < e.reps.length - 1, 'Todos os representantes já estão com a carta.');
    e.outros.push(aparelho);
  },
  assumir(e, { aparelho }) {
    naFase(e, 'carta', 'valendo');
    exigir(aparelho, 'Escolha quem vai representar.');
    e.aparelho = aparelho;
    e.outros = e.outros.filter((a) => a !== aparelho);
  },
  pular(e, { aparelho }, ctx) { naFase(e, 'carta', 'valendo'); exigir(aparelho === e.aparelho, 'A carta está em outro celular.'); tirarCarta(e, ctx); },
  valer(e, { aparelho }, { agora }) {
    naFase(e, 'carta');
    exigir(aparelho === e.aparelho, 'A carta está em outro celular.');
    Object.assign(e, { fase: 'valendo', prazo: agora + e.config.tempo * 1000 });
  },
  // Quem faz mímica está com as mãos ocupadas: qualquer celular da sala marca o acerto.
  acertar(e, { equipe: id }) { naFase(e, 'valendo'); achar(e, id); terminar(e, id); },
  desistir(e) { naFase(e, 'valendo'); terminar(e, null); },
  tempo(e, _, { agora }) { exigir(e.fase === 'valendo' && agora >= e.prazo, 'O tempo ainda não acabou.'); terminar(e, null); },
  // A palavra já apareceu na TV: não dá para voltar à mímica, só trocar quem acertou.
  corrigir(e, { equipe: id = null }) { naFase(e, 'acertou', 'errou', 'fim'); desmarcar(e); terminar(e, id); },
  andar(e, _, { sorteio }) {
    naFase(e, 'acertou');
    const q = achar(e, e.resultado.equipe), dado = 1 + Math.floor(sorteio() * 6), de = q.casa;
    q.casa = Math.min(e.config.casas, de + dado); // não precisa do número exato para entrar no Fim
    e.passo = { equipe: q.id, dado, de, para: q.casa, jogada: e.jogada };
    e.vez = e.equipes.indexOf(q);
    // Quem chega ao Fim tenta ganhar na hora, mesmo sem a regra de continuar.
    if (e.config.continua || q.casa === e.config.casas) abrirVez(e); else passarVez(e);
  },
  seguir(e) { naFase(e, 'errou'); e.passo = null; passarVez(e); },
  novoJogo(e) {
    exigir(e.fase !== 'cadastro', 'A sala já está pronta para começar.');
    Object.assign(e, partidaVazia(), { fase: 'cadastro' });
    for (const q of e.equipes) q.casa = 0;
  },
};
const DESFAZ = new Set(['andar', 'seguir', 'trocarRep', 'remover', 'tirarEquipe']);

export function aplicar(estado, acao, ctx) {
  const contexto = { sorteio: Math.random, agora: Date.now(), ...ctx }, { historico, ...foto } = estado;
  let e;
  if (acao.tipo === 'desfazer') {
    exigir(historico.length, 'Não há o que desfazer.');
    e = { ...structuredClone(historico.at(-1)), historico: historico.slice(0, -1), contador: estado.contador };
  } else {
    exigir(Object.hasOwn(ACOES, acao.tipo), 'Não entendi esse comando.');
    e = { ...structuredClone(foto), historico: [] };
    ACOES[acao.tipo](e, acao, contexto);
    if (DESFAZ.has(acao.tipo)) e.historico = [...historico, structuredClone(foto)].slice(-MAX_HISTORICO);
  }
  e.rev = estado.rev + 1;
  return e;
}

// O que cada aparelho recebe. A palavra só sai daqui para quem representa ou depois do fim da rodada.
export function visao(e, papel, aparelho, cartas, vistas = {}) {
  const { historico, aparelho: dono, outros, carta, contador, ...v } = e;
  const palavra = carta === null ? null : cartas[carta][e.letra];
  Object.assign(v, { podeDesfazer: historico.length > 0, numero: carta === null ? null : carta + 1, cartas: cartas.length, usadas: Object.keys(vistas).length });
  if (['acertou', 'errou', 'fim'].includes(e.fase)) v.palavra = palavra;
  if (papel !== 'celular' || !aparelho || !['carta', 'valendo'].includes(e.fase)) return v;
  if (aparelho === dono) Object.assign(v, { dono: true, segredo: palavra });
  else if (outros.includes(aparelho)) v.segredo = palavra;
  return v;
}
