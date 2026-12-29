// A avaliação de cada jogo: fica marcada no aparelho e chega à Central como sugestão.
import { PREFIXO } from './catalogo.js';
import { avisar, guardar, lembrar } from './util.js';

const NOTAS = [['quero', 'Quero completo'], ['talvez', 'Talvez'], ['nao', 'Não quero']];
export const nota = (jogo) => (jogo.pronto ? '' : `<fieldset class="nota" data-nota="${jogo.id}"><legend>O que achou?</legend>${NOTAS.map(([id, texto]) => `<button type="button" data-valor="${id}" aria-pressed="${lembrar('nota.' + jogo.id) === id}">${texto}</button>`).join('')}</fieldset>`);

document.addEventListener('click', async (ev) => {
  const botao = ev.target.closest('.nota [data-valor]');
  if (!botao) return;
  const campo = botao.closest('.nota'), { nota: id } = campo.dataset, { valor } = botao.dataset, antes = lembrar('nota.' + id);
  if (antes === valor) return;
  const marcar = (v) => { for (const b of campo.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.valor === v); };
  marcar(valor);
  try {
    const r = await fetch('/api/apoio/recado', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jogo: PREFIXO + id, tipo: 'sugestao', texto: `Avaliação: ${NOTAS.find(([v]) => v === valor)[1]}.`, nome: '', tela: `${innerWidth} x ${innerHeight}`, toque: navigator.maxTouchPoints > 0 }) });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro ?? 'Não consegui guardar a avaliação. Tente de novo.');
    guardar('nota.' + id, valor);
    avisar('Avaliação guardada.');
  } catch (erro) { marcar(antes); avisar(erro instanceof TypeError ? 'Sem internet. Tente de novo.' : erro.message); }
});
