// Uma sala de jogo em teste: quem está nela, os robôs, o relógio e a partida. As regras de cada jogo ficam em public/experimentar/regras/,
// porque a versão de um celular só usa as mesmas, sem servidor (js/um.js).
// Cada jogo exporta: iniciar(ctx) -> estado; passar(g, dt, ctx); agir(g, j, acao, ctx) -> texto de erro ou nada;
// publico(g, ctx); privado(g, j, ctx); robo(g, j, ctx) -> ação ou nada; ritmo: [de, até] segundos entre as ações de um robô.
import pescaria from '../../public/experimentar/regras/pescaria.js';
import leilao from '../../public/experimentar/regras/leilao.js';

const REGRAS = { pescaria, leilao };
export const BICHOS = ['amarelo', 'laranja', 'azul', 'branco', 'turquesa', 'cinza', 'marinho', 'vermelho', 'roxo', 'verde'];
const NOMES_DE_ROBO = ['Robô Pinhão', 'Robô Vina', 'Robô Araucária', 'Robô Tainha', 'Robô Capivara', 'Robô Quati', 'Robô Mate', 'Robô Cuca'];

export function criarSala({ codigo, jogo, sorteio }) {
  const regras = REGRAS[jogo.id];
  let jogadores = [], g = null, fim = null, eventos = [], t = 0, partida = 0;
  let fase = 'sala';

  const ctx = {
    get n() { return jogadores.length; },
    get jogadores() { return jogadores; },
    get t() { return t; },
    sorteio,
    vistos: [], // o que já saiu nas partidas daqui, para não repetir; a TV lembra e manda ao abrir a sala
    um: (lista) => lista[Math.floor(sorteio() * lista.length)],
    entre: (a, b) => a + sorteio() * (b - a),
    baralhar: (lista) => { const l = [...lista]; for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(sorteio() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; } return l; },
    avisar: (nome, dados = {}) => { eventos.push({ nome, dados, para: null }); },
    avisarUm: (j, nome, dados = {}) => { if (!jogadores[j].robo) eventos.push({ nome, dados, para: jogadores[j].id }); },
    // placar: [{ j, valor }] do primeiro ao último; ou { titulo, texto, estrelas } quando todos jogam juntos.
    acabar(placar) { fim = placar; fase = 'fim'; },
  };
  const indice = (aparelho) => jogadores.findIndex((p) => p.id === aparelho);
  const nomeLimpo = (nome) => (typeof nome === 'string' ? nome.replace(/\s+/g, ' ').trim().slice(0, 14) : '');

  function comecar() {
    if (jogadores.length < jogo.min) return `Faltam jogadores: são pelo menos ${jogo.min}. Chame alguém ou complete com robôs.`;
    fim = null; t = 0; partida += 1; fase = 'jogo';
    g = regras.iniciar(ctx);
    for (const p of jogadores) p.proxima = ctx.entre(...regras.ritmo);
  }
  function voltar() { fase = 'sala'; g = null; fim = null; jogadores = jogadores.filter((p) => p.robo || p.ligado); }

  const GERAIS = {
    entrar({ nome, bicho }, aparelho) {
      if (!aparelho) return 'Entre pelo celular.';
      const limpo = nomeLimpo(nome), eu = indice(aparelho);
      if (!limpo) return 'Escreva o seu nome.';
      if (!BICHOS.includes(bicho)) return 'Escolha um bicho.';
      if (fase === 'jogo') return 'A partida já começou. Você entra na próxima.';
      const dono = jogadores.findIndex((p) => p.bicho === bicho);
      if (dono >= 0 && dono !== eu) {
        if (!jogadores[dono].robo) return 'Esse bicho já tem dono. Escolha outro.';
        jogadores[dono].bicho = BICHOS.find((b) => !jogadores.some((p) => p.bicho === b));
      }
      if (eu >= 0) Object.assign(jogadores[eu], { nome: limpo, bicho });
      else {
        if (jogadores.length >= jogo.max) {
          const robo = jogadores.findLastIndex((p) => p.robo);
          if (robo < 0) return 'A sala está cheia.';
          jogadores.splice(robo, 1);
        }
        jogadores.push({ id: aparelho, nome: limpo, bicho, robo: false, ligado: true });
      }
      if (fase === 'fim') voltar(); // o placar antigo não vale com gente nova
    },
    robo() {
      if (fase !== 'sala') return;
      if (jogadores.length >= jogo.max) return 'A sala está cheia.';
      const bicho = BICHOS.findLast((b) => !jogadores.some((p) => p.bicho === b)), nome = NOMES_DE_ROBO.find((n) => !jogadores.some((p) => p.nome === n));
      jogadores.push({ id: `robo-${bicho}`, nome, bicho, robo: true, ligado: true });
    },
    semRobos() { if (fase === 'sala') jogadores = jogadores.filter((p) => !p.robo); },
    vistos({ lista }, aparelho) { if (!aparelho && fase !== 'jogo' && Array.isArray(lista)) ctx.vistos.splice(0, Infinity, ...lista.filter((i) => Number.isInteger(i) && i >= 0 && i < 1000).slice(-100)); },
    comecar() { if (fase !== 'jogo') return comecar(); },
    recomecar(_, aparelho) { if (fase === 'jogo' && indice(aparelho) >= 0) return comecar(); }, // no meio da partida, só quem está nela
    voltar() { voltar(); },
  };

  return {
    codigo, jogo, voltar,
    get fase() { return fase; },
    get t() { return t; },
    ligar(aparelho, sim) {
      const p = jogadores[indice(aparelho)];
      if (!p) return;
      p.ligado = sim;
    },
    receber(papel, aparelho, acao) {
      if (Object.hasOwn(GERAIS, acao.tipo)) return GERAIS[acao.tipo](acao, aparelho);
      const j = indice(aparelho);
      if (fase !== 'jogo' || papel !== 'celular' || j < 0) return;
      return regras.agir(g, j, acao, ctx);
    },
    passar(dt) {
      if (fase !== 'jogo') return;
      t = Math.round((t + dt) * 1000) / 1000;
      regras.passar(g, dt, ctx);
      for (let j = 0; j < jogadores.length && fase === 'jogo'; j++) {
        const p = jogadores[j];
        if (!p.robo || t < p.proxima) continue;
        p.proxima = t + ctx.entre(...regras.ritmo);
        const acao = regras.robo(g, j, ctx);
        if (acao) regras.agir(g, j, acao, ctx);
      }
    },
    visao(papel, aparelho) {
      const j = indice(aparelho);
      return {
        jogo: jogo.id, codigo, fase, partida, eu: papel === 'tv' ? null : j,
        jogadores: jogadores.map(({ nome, bicho, robo, ligado }) => ({ nome, bicho, robo, ligado })),
        // O celular recebe só o que é dele; a TV, só o que todos podem ver.
        ...(fase === 'jogo' && (papel === 'tv' ? { g: regras.publico(g, ctx) } : j >= 0 && { g: regras.privado(g, j, ctx) })),
        ...(fase === 'fim' && { fim }),
      };
    },
    colherEventos() { const lista = eventos; eventos = []; return lista; },
  };
}
