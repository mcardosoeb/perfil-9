// Página do dono: entra com a senha, coloca e tira nomes da tarja do hub.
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

function listar(nomes) {
  $('h2').textContent = nomes.length ? `Na tarja: ${nomes.length}` : 'Ninguém na tarja ainda. Ela só aparece depois do primeiro nome.';
  $('#painel ul').replaceChildren(...nomes.map(({ id, nome, dia }) => {
    const li = document.createElement('li'), texto = document.createElement('span'), data = document.createElement('small'), tirar = document.createElement('button');
    data.textContent = dia.split('-').reverse().join('/');
    texto.append(nome, data);
    tirar.textContent = 'Tirar';
    tirar.setAttribute('aria-label', `Tirar ${nome}`);
    tirar.addEventListener('click', () => {
      if (!tirar.classList.contains('certeza')) {
        tirar.classList.add('certeza');
        tirar.textContent = 'Tirar mesmo?';
        setTimeout(() => { tirar.classList.remove('certeza'); tirar.textContent = 'Tirar'; }, 4000);
        return;
      }
      fazer(tirar, async () => { listar((await pedir('/tirar', { id })).nomes); aviso.textContent = `${nome} saiu da tarja.`; });
    });
    li.append(texto, tirar);
    return li;
  }));
}

async function abrir() {
  const { temSenha, dentro, nomes } = await pedir('/painel');
  const criando = !temSenha && !!criar;
  senha.hidden = dentro || (!temSenha && !criar);
  painel.hidden = !dentro;
  if (dentro) return listar(nomes);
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
abrir().catch((erro) => { aviso.textContent = erro.message; });
