// Janela "Erro ou sugestão", a mesma em todos os jogos. Fica num shadow DOM: o estilo de um jogo não entra nela, nem o dela no jogo.
const TITULO = 'Erro ou sugestão';
const ESTILO = `
  * { box-sizing: border-box; margin: 0; }
  dialog { margin: auto; width: min(440px, calc(100vw - 24px)); max-height: calc(100dvh - 24px); overflow: auto; padding: 20px; border: 0; border-radius: 22px; background: #fff; color: #1b2a30; font-size: 16px; line-height: 1.4; text-align: left; user-select: text; -webkit-user-select: text; }
  dialog::backdrop { background: rgb(0 0 0 / .55); }
  header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
  h2 { font: inherit; font-size: 1.35rem; font-weight: 700; }
  form { display: grid; gap: 14px; }
  .tipos { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; border: 0; padding: 0; min-width: 0; }
  .tipos label { position: relative; }
  .tipos input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
  .tipos span { display: grid; place-items: center; min-height: 48px; padding: 4px 8px; border: 2px solid #8fa1a8; border-radius: 14px; font-weight: 600; text-align: center; line-height: 1.15; }
  .tipos :checked + span { background: #1b2a30; border-color: #1b2a30; color: #fff; }
  .campo { display: grid; gap: 6px; font-weight: 600; }
  .campo b { font-weight: inherit; }
  textarea, .campo input { width: 100%; padding: 12px 14px; border: 2px solid #8fa1a8; border-radius: 14px; background: #fff; color: inherit; font: inherit; font-weight: 400; resize: none; }
  textarea { height: 128px; }
  button { min-height: 50px; padding: 0 20px; border: 0; border-radius: 25px; background: #1b2a30; color: #fff; font: inherit; font-weight: 700; cursor: pointer; }
  button:disabled { opacity: .5; }
  .fechar { width: 44px; min-height: 44px; flex: none; padding: 0; display: grid; place-items: center; border-radius: 50%; background: #e6ebed; color: inherit; }
  svg { width: 22px; fill: none; stroke: currentColor; stroke-width: 3; stroke-linecap: round; }
  [role=alert] { color: #a3141f; font-weight: 600; }
  [role=alert]:empty { display: none; }
  .pronto { display: grid; gap: 16px; }
  :focus-visible, input:focus-visible + span { outline: 3px solid #2b7de0; outline-offset: 2px; }
  @media (max-height: 520px) { textarea { height: 72px; } }`;

export function abrirRecado(jogo) {
  const casa = document.createElement('div'), sombra = casa.attachShadow({ mode: 'open' });
  sombra.innerHTML = `<style>${ESTILO}</style><dialog aria-label="${TITULO}">
    <header><h2>${TITULO}</h2><button class="fechar" aria-label="Fechar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
    <form><fieldset class="tipos" aria-label="Tipo de recado"><label><input type="radio" name="tipo" value="erro" checked><span>Deu erro</span></label><label><input type="radio" name="tipo" value="sugestao"><span>Tenho uma sugestão</span></label></fieldset>
      <label class="campo"><b></b><textarea name="texto" maxlength="1000" required></textarea></label>
      <label class="campo">Seu nome, se quiser<input name="nome" maxlength="40" autocomplete="off" autocapitalize="words"></label>
      <p role="alert"></p><button>Enviar</button></form></dialog>`;
  const janela = sombra.querySelector('dialog'), form = sombra.querySelector('form'), erro = sombra.querySelector('[role=alert]'), pergunta = sombra.querySelector('.campo b');
  const perguntar = () => { pergunta.textContent = form.tipo.value === 'erro' ? 'O que aconteceu?' : 'Qual é a ideia?'; };
  perguntar();
  form.addEventListener('change', perguntar);
  // Os jogos ouvem o teclado da página: o que se digita aqui não pode chegar lá.
  for (const tipo of ['keydown', 'keyup', 'keypress']) casa.addEventListener(tipo, (ev) => ev.stopPropagation());
  sombra.querySelector('.fechar').addEventListener('click', () => janela.close());
  janela.addEventListener('close', () => casa.remove());

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const botao = form.querySelector('button');
    botao.disabled = true;
    erro.textContent = '';
    try {
      const r = await fetch('/api/apoio/recado', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
        jogo, tipo: form.tipo.value, texto: form.texto.value, nome: form.nome.value, tela: `${innerWidth} x ${innerHeight}`, toque: navigator.maxTouchPoints > 0,
      }) }).catch(() => { throw new Error('Sem internet. O texto continua aqui: tente de novo.'); });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro ?? 'Não consegui enviar. Tente de novo.');
      const pronto = document.createElement('div');
      pronto.className = 'pronto';
      pronto.innerHTML = '<p role="status">Recado enviado. Obrigado!</p><button>Fechar</button>';
      form.replaceWith(pronto);
      const fechar = pronto.querySelector('button');
      fechar.addEventListener('click', () => janela.close());
      fechar.focus();
    } catch (x) { erro.textContent = x.message; botao.disabled = false; }
  });
  document.body.append(casa);
  janela.showModal();
}
