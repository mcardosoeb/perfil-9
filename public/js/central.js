// Central do dono: entra com a senha, lê os recados que chegam dos jogos e cuida dos nomes da tarja do hub.
const $ = (s) => document.querySelector(s);
const senha = $('#senha'), painel = $('#painel'), novo = $('#novo'), aviso = $('#aviso');
const criar = new URLSearchParams(location.hash.slice(1)).get('criar');

async function pedir(rota, corpo) {
  const r = await fetch(`/api/apoio${rota}`, corpo && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })
    .catch(() => { throw new Error('Sem internet. Tente de novo.'); });
  const dados = await r.json().catch(() => ({}));
  if (r.status === 401) { await abrir(); throw new Error('Entre de novo com a senha.'); }
  if (!r.ok) throw new Error(dados.erro ?? 'Algo deu errado. Tente de novo.');
  return dados;
}

// Trava o botão enquanto o pedido não volta, para o toque duplo não valer duas vezes.
async function fazer(botao, tarefa) {
  botao.disabled = true;
  aviso.textContent = '';
  try { await tarefa(); } catch (erro) { aviso.textContent = erro.message; } finally { botao.disabled = false; }
}

// Tirar e apagar não têm volta: o botão pede um segundo toque.
function doisToques(botao, rotulo, tarefa) {
  botao.textContent = rotulo;
  botao.addEventListener('click', () => {
    if (botao.classList.contains('certeza')) return fazer(botao, tarefa);
    botao.classList.add('certeza');
    botao.textContent = `${rotulo} mesmo?`;
    setTimeout(() => { botao.classList.remove('certeza'); botao.textContent = rotulo; }, 4000);
  });
}

let recados = [];
const situacao = $('#situacao'), jogo = $('#jogo');
const quando = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' });
const criarNo = (tag, texto, classe = '') => Object.assign(document.createElement(tag), { textContent: texto, className: classe });

function listarRecados(lista = recados) {
  recados = lista;
  const abertos = recados.filter((r) => !r.resolvido).length;
  $('[data-aba=recados]').textContent = abertos ? `Recados (${abertos})` : 'Recados';
  const antes = jogo.value, nomes = [...new Set(recados.map((r) => r.jogo))].sort();
  jogo.replaceChildren(new Option('Todos os jogos', ''), ...nomes.map((n) => new Option(n, n)));
  jogo.value = nomes.includes(antes) ? antes : '';
  const mostrados = recados.filter((r) => r.resolvido === !!situacao.value && (!jogo.value || r.jogo === jogo.value));
  $('.vazio').textContent = mostrados.length ? '' : situacao.value ? 'Nenhum recado resolvido.' : 'Nenhum recado em aberto.';
  $('#recados ul').replaceChildren(...mostrados.map((r) => {
    const li = document.createElement('li'), topo = document.createElement('header'), acoes = document.createElement('div');
    topo.append(criarNo('b', r.tipo === 'erro' ? 'Erro' : 'Sugestão', r.tipo), criarNo('strong', r.jogo), ...(r.visto ? [] : [criarNo('i', 'Novo')]), criarNo('time', quando.format(r.em)));
    const resolver = criarNo('button', r.resolvido ? 'Reabrir' : 'Resolvido'), apagar = document.createElement('button');
    resolver.addEventListener('click', () => fazer(resolver, async () => listarRecados((await pedir('/recados/resolver', { id: r.id, resolvido: !r.resolvido })).recados)));
    doisToques(apagar, 'Apagar', async () => listarRecados((await pedir('/recados/apagar', { id: r.id })).recados));
    acoes.append(resolver, apagar);
    li.append(topo, criarNo('p', r.texto), criarNo('small', [r.nome && `De ${r.nome}`, r.aparelho, r.tela && `tela ${r.tela}`, `versão ${r.versao}`].filter(Boolean).join(' · ')), acoes);
    return li;
  }));
}
for (const filtro of [situacao, jogo]) filtro.addEventListener('change', () => listarRecados());
for (const aba of document.querySelectorAll('[data-aba]')) aba.addEventListener('click', () => {
  for (const b of document.querySelectorAll('[data-aba]')) { b.setAttribute('aria-pressed', String(b === aba)); $(`#${b.dataset.aba}`).hidden = b !== aba; }
  aviso.textContent = '';
});

function listar(nomes) {
  $('h2').textContent = nomes.length ? `Na tarja: ${nomes.length} (escondida na página inicial)` : 'Ninguém na tarja ainda. Ela está escondida na página inicial.';
  $('#apoiadores ul').replaceChildren(...nomes.map(({ id, nome, dia }) => {
    const li = document.createElement('li'), texto = document.createElement('span'), data = document.createElement('small'), tirar = document.createElement('button');
    data.textContent = dia.split('-').reverse().join('/');
    texto.append(nome, data);
    tirar.setAttribute('aria-label', `Tirar ${nome}`);
    doisToques(tirar, 'Tirar', async () => { listar((await pedir('/tirar', { id })).nomes); aviso.textContent = `${nome} saiu da tarja.`; });
    li.append(texto, tirar);
    return li;
  }));
}

const TELAS = {
  'cardoso-9': ['CARDOSO 9', ['Tabuleiro', '/tabuleiro?mesa='], ['Cartas', '/cartas?mesa=']],
  'traco-secreto': ['Traço Secreto', ['TV', '/traco-secreto/tv?sala='], ['Celular', '/traco-secreto/celular?sala=']],
};
function listarCasas(casas) {
  $('#casa ul').replaceChildren(...Object.entries(casas).filter(([, codigo]) => codigo).map(([j, codigo]) => {
    const [nome, ...telas] = TELAS[j], li = document.createElement('li'), texto = document.createElement('span');
    texto.append(nome, criarNo('small', `Código ${codigo}`));
    li.append(texto, ...telas.map(([rotulo, caminho]) => Object.assign(criarNo('a', rotulo), { href: caminho + codigo })));
    return li;
  }));
}

async function abrir() {
  const { temSenha, dentro, nomes, casas, recados: chegaram } = await pedir('/painel');
  const criando = !temSenha && !!criar;
  senha.hidden = dentro || (!temSenha && !criar);
  painel.hidden = !dentro;
  if (dentro) {
    listar(nomes);
    listarCasas(casas);
    listarRecados(chegaram);
    // Quem abriu já viu: some o número da página inicial, e a marca Novo fica até a próxima visita.
    if (chegaram.some((r) => !r.visto)) await pedir('/recados/vistos', { ate: chegaram[0].em });
    return;
  }
  if (senha.hidden) { aviso.textContent = 'A senha ainda não foi criada. Abra o link de criação.'; return; }
  senha.querySelector('p').textContent = criando ? 'Crie a sua senha, com 8 letras ou números, ou mais.' : 'Entre com a sua senha.';
  senha.querySelector('button').textContent = criando ? 'Criar senha' : 'Entrar';
  senha.senha.autocomplete = criando ? 'new-password' : 'current-password';
  senha.onsubmit = (ev) => {
    ev.preventDefault();
    fazer(senha.querySelector('button'), async () => {
      await pedir(criando ? '/senha' : '/entrar', { senha: senha.senha.value, codigo: criar });
      senha.reset();
      history.replaceState(null, '', location.pathname);
      await abrir();
    });
  };
}

const hoje = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
novo.dia.value = hoje();
novo.addEventListener('submit', (ev) => {
  ev.preventDefault();
  fazer(novo.querySelector('button'), async () => {
    const nome = novo.nome.value;
    listar((await pedir('/nomes', { nome, dia: novo.dia.value })).nomes);
    novo.nome.value = '';
    aviso.textContent = `${nome.trim()} já está na tarja.`;
  });
});
$('#sair').addEventListener('click', (ev) => fazer(ev.target, async () => { await pedir('/sair', {}); await abrir(); }));
document.addEventListener('visibilitychange', () => { if (!document.hidden && !painel.hidden) abrir().catch(() => { /* fica a lista de antes */ }); });
abrir().catch((erro) => { aviso.textContent = erro.message; });
