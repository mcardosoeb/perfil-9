// Entrada do app: escolhe entre início, tabuleiro e cartas.
import { avisar, desenhar, guardar, ICONES, ler, manterAcesa } from './ui.js';
import { verSala } from './conexao.js';
import { abrirInicio } from './inicio.js';
import { abrirSalas } from './salas.js';
import { abrirTabuleiro } from './tabuleiro.js';
import { abrirCartas } from './cartas.js';

const TELAS = { '/tabuleiro': abrirTabuleiro, '/cartas': abrirCartas, '/um-celular': (app, mesa, acoes) => abrirCartas(app, mesa, { ...acoes, um: true }) };

const app = document.getElementById('app');
const INICIO = '/cardoso-9'; // a raiz do site é a escolha do jogo (hub.html)
const VERSAO = document.body.dataset.versao;
let fechar = null;

export function ir(caminho, trocar = false) {
  history[trocar ? 'replaceState' : 'pushState'](null, '', caminho);
  mostrar();
}

function trocarTela(fazer) {
  const mudar = () => { fechar?.(); fechar = null; app.ultimoHtml = null; fechar = fazer() ?? null; };
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(mudar);
  else mudar();
}

// A sala fica no endereço: recarregar a página volta para a mesma partida.
function mostrar() {
  const { pathname, searchParams } = new URL(location.href);
  if (Object.hasOwn(TELAS, pathname)) return entrar(pathname, searchParams.get('mesa'));
  trocarTela(() => abrirInicio(app, { versao: VERSAO, mesa: ler('mesa'), ir }));
}

async function entrar(tela, pedida) {
  const escolher = () => ir(tela);
  if (!pedida) return trocarTela(() => abrirSalas(app, { um: tela === '/um-celular', entrar: (codigo) => ir(`${tela}?mesa=${codigo}`), voltar: () => ir(INICIO) }));
  const endereco = location.href;
  try {
    const sala = /^[A-Z]{4}$/i.test(pedida) ? await verSala(pedida.toUpperCase()) : null;
    if (location.href !== endereco) return; // voltou enquanto carregava
    if (!sala) {
      avisar('Não achei essa sala. Confira o código.');
      return ir(tela, true);
    }
    guardar('mesa', sala.codigo);
    if (sala.codigo !== pedida) history.replaceState(null, '', `${tela}?mesa=${sala.codigo}`);
    const acoes = { sair: () => ir(INICIO), trocarSala: escolher };
    trocarTela(() => TELAS[tela](app, sala.codigo, acoes));
  } catch (erro) { semRede(erro, () => entrar(tela, pedida)); }
}

function semRede(erro, repetir) {
  trocarTela(() => {
    desenhar(app, `<main class="entrada"><h1>Sem conexão com a sala</h1><p>${erro instanceof TypeError ? 'Confira a internet deste aparelho.' : erro.message}</p>
      <button class="botao grande" id="repetir">Tentar de novo</button><button class="botao vazado" data-ir="${INICIO}">Voltar ao início</button></main>`);
    document.getElementById('repetir').onclick = repetir;
  });
}

document.addEventListener('click', (ev) => {
  const alvo = ev.target.closest('[data-ir]');
  if (alvo) ir(alvo.dataset.ir);
});
document.addEventListener('pointerdown', () => { if (location.pathname !== INICIO) manterAcesa(); });
document.addEventListener('visibilitychange', () => { if (location.pathname !== INICIO) manterAcesa(); });
addEventListener('popstate', mostrar);
mostrar();
