// Escolha da sala: continuar uma que já existe, criar outra ou entrar com o código.
import { avisar, desenhar, esc, ICONES, miniatura } from './ui.js';
import { criarSala, listarSalas } from './conexao.js';

const cartas = (n) => (n ? `${n} ${n === 1 ? 'carta descansando' : 'cartas descansando'}` : 'todas as cartas prontas');
const cartao = (s) => `<li><button data-sala="${s.codigo}"><b>${esc(s.nome)}</b><small>${s.codigo}</small>
  <span>${s.emJogo ? `Continuar na rodada ${s.rodada}` : 'Sem partida em andamento'}, ${cartas(s.descansando)}</span>
  ${s.jogadores.length ? `<i>${s.jogadores.map((j) => miniatura(j.cor)).join('')}</i>` : ''}</button></li>`;

export function abrirSalas(app, { entrar, voltar, um = false }) {
  let fechada = false;
  const tela = (html) => desenhar(app, `<main class="entrada"><button class="redondo" data-voltar aria-label="Voltar">${ICONES.voltar}</button>${html}</main>`);

  async function lista() {
    tela('<h1>Escolha a sala</h1><p>Procurando as salas.</p>');
    let salas;
    try { salas = await listarSalas(); } catch {
      if (!fechada) tela('<h1>Sem conexão</h1><p>Confira a internet deste aparelho.</p><button class="botao grande" data-ver="lista">Tentar de novo</button>');
      return;
    }
    if (fechada) return;
    tela(`<h1>Escolha a sala</h1><p>${salas.length ? 'Cada sala guarda a partida, as vitórias e as cartas que já saíram.' : um ? 'Crie a sala da sua família. Ela guarda a partida, as vitórias e as cartas que já saíram.' : 'Crie a sala da sua família em um aparelho e entre com o código no outro. Só entra quem tem o código.'}</p>
      ${salas.length ? `<ul class="salas">${salas.map(cartao).join('')}</ul>` : ''}
      <button class="botao" data-ver="nova">Criar sala nova</button><button class="botao vazado" data-ver="codigo">Entrar com o código</button>`);
  }
  function nova() {
    tela(`<h1>Sala nova</h1><p>Ela começa do zero, com todas as cartas prontas para sair.</p>
      <form><input class="nome" name="nome" maxlength="24" required autocomplete="off" enterkeyhint="go" placeholder="Praia" aria-label="Nome da sala"><button class="botao grande">Criar sala</button></form>`);
    enviar(async (form) => entrar((await criarSala(form.nome.value)).codigo));
  }
  function codigo() {
    tela(`<h1>Código da sala</h1><p>São as 4 letras que aparecem no tabuleiro.</p>
      <form><input name="codigo" maxlength="4" minlength="4" pattern="[A-Za-z]{4}" required autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" aria-label="Código da sala"><button class="botao grande">Entrar</button></form>`);
    enviar((form) => entrar(form.codigo.value.toUpperCase()));
  }
  function enviar(fazer) {
    const form = app.querySelector('form'), botao = form.querySelector('button');
    form.onsubmit = async (ev) => {
      ev.preventDefault();
      botao.disabled = true;
      try { await fazer(form); } catch (erro) { avisar(erro instanceof TypeError ? 'Sem internet. Tente de novo.' : erro.message); }
      botao.disabled = false;
    };
    form.elements[0].focus();
  }

  const telas = { lista, nova, codigo };
  let atual = 'lista';
  const ver = (nome) => { atual = nome; telas[nome](); };
  function tocar(ev) {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.sala) entrar(b.dataset.sala);
    else if (b.dataset.ver) ver(b.dataset.ver);
    else if ('voltar' in b.dataset) atual === 'lista' ? voltar() : ver('lista');
  }
  app.addEventListener('click', tocar);
  ver('lista');
  return () => { fechada = true; app.removeEventListener('click', tocar); };
}
