// Entrada: a tela grande vira a TV sozinha, e o celular vira o controle.
import { abrirRecado } from '../js/recado.js';
import { abrirCelular, ICONES } from './celular.js';
import { esc, guardar, ler, logo, manterAcesa } from './comum.js';
import { conectar, criarSala, listarSalas, recadoDe, verSala } from './conexao.js';
import { abrirTv } from './tv.js';

const app = document.getElementById('app'), RAIZ = '/imagem-cardoso', CODIGO = /^[A-Z]{4}$/;
const ehCelular = navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) <= 600;
const TELAS = ['tv', 'celular', 'um-celular'];
let fechar = null, vez = 0;

function ir(caminho, trocar = false) {
  history[trocar ? 'replaceState' : 'pushState'](null, '', RAIZ + caminho);
  mostrar();
}
function montar(fazer) { fechar?.(); fechar = null; fechar = fazer() ?? null; }
const sair = () => { location.href = '/'; };

async function mostrar() {
  const esta = ++vez, { pathname, searchParams } = new URL(location.href), tela = pathname.slice(RAIZ.length + 1);
  const pedida = searchParams.get('sala')?.toUpperCase();
  if (!TELAS.includes(tela)) return ir(ehCelular ? '/celular' : '/tv', true);
  if (searchParams.has('trocar')) return montar(() => escolherSala(tela));
  let sala;
  try {
    if (CODIGO.test(pedida ?? '')) sala = await verSala(pedida);
    else if (tela === 'celular') return montar(() => escolherSala(tela));
    else {
      // A última deste aparelho ou, na primeira vez, uma só dele. Nunca uma sala comum a outras famílias.
      const guardada = tela === 'tv' && ler('imagem-sala-tv');
      sala = (guardada && await verSala(guardada)) || (await listarSalas())[0] || await criarSala();
      if (esta === vez) ir(`/${tela}?sala=${sala.codigo}`, true);
      return undefined;
    }
  } catch (erro) {
    if (esta !== vez) return undefined;
    return montar(() => {
      app.innerHTML = `<div class="celular"><main class="aviso-inteiro"><h1>Sem conexão com a sala</h1><p>${erro instanceof TypeError ? 'Confira a internet deste aparelho. Ele tenta de novo sozinho.' : esc(erro.message)}</p></main></div>`;
      const tentar = setTimeout(mostrar, 4000);
      return () => clearTimeout(tentar);
    });
  }
  if (esta !== vez) return undefined;
  if (!sala) { if (tela === 'tv') guardar('imagem-sala-tv', ''); return montar(() => escolherSala(tela, 'Não achei essa sala. Confira o código na TV.')); }
  const trocarSala = () => ir(`/${tela}?trocar=1`), ligar = (papel) => (avisos) => conectar(sala.codigo, papel, { ...avisos, aoPerder: mostrar });
  if (tela === 'tv') {
    guardar('imagem-sala-tv', sala.codigo);
    manterAcesa();
    return montar(() => abrirTv(app, ligar('tv'), { controlar: () => ir(`/celular?sala=${sala.codigo}`), sozinho: () => ir(`/um-celular?sala=${sala.codigo}`), trocarSala, sair }));
  }
  return montar(() => abrirCelular(app, ligar('celular'), { um: tela === 'um-celular', trocarSala, sair }));
}

function escolherSala(tela, recado = '') {
  const celular = tela === 'celular';
  app.innerHTML = `<div class="celular"><header class="barra"><button class="redondo" data-t="voltar" aria-label="Voltar">${ICONES.voltar}</button><strong>${logo}</strong></header>
    <main class="entrada"><h1>${celular ? 'Ligue este celular à TV' : 'Escolha a sala'}</h1><p>${celular ? 'Abra o Imagem Cardoso na TV ou no tablet e aponte a câmera para o código que aparece nela. Ou digite as 4 letras:' : 'Digite o código, continue em uma sala deste aparelho ou crie outra.'}</p>
    <form><label for="codigo">Código da sala</label><div><input id="codigo" maxlength="4" pattern="[A-Za-z]{4}" required autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go"><button>Entrar</button></div><p class="recado ruim" role="alert">${esc(recado)}</p></form>
    <section class="salas" hidden><h2>Salas deste aparelho</h2><ul></ul></section>
    ${celular ? '<button class="opcao" data-t="um">Jogar só com este celular, sem TV</button><button class="opcao" data-t="tv">Usar este aparelho como TV</button>' : '<button class="opcao" data-t="nova">Criar sala nova</button>'}
    <button class="opcao" data-t="erro">Erro ou sugestão</button></main></div>`;
  let vivo = true;
  const aviso = app.querySelector('.recado'), form = app.querySelector('form'), campo = form.querySelector('input');
  const tentar = async (fazer) => { aviso.textContent = ''; try { await fazer(); } catch (erro) { if (vivo) aviso.textContent = recadoDe(erro); } };
  listarSalas().then((salas) => {
    if (!vivo || !salas.length) return;
    app.querySelector('.salas').hidden = false;
    app.querySelector('.salas ul').innerHTML = salas.map((s) => `<li><button data-sala="${s.codigo}"><b>${s.codigo}</b><span>${s.emJogo ? 'Continuar a partida' : s.jogadores ? `${s.jogadores} ${s.jogadores === 1 ? 'pessoa' : 'pessoas'} nas equipes` : 'Ninguém entrou ainda'}</span></button></li>`).join('');
  }).catch(() => { /* sem rede: o código ainda pode ser digitado */ });
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const codigo = campo.value.toUpperCase();
    tentar(async () => { if (!(await verSala(codigo))) throw new Error('Não achei essa sala. Confira o código na TV.'); if (vivo) ir(`/${tela}?sala=${codigo}`); });
  });
  app.firstChild.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (b?.dataset.sala) return ir(`/${tela}?sala=${b.dataset.sala}`);
    return ({
      voltar: () => (new URL(location.href).searchParams.has('trocar') ? history.back() : sair()), um: () => ir('/um-celular'), tv: () => ir('/tv'), erro: () => abrirRecado('imagem-cardoso'),
      nova: () => tentar(async () => { const { codigo } = await criarSala(); if (vivo) ir(`/${tela}?sala=${codigo}`); }),
    })[b?.dataset.t]?.();
  });
  return () => { vivo = false; };
}

document.addEventListener('visibilitychange', () => { if (location.pathname !== `${RAIZ}/celular`) manterAcesa(); });
addEventListener('popstate', mostrar);
mostrar();
