// Entrada: a tela grande vira a TV sozinha, e o celular vira o controle.
import { esc, guardar, ler, manterAcesa } from './comum.js';
import { conectar, criarSala, levarTodos, listarSalas, verSala } from './conexao.js';
import { abrirCelular, ICONES } from './celular.js';
import { abrirTv } from './tv.js';
import { abrirRecado } from '../../js/recado.js';

const app = document.getElementById('app'), RAIZ = '/traco-secreto';
const ehCelular = navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) <= 600;
let fechar = null;

function ir(caminho, trocar = false) {
  history[trocar ? 'replaceState' : 'pushState'](null, '', caminho);
  mostrar();
}
function montar(fazer) { fechar?.(); fechar = null; fechar = fazer() ?? null; }

async function mostrar() {
  const { pathname, searchParams, href } = new URL(location.href), pedida = searchParams.get('sala')?.toUpperCase();
  const naTv = searchParams.get('trocar')?.toUpperCase();
  if (pathname === `${RAIZ}/tv` && /^[A-Z]{4}$/.test(naTv ?? '')) return montar(() => escolherSala(naTv, '', 'tv'));
  if (pathname === `${RAIZ}/tv`) return telaTv(/^[A-Z]{4}$/.test(pedida ?? '') ? pedida : ler('traco-sala-tv'), href);
  if (pathname === `${RAIZ}/um-celular`) return telaUm(/^[A-Z]{4}$/.test(pedida ?? '') ? pedida : null, searchParams.get('de'), href);
  if (pathname !== `${RAIZ}/celular`) return ir(`${RAIZ}/${ehCelular ? 'celular' : 'tv'}`, true);
  if (!/^[A-Z]{4}$/.test(pedida ?? '')) return montar(() => escolherSala(searchParams.get('de')));
  const sala = await procurar(pedida, href);
  if (sala === undefined) return;
  if (!sala) return montar(() => escolherSala(null, 'Não achei essa sala. Confira o código na TV.'));
  montar(() => abrirCelular(app, (avisos) => conectar(sala.codigo, 'celular', { ...avisos, aoIr: irPara('celular'), aoPerder: () => ir(`${RAIZ}/celular`, true) }), {
    sair: () => ir(`${RAIZ}/celular`), trocarSala: () => ir(`${RAIZ}/celular?de=${sala.codigo}`),
  }));
}
// Um celular só: ele é a folha e o controle, e entra direto na última sala deste aparelho.
async function telaUm(codigo, de, endereco) {
  if (de) return montar(() => escolherSala(null, '', 'um-celular'));
  const sala = await procurar(codigo, endereco, async () => (codigo ? verSala(codigo) : (await listarSalas())[0] ?? criarSala('')));
  if (sala === undefined) return;
  if (!sala) return montar(() => escolherSala(null, 'Não achei essa sala. Confira o código.', 'um-celular'));
  if (!codigo) return ir(`${RAIZ}/um-celular?sala=${sala.codigo}`, true);
  montar(() => abrirCelular(app, (avisos) => conectar(codigo, 'celular', { ...avisos, aoIr: irPara('um-celular'), aoPerder: () => ir(`${RAIZ}/um-celular?de=1`, true) }), {
    um: true, sair: () => ir(`${RAIZ}/celular`), trocarSala: () => ir(`${RAIZ}/um-celular?de=1`),
  }));
}
const irPara = (tela) => (codigo) => ir(`${RAIZ}/${tela}?sala=${codigo}`, true);

// undefined: a pessoa já saiu desta tela, ou falta internet (e a tela diz isso).
async function procurar(codigo, endereco, buscar = verSala) {
  try {
    const sala = await buscar(codigo);
    return location.href === endereco ? sala : undefined;
  } catch (erro) {
    if (location.href !== endereco) return undefined;
    montar(() => {
      app.innerHTML = `<div class="celular neutro"><main><div class="meio"><h1>Sem conexão com a sala</h1><p>${erro instanceof TypeError ? 'Confira a internet deste aparelho. Ele tenta de novo sozinho.' : esc(erro.message)}</p></div></main></div>`;
      const tentar = setTimeout(mostrar, 4000);
      return () => clearTimeout(tentar);
    });
    return undefined;
  }
}

async function telaTv(codigo, endereco) {
  // Sem sala guardada: a última deste aparelho ou, na primeira vez, uma só dele. Nunca uma sala comum a outras famílias.
  if (!codigo) {
    const minha = await procurar(null, endereco, async () => (await listarSalas())[0] ?? criarSala(''));
    return minha && ir(`${RAIZ}/tv?sala=${minha.codigo}`, true);
  }
  const sala = await procurar(codigo, endereco);
  if (sala === undefined) return;
  if (!sala) {
    guardar('traco-sala-tv', '');
    return montar(() => escolherSala(null, codigo === 'CASA' ? 'A sala Casa agora tem um código próprio. Entre com ele ou crie uma sala nova.' : 'Não achei essa sala.', 'tv'));
  }
  guardar('traco-sala-tv', codigo);
  montar(() => abrirTv(app, (avisos) => conectar(codigo, 'tv', { ...avisos, aoIr: irPara('tv'), aoPerder: mostrar }), {
    controlar: () => ir(`${RAIZ}/celular?sala=${codigo}`), sozinho: () => ir(`${RAIZ}/um-celular?sala=${codigo}`), trocarSala: () => ir(`${RAIZ}/tv?trocar=${codigo}`), sair: () => { location.href = '/'; },
  }));
  manterAcesa();
}

// Salas guardadas. `de` é a sala de onde o aparelho veio: os outros aparelhos dela vão junto.
function escolherSala(de, recado = '', tela = 'celular') {
  app.innerHTML = `<div class="celular neutro"><header class="barra"><button class="redondo" data-t="voltar" aria-label="Voltar">${ICONES.voltar}</button><strong class="sala">Traço Secreto</strong></header>
    <main><h1>Escolha a sala</h1><p>${de ? `${tela === 'tv' ? 'Os celulares vão' : 'A TV vai'} junto para a sala escolhida.` : tela !== 'celular' ? 'Cada família joga na sua sala.' : 'Para entrar, aponte a câmera para o código na TV ou escolha abaixo.'}</p><p class="erro" role="alert">${esc(recado)}</p>
    ${de || tela !== 'celular' ? '' : '<button class="botao so-um" data-t="um">Jogar só com este celular<small>Sem TV: a folha é aqui, e o aparelho passa de mão em mão</small></button>'}
    <ul class="salas"></ul>
    <form data-f="codigo"><label>Código da sala<input name="valor" maxlength="4" minlength="4" pattern="[A-Za-z]{4}" required autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go"></label><button class="botao">Entrar</button></form>
    <form data-f="nova"><label>Sala nova<input name="valor" maxlength="24" required autocomplete="off" enterkeyhint="go" placeholder="Praia"></label><button class="botao claro">Criar</button></form>
    ${de || tela !== 'celular' ? '' : '<button class="discreto" data-t="tv">Usar este aparelho como TV</button>'}<button class="discreto" data-t="recado">Erro ou sugestão</button></main></div>`;
  const erro = app.querySelector('.erro'), lista = app.querySelector('.salas');
  let vivo = true;
  const falhar = (x) => { erro.textContent = x instanceof TypeError ? 'Sem internet. Tente de novo.' : x.message; };
  async function entrar(codigo) {
    try {
      if (!(await verSala(codigo))) throw new Error('Não achei essa sala. Confira o código na TV.');
      if (de && de !== codigo) await levarTodos(de, codigo);
      if (vivo) ir(`${RAIZ}/${tela}?sala=${codigo}`);
    } catch (x) { falhar(x); }
  }
  listarSalas().then((salas) => {
    if (vivo) lista.innerHTML = salas.map((s) => `<li><button data-sala="${s.codigo}"><b>${esc(s.nome)}</b><small>${s.codigo}</small><span>${s.emJogo ? `Continuar: Vermelho ${s.pontos[0]}, Azul ${s.pontos[1]}` : 'Sem partida em andamento'}${s.descansando ? `. ${s.descansando} ${s.descansando === 1 ? 'palavra descansando' : 'palavras descansando'}` : ''}</span></button></li>`).join('');
  }).catch(falhar);
  app.firstChild.onclick = (ev) => {
    const b = ev.target.closest('button');
    if (b?.dataset.sala) entrar(b.dataset.sala);
    else if (b?.dataset.t === 'voltar') { if (de) ir(`${RAIZ}/${tela}?sala=${de}`); else if (tela === 'um-celular') ir(`${RAIZ}/celular`); else location.href = '/'; } else if (b?.dataset.t === 'tv') ir(`${RAIZ}/tv`); else if (b?.dataset.t === 'um') ir(`${RAIZ}/um-celular`); else if (b?.dataset.t === 'recado') abrirRecado('traco-secreto');
  };
  for (const form of app.querySelectorAll('form')) form.onsubmit = async (ev) => {
    ev.preventDefault();
    const botao = form.querySelector('button'), valor = form.valor.value;
    botao.disabled = true;
    try { await entrar(form.dataset.f === 'nova' ? (await criarSala(valor)).codigo : valor.toUpperCase()); } catch (x) { falhar(x); }
    botao.disabled = false;
  };
  return () => { vivo = false; };
}

document.addEventListener('visibilitychange', () => { if (location.pathname === `${RAIZ}/tv`) manterAcesa(); });
addEventListener('popstate', mostrar);
mostrar();
