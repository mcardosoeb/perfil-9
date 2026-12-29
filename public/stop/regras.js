// Regras do Stop, sem tela: cada ação recebe o estado e devolve outro.
// Fases: carta (escolher o tema), pronto (esperando o botão do meio), vez (tempo correndo), rodada (alguém ganhou a carta) e fim.
export const LETRAS = [...'ABCDEFGHIJLMNOPRSTUV'];
export const LETRAS_DA_RODA = LETRAS.slice(0, -3); // sem T, U e V, para as teclas da roda ficarem maiores
export const MAX_JOGADORES = 8;

function embaralhar(lista, sorteio) {
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(sorteio() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}

// `vistas` são as cartas que já saíram neste aparelho: elas só voltam quando as outras acabarem.
export function novaPartida({ nomes, segundos = 10, meta = 3, totalCartas, vistas = [], letras = LETRAS, sorteio = Math.random }) {
  const todas = Array.from({ length: totalCartas }, (_, i) => i), jaSaiu = new Set(vistas);
  const baralho = [...embaralhar(todas.filter((i) => !jaSaiu.has(i)), sorteio), ...embaralhar(todas.filter((i) => jaSaiu.has(i)), sorteio)];
  return novaRodada({ jogadores: nomes.map((nome) => ({ nome, cartas: 0 })), segundos, meta, letras, baralho, comeca: Math.floor(sorteio() * nomes.length) });
}

// A carta usada vai para o fim do baralho.
const virar = (e) => ({ ...e, carta: e.baralho[0], baralho: [...e.baralho.slice(1), e.baralho[0]], tema: null, fase: 'carta' });

function novaRodada(e) {
  return virar({ ...e, dentro: e.jogadores.map((_, i) => i), vez: e.comeca, usadas: [], marcadas: [], pedir: 1, premio: 1, anterior: null, aviso: null, antes: null });
}

function proximo(e, dentro = e.dentro) {
  const n = e.jogadores.length;
  for (let i = 1; i <= n; i++) if (dentro.includes((e.vez + i) % n)) return (e.vez + i) % n;
  return e.vez;
}

export const letrasDe = (e) => e.letras ?? LETRAS; // partida guardada antes da 1.31 não diz
const falta = (e) => e.pedir - e.marcadas.length;

function sair(e, quem, motivo, origem = e) {
  const { antes: _, ...foto } = origem; // para desfazer: um passo só
  const dentro = e.dentro.filter((j) => j !== quem);
  const base = { ...e, dentro, marcadas: [], anterior: null, aviso: { quem, motivo }, antes: foto };
  if (dentro.length > 1) return { ...base, vez: quem === e.vez ? proximo(e, dentro) : e.vez, fase: 'pronto' };
  const [ganhador] = dentro, jogadores = e.jogadores.map((j, i) => (i === ganhador ? { ...j, cartas: j.cartas + e.premio } : j));
  return { ...base, jogadores, ganhador, fase: jogadores[ganhador].cartas >= e.meta ? 'fim' : 'rodada' };
}

const ACOES = {
  tema: (e, qual) => (e.fase === 'carta' && (qual === 0 || qual === 1) ? { ...e, tema: qual, fase: 'pronto' } : e),
  outraCarta: (e) => (e.fase === 'carta' ? virar(e) : e),
  comecar: (e) => (e.fase === 'pronto' ? { ...e, fase: 'vez', aviso: null, antes: null } : e),
  // Tocar de novo na letra marcada solta; tocar em outra troca a última.
  letra(e, l) {
    if (e.fase !== 'vez' || !letrasDe(e).includes(l) || e.usadas.includes(l)) return e;
    if (e.marcadas.includes(l)) return { ...e, marcadas: e.marcadas.filter((x) => x !== l) };
    return { ...e, marcadas: [...(falta(e) > 0 ? e.marcadas : e.marcadas.slice(0, -1)), l] };
  },
  passar(e) {
    if (e.fase !== 'vez' || falta(e) > 0) return e;
    const usadas = [...e.usadas, ...e.marcadas], seguinte = { ...e, usadas, marcadas: [], vez: proximo(e), anterior: { quem: e.vez, letras: e.marcadas } };
    if (letrasDe(e).length - usadas.length >= e.pedir) return seguinte;
    // Acabaram as letras e sobrou mais de um: carta nova, todas as letras de volta e uma resposta a mais por vez.
    return virar({ ...seguinte, usadas: [], anterior: null, pedir: e.pedir + 1, premio: e.premio + 1 });
  },
  acabouTempo: (e) => (e.fase === 'vez' ? sair(e, e.vez, 'tempo') : e),
  pausar: (e) => (e.fase === 'vez' ? { ...e, fase: 'pronto' } : e),
  // O grupo não aceitou a última resposta: a letra volta e quem respondeu sai da rodada.
  naoValeu(e) {
    if (!['vez', 'pronto'].includes(e.fase) || !e.anterior) return e;
    const { quem, letras } = e.anterior;
    return sair({ ...e, usadas: e.usadas.filter((l) => !letras.includes(l)) }, quem, 'resposta', e);
  },
  // Desfaz a última saída: a pessoa volta e a vez recomeça de onde estava.
  voltar: (e) => (e.antes ? { ...e.antes, fase: 'pronto', aviso: null, antes: null } : e),
  proximaRodada: (e) => (e.fase === 'rodada' ? novaRodada({ ...e, comeca: (e.comeca + 1) % e.jogadores.length }) : e),
};

export const agir = (estado, acao, valor) => ACOES[acao](estado, valor);
