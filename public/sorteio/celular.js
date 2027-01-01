// O controle: cadastra os nomes e sorteia. Com `um`, o balde aparece aqui mesmo, sem TV.
import { abrirRecado } from '../js/recado.js';
import { criarSom } from '../traco-secreto/js/som.js';
import { criarBalde } from './balde.js';
import { acabou, calmo, esc, manterAcesa, noBalde, nomeDe, saiuAgora, SUSPENSE } from './comum.js';
import { SONS } from './tv.js';

export const ICONES = {
  voltar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};
const quantos = (n) => `${n} ${n === 1 ? 'nome' : 'nomes'}`;

export function abrirCelular(raiz, ligar, { um = false, trocarSala, sair }) {
  raiz.innerHTML = `<div class="celular${um ? ' um' : ''}"><header class="barra"><button class="redondo" data-t="sair" aria-label="Ver todos os jogos">${ICONES.voltar}</button><strong>Sorteio</strong><span class="ligacao"></span><button class="redondo" data-t="menu" aria-label="Menu">${ICONES.menu}</button></header>
    ${um ? '<div class="balde-aqui"></div>' : ''}
    <main><form><label for="nomes">Nomes para o balde</label><div><textarea id="nomes" rows="1" required autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Nome"></textarea><button>Pôr no balde</button></div><p class="dica-lista">Dá para colar uma lista, com um nome em cada linha.</p><p class="recado" role="status"></p></form>
      <section class="balde-lista"></section><section class="saidos"></section></main>
    <footer><p class="ultimo" aria-live="polite"></p><button class="sortear" data-t="sortear">Sortear</button></footer>
    <div class="janela" hidden><div class="corpo" role="dialog" aria-label="Menu"></div></div></div>`;
  const tela = raiz.firstChild, $ = (s) => tela.querySelector(s), campo = $('textarea'), recado = $('.recado'), janela = $('.janela'), botao = $('.sortear'), ultimo = $('.ultimo'), ligacao = $('.ligacao');
  let e = null, suspense = null, ocupado = false, caiu = false;
  const som = um ? criarSom(true, SONS) : null, balde = um ? criarBalde($('.balde-aqui'), { largura: 1000, som }) : null;
  const trocar = (el, html) => { if (el.antes !== html) { el.antes = html; el.innerHTML = html; } };
  const dizer = (texto, ruim = false) => { recado.textContent = texto; recado.classList.toggle('ruim', ruim); };

  function pintar() {
    if (!e) return;
    // Enquanto o papel abre, o nome que saiu não aparece em lugar nenhum daqui.
    const saiu = suspense ? e.saiu.slice(0, -1) : e.saiu, balde = noBalde({ ...e, saiu }), fim = acabou(e) && !suspense;
    ligacao.textContent = caiu ? 'Sem conexão' : um ? '' : e.conectados.tv ? 'TV ligada' : 'TV desligada';
    ligacao.classList.toggle('ruim', caiu || (!um && !e.conectados.tv));
    trocar($('.balde-lista'), `<h2>No balde <b>${balde.length}</b></h2>${balde.length ? `<ul>${balde.map((n) => `<li><span>${esc(n.nome)}</span><button data-tirar="${n.id}" aria-label="Tirar ${esc(n.nome)}"${suspense ? ' disabled' : ''}>${ICONES.x}</button></li>`).join('')}</ul>` : `<p>${fim ? 'O balde está vazio.' : 'Escreva os nomes acima. Eles entram no balde na hora.'}</p>`}`);
    trocar($('.saidos'), saiu.length ? `<h2>Já saíram <b>${saiu.length}</b></h2><ol>${saiu.map((id) => `<li>${esc(nomeDe(e, id))}</li>`).join('')}</ol>` : '');
    const agora = saiu[saiu.length - 1];
    trocar(ultimo, suspense ? (um ? 'Abrindo o papelzinho' : 'Abrindo o papelzinho na TV') : fim ? `Saiu <b>${esc(nomeDe(e, agora))}</b>. Todos os nomes saíram.` : agora ? `Saiu <b>${esc(nomeDe(e, agora))}</b>` : balde.length ? `${quantos(balde.length)} no balde` : 'O balde está vazio');
    botao.textContent = fim ? 'Começar de novo' : saiu.length ? 'Sortear o próximo' : 'Sortear';
    botao.dataset.t = fim ? 'recomecar' : 'sortear';
    botao.disabled = Boolean(suspense) || ocupado || caiu || (!fim && !balde.length);
  }
  async function agir(tipo, dados) {
    if (ocupado) return null;
    ocupado = true;
    pintar();
    try { const r = await conexao.agir(tipo, dados); dizer(''); return r; } catch (erro) { dizer(erro.message, true); recado.scrollIntoView({ block: 'center' }); return null; } finally { ocupado = false; pintar(); }
  }

  const form = $('form');
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const texto = campo.value;
    if (!texto.trim()) return;
    const r = await agir('adicionar', { texto });
    if (!r) return;
    if (campo.value === texto) campo.value = '';
    campo.focus();
    crescer();
    const n = r.repetidos.length;
    dizer(n > 5 ? `${n} nomes repetidos ficaram de fora.` : n ? `Repetido, ficou de fora: ${r.repetidos.join(', ')}.` : '');
  });
  const crescer = () => { campo.style.height = ''; campo.style.height = `${Math.min(campo.scrollHeight + 4, 180)}px`; };
  campo.addEventListener('input', crescer);
  campo.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); form.requestSubmit(); } });

  function abrirMenu() {
    if (!e) return;
    janela.firstChild.innerHTML = `<header><h2>Menu</h2><button class="redondo" data-t="fechar" aria-label="Fechar">${ICONES.x}</button></header>
      ${um ? '' : `<p>Sala ${esc(e.codigo)}. Na TV, abra <b>${esc(conexao.endereco)}</b> e, se ela mostrar outro código, escolha Trocar de sala.</p>`}
      ${e.saiu.length ? '<button class="opcao" data-t="recomecar" data-pede="Toque de novo: todos voltam ao balde">Recomeçar com os mesmos nomes</button>' : ''}
      ${e.nomes.length ? '<button class="opcao" data-t="apagarTudo" data-pede="Toque de novo: apaga todos os nomes">Apagar todos os nomes</button>' : ''}
      <button class="opcao" data-t="trocarSala">Trocar de sala</button><button class="opcao" data-t="erro">Erro ou sugestão</button><button class="opcao" data-t="sair">Ver todos os jogos</button>`;
    janela.hidden = false;
    janela.querySelector('button').focus();
  }
  const fecharMenu = () => { janela.hidden = true; };
  tela.addEventListener('click', async (ev) => {
    som?.destravar();
    if (ev.target === janela) return fecharMenu();
    const b = ev.target.closest('button');
    if (!b) return undefined;
    if (b.dataset.tirar) return agir('remover', { id: Number(b.dataset.tirar) });
    const t = b.dataset.t;
    if (b.dataset.pede && !b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = b.dataset.pede; return undefined; }
    if (t === 'menu') return abrirMenu();
    if (t === 'fechar') return fecharMenu();
    if (t === 'sair') return sair();
    if (t === 'trocarSala') return trocarSala();
    if (t === 'erro') { fecharMenu(); return abrirRecado('sorteio'); }
    if (['sortear', 'recomecar', 'apagarTudo'].includes(t)) { fecharMenu(); campo.blur(); return agir(t); }
    return undefined;
  });
  tela.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') fecharMenu(); });

  const conexao = ligar({
    aoMudar(novo) {
      const antes = e;
      e = novo;
      balde?.mostrar(e);
      if (saiuAgora(antes, e) && (!um || !calmo())) {
        clearTimeout(suspense);
        suspense = setTimeout(() => { suspense = null; pintar(); }, SUSPENSE);
        if (um) $('main').scrollTop = 0;
      } else if (suspense && antes.saiu.join() !== e.saiu.join()) { clearTimeout(suspense); suspense = null; }
      pintar();
    },
    aoCair(v) { caiu = v; pintar(); },
  });
  manterAcesa();
  return () => { clearTimeout(suspense); balde?.fechar(); som?.fechar(); conexao.fechar(); };
}
