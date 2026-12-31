// Entrada de cada jogo: descobre qual é, se o aparelho é a TV ou o celular, e abre a tela certa.
import { abrirRecado } from '/js/recado.js';
import { achar, caminho, naCentral } from './catalogo.js';
import { nota } from './nota.js';
import { avisar, esc, figura, guardar, lembrar, topo } from './util.js';

const [id, papel] = location.pathname.replace(/^\/experimentar(?=\/)/, '').slice(1).split('/');
const jogo = achar(id), app = document.querySelector('#app');
document.title = jogo.pronto ? jogo.nome : `${jogo.nome} (em teste)`;
document.body.dataset.jogo = id;
document.querySelector('meta[name=theme-color]').content = jogo.cor;
const { style } = document.documentElement;
style.setProperty('--cor', jogo.cor);
style.setProperty('--tinta', jogo.tinta);
style.setProperty('--letra', `'${jogo.letra}'`);
const letra = new FontFace(jogo.letra, `url(/experimentar/fontes/${jogo.letra}.woff2)`, { display: 'swap' });
document.fonts.add(letra);
letra.load().catch(() => { /* fica a letra comum */ });
const estilo = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `/experimentar/jogos/${id}.css` });

document.addEventListener('click', (ev) => { if (ev.target.closest('.recado')) abrirRecado(naCentral(jogo)); });

function escolha() {
  const soUm = papel === 'um-celular', { frase, regras: lista } = soUm ? jogo.um : jogo;
  const regras = `<ol class="regras">${lista.map((r) => `<li>${esc(r)}</li>`).join('')}</ol>`;
  const ultima = lembrar('sala.' + id);
  app.className = 'capa';
  app.innerHTML = `${topo(jogo)}${jogo.pronto ? `<img class="arte" src="/jogos/${id}.jpg" width="1100" height="825" alt="">` : ''}<h1>${jogo.nome}</h1><p class="frase">${frase}</p>
    ${jogo.tela === 'tv' && !soUm ? `<div class="papeis">
      <a class="papel" href="${caminho(jogo)}/tv">${figura('television')}<b>Esta tela é a TV</b><span>TV, computador ou tablet: mostra o cenário.</span></a>
      <form class="papel" action="${caminho(jogo)}/celular">${figura('mobile-phone')}<b>Este é o meu celular</b><label>Código que aparece na TV<input name="sala" required pattern="[A-Za-z]{4}" maxlength="4" autocomplete="off" autocapitalize="characters" title="São 4 letras"></label><button>Entrar</button></form>
      <a class="papel" href="${caminho(jogo)}/um-celular">${figura('mobile-phone')}<b>Só temos um celular</b><span>${jogo.um.frase}</span></a></div>
      <p class="dica">${jogo.pronto ? 'Está sem companhia? Complete a sala com robôs.' : 'Para testar sozinho: abra a TV no computador, entre com o celular e complete com robôs.'}</p>` : '<div id="mesa"></div>'}
    <h2>Como se joga</h2>${regras}${nota(jogo)}`;
  const form = app.querySelector('form.papel');
  if (form) {
    if (ultima) form.sala.value = ultima;
    form.addEventListener('submit', (ev) => { ev.preventDefault(); location.href = `${form.getAttribute('action')}?sala=${form.sala.value.toUpperCase()}`; });
  }
}

// Dentro de uma função, e não solto no arquivo: navegador antigo de TV não aceita await fora de função.
async function abrir() {
  await new Promise((r) => { estilo.onload = estilo.onerror = r; document.head.append(estilo); });
  try {
    if (jogo.tela === 'um') {
      escolha();
      const [{ mesa }, modulo] = await Promise.all([import('./mesa.js'), import(`../jogos/${id}.js`)]);
      mesa(app, jogo, modulo, escolha);
    } else if (papel === 'um-celular' && jogo.um) {
      document.body.classList.add('no-celular');
      escolha();
      const [{ mesa }, modulo] = await Promise.all([import('./mesa.js'), import(`../jogos/${id}-um.js`)]);
      mesa(app, jogo, modulo, escolha);
    } else if (papel === 'tv' || papel === 'celular') {
      const [tela, modulo] = await Promise.all([import(`./${papel}.js`), import(`../jogos/${id}.js`)]);
      tela.abrir(app, jogo, modulo, guardar);
    } else escolha();
  } catch (erro) { console.error(erro); avisar('Não consegui abrir o jogo. Recarregue a página.'); }
}
abrir();
