// Entrada do app: escolhe entre início, tabuleiro e cartas.
import { avisar, desenhar, guardar, ICONES, ler, manterAcesa } from './ui.js';
import { criarMesa, mesaExiste } from './conexao.js';
import { abrirInicio } from './inicio.js';
import { abrirTabuleiro } from './tabuleiro.js';
import { abrirCartas } from './cartas.js';

const app = document.getElementById('app');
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

function mostrar() {
  const url = new URL(location.href);
  if (url.pathname === '/tabuleiro') return entrarTabuleiro();
  if (url.pathname === '/cartas') return entrarCartas(url.searchParams.get('mesa'));
  trocarTela(() => abrirInicio(app, { versao: VERSAO, mesa: ler('mesa'), ir }));
}

async function entrarTabuleiro(nova = false) {
  try {
    let mesa = nova ? null : ler('mesa');
    if (!mesa || !(await mesaExiste(mesa))) mesa = await criarMesa();
    guardar('mesa', mesa);
    if (location.pathname !== '/tabuleiro') return; // voltou enquanto carregava
    trocarTela(() => abrirTabuleiro(app, mesa, { sair: () => ir('/'), outraMesa: () => entrarTabuleiro(true) }));
  } catch (erro) { semRede(erro, () => entrarTabuleiro(nova)); }
}

async function entrarCartas(pedida) {
  try {
    const mesa = (pedida || ler('mesa') || '').toUpperCase();
    if (/^[A-Z]{4}$/.test(mesa) && (await mesaExiste(mesa))) {
      guardar('mesa', mesa);
      if (location.pathname !== '/cartas') return;
      if (pedida) history.replaceState(null, '', '/cartas');
      return trocarTela(() => abrirCartas(app, mesa, { sair: () => ir('/'), trocarMesa: () => trocarTela(pedirCodigo) }));
    }
    if (pedida) avisar('Não achei essa mesa. Confira o código no tabuleiro.');
    trocarTela(pedirCodigo);
  } catch (erro) { semRede(erro, () => entrarCartas(pedida)); }
}

function semRede(erro, repetir) {
  trocarTela(() => {
    desenhar(app, `<main class="entrada"><h1>Sem conexão com a mesa</h1><p>${erro instanceof TypeError ? 'Confira a internet deste aparelho.' : erro.message}</p>
      <button class="botao grande" id="repetir">Tentar de novo</button><button class="botao vazado" data-ir="/">Voltar ao início</button></main>`);
    document.getElementById('repetir').onclick = repetir;
  });
}

function pedirCodigo() {
  desenhar(app, `<main class="entrada"><button class="redondo" data-ir="/" aria-label="Voltar">${ICONES.voltar}</button>
    <h1>Código da mesa</h1><p>São as 4 letras que aparecem no tabuleiro.</p>
    <form id="codigo"><input name="mesa" maxlength="4" minlength="4" pattern="[A-Za-z]{4}" required autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" aria-label="Código da mesa">
    <button class="botao grande">Entrar</button></form></main>`);
  const form = document.getElementById('codigo');
  form.onsubmit = (ev) => { ev.preventDefault(); entrarCartas(form.mesa.value); };
  form.mesa.focus();
}

document.addEventListener('click', (ev) => {
  const alvo = ev.target.closest('[data-ir]');
  if (alvo) ir(alvo.dataset.ir);
});
document.addEventListener('pointerdown', () => { if (location.pathname !== '/') manterAcesa(); });
document.addEventListener('visibilitychange', () => { if (location.pathname !== '/') manterAcesa(); });
addEventListener('popstate', mostrar);
mostrar();
