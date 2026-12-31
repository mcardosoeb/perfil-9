// As respostas da partida a distância, como numa conversa: a nova entra embaixo e as outras sobem.
import { miniatura } from './animais.js';
import { esc } from './ui.js';
import { lar } from './lares.js';

export function criarConversa(lista) {
  const fala = (e, m, meuLar) => {
    const j = e.jogadores.find((x) => x.id === m.jogador), li = document.createElement('li');
    li.className = `fala ${m.certo ? 'certa' : m.texto ? 'errada' : 'passou'} ${m.lar === meuLar ? 'minha' : ''}`;
    li.innerHTML = `${miniatura(j.cor)}<div><small>${esc(j.nome)}, ${esc(lar(e, m.lar))}${m.ficha ? ', com a ficha' : ''}</small><b>${m.texto ? esc(m.texto) : m.ficha ? 'O tempo acabou' : 'Passou a vez'}</b></div>${m.texto ? `<i role="img" aria-label="${m.certo ? 'Acertou' : 'Errou'}">${m.certo ? '✓' : '✕'}</i>` : ''}`;
    return li;
  };
  let rodada = null, lares = '';
  // Só entra o que é novo: assim as antigas deslizam para cima, sem redesenhar tudo.
  return {
    atualizar(e, meuLar = null) {
      const ids = new Set(e.conversa.map((m) => String(m.id))), jeito = JSON.stringify([e.lares, meuLar]);
      if (jeito !== lares || !e.conversa.length) { lista.replaceChildren(); rodada = null; lares = jeito; }
      for (const li of [...lista.children]) if (li.dataset.id && !ids.has(li.dataset.id)) li.remove();
      const tem = new Set([...lista.children].map((li) => li.dataset.id)), primeira = !lista.children.length;
      let entrou = false;
      for (const m of e.conversa) {
        if (tem.has(String(m.id))) continue;
        if (m.rodada !== rodada) {
          rodada = m.rodada;
          lista.insertAdjacentHTML('beforeend', `<li class="marco">Rodada ${m.rodada}</li>`);
        }
        const li = fala(e, m, meuLar);
        li.dataset.id = m.id;
        if (primeira) li.classList.add('parada');
        lista.append(li);
        entrou = true;
      }
      if (entrou) requestAnimationFrame(() => lista.scrollTo({ top: lista.scrollHeight, behavior: primeira ? 'instant' : 'smooth' }));
      return e.conversa.length > 0;
    },
    fim: () => { lista.scrollTop = lista.scrollHeight; },
  };
}
