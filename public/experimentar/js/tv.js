// A tela grande: sala de espera, o cenário do jogo e o resultado. É um palco de 1920 x 1080 que se ajusta à tela.
import { marcarPartida } from '/js/jogou.js';
import { caminho } from './catalogo.js';
import { ligar, relogios } from './rede.js';
import { bichoFeliz, carregar, tocar } from './som.js';
import { avisar, bicho, esc, figura, manterAcesa, pintar, plural } from './util.js';

export async function abrir(app, jogo, modulo) {
  document.body.classList.add('na-tv');
  app.className = 'palco';
  app.innerHTML = '<section class="tela"></section><button type="button" class="menu" aria-label="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button><dialog class="menu-tv" aria-label="Menu"></dialog>';
  const tela = app.querySelector('.tela'), dialogo = app.querySelector('dialog');
  // A moldura corta o palco e dá a medida: solto na página, ele alargava a janela, innerWidth virava 1920 e a TV mostrava só um quarto do jogo.
  const moldura = document.createElement('div');
  moldura.className = 'moldura';
  app.replaceWith(moldura);
  moldura.append(app);
  const ajustar = () => { const { clientWidth: l, clientHeight: a } = moldura, e = Math.min(l / 1920, a / 1080); app.style.transform = `translate(${(l - 1920 * e) / 2}px, ${(a - 1080 * e) / 2}px) scale(${e})`; };
  ajustar();
  addEventListener('resize', ajustar);

  // A sala fica no endereço, para a TV voltar a ela se a página recarregar.
  let sala = new URLSearchParams(location.search).get('sala');
  if (sala) { try { if ((await fetch(`/experimentar/api/salas/${sala}`)).status === 404) sala = null; } catch { /* tenta ligar mesmo assim */ } }
  if (!sala) {
    const r = await fetch(`/experimentar/api/salas/nova/${jogo.id}`, { method: 'POST' });
    const corpo = await r.json();
    if (!r.ok) { avisar(corpo.erro); return; }
    sala = corpo.codigo;
    history.replaceState(null, '', `?sala=${sala}`);
  }
  carregar(['palmas', 'tambor', 'sineta', 'botao', 'sobe', ...(modulo.SONS ?? [])]);

  let estado = null, vista = '', cena = null;
  const rede = ligar({ sala, papel: 'tv', aoErro: avisar,
    aoCair(acabou) { if (acabou) location.replace(`${caminho(jogo)}/tv`); else avisar('Sem ligação com o jogo. Tentando de novo…'); },
    aoEvento(nome, dados) { if (estado?.fase === 'jogo' || nome === 'fim') cena?.evento?.(nome, dados, estado); },
    aoEstado(e) { const antes = estado; estado = e; if (!antes && modulo.vistos) rede.mandar({ tipo: 'vistos', lista: modulo.vistos() }); desenhar(antes); },
  });
  const passo = relogios(rede.agora);
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-a]');
    if (!b || !app.contains(b)) return;
    manterAcesa();
    dialogo.close();
    rede.mandar(JSON.parse(b.dataset.a));
  });

  // Menu do canto: nunca se fica preso numa partida.
  app.querySelector('.menu').addEventListener('click', () => {
    dialogo.innerHTML = `<button type="button" class="fecha" autofocus>Continuar</button>${estado?.fase !== 'sala' ? `<button type="button" data-a='{"tipo":"voltar"}'>Voltar à sala</button>` : ''}<button type="button" class="cheia">Tela cheia</button><button type="button" class="recado">Erro ou sugestão</button><a href="${jogo.pronto ? '/' : '/experimentar'}">${jogo.pronto ? 'Sair para os outros jogos' : 'Sair para os jogos em teste'}</a>`;
    dialogo.showModal();
  });
  dialogo.addEventListener('click', (ev) => { if (ev.target.closest('.fecha, .cheia, .recado') || ev.target === dialogo) dialogo.close(); if (ev.target.closest('.cheia')) document.documentElement.requestFullscreen?.().catch(() => {}); });

  const cracha = (p) => `<li class="${p.robo ? 'robo' : ''} ${p.ligado ? '' : 'fora'}">${bicho(p.bicho)}<b>${esc(p.nome)}</b></li>`;

  function espera() {
    if (vista !== 'sala') {
      vista = 'sala'; cena = null;
      tela.className = 'tela espera';
      tela.innerHTML = `<div class="titulo"><h1>${jogo.nome}</h1><ol class="regras">${jogo.regras.map((r) => `<li>${esc(r)}</li>`).join('')}</ol>${modulo.espera?.() ?? ''}</div>
        <div class="entrar"><img src="/experimentar/api/salas/${sala}/qr" alt="QR code para entrar pelo celular"><p>Aponte a câmera do celular<br>ou entre em <b>${esc(location.host)}${jogo.pronto ? caminho(jogo) : '/experimentar'}</b><br>com o código</p><strong>${sala}</strong></div>
        <ul class="gente"></ul><div class="botoes"></div>`;
    }
    const { jogadores } = estado, robos = jogadores.some((p) => p.robo), falta = jogo.min - jogadores.length;
    pintar(tela.querySelector('.gente'), jogadores.map(cracha).join('') || '<li class="vazio">Ninguém entrou ainda.</li>');
    const foco = document.activeElement?.dataset?.b;
    if (pintar(tela.querySelector('.botoes'), `<button type="button" class="forte" data-b="1" data-a='{"tipo":"comecar"}' ${falta > 0 ? 'disabled' : ''}>${falta > 0 ? `Falta ${plural(falta, 'jogador', 'jogadores')}` : 'Começar'}</button>
      <button type="button" data-b="2" data-a='{"tipo":"robo"}' ${jogadores.length >= jogo.max ? 'disabled' : ''}>Pôr um robô</button>${robos ? `<button type="button" data-b="3" data-a='{"tipo":"semRobos"}'>Tirar os robôs</button>` : ''}`)) tela.querySelector(`[data-b="${foco ?? 2}"]`)?.focus({ preventScroll: true });
  }

  function resultado() {
    if (vista === 'fim') return;
    vista = 'fim'; cena = null;
    const { fim, jogadores } = estado;
    tela.className = 'tela resultado';
    if (Array.isArray(fim)) {
      const podio = fim.slice(0, 3), resto = fim.slice(3);
      tela.innerHTML = `<h1>${esc(jogadores[fim[0].j].nome)} venceu!</h1><div class="podio">${podio.map(({ j, valor }, i) => `<div class="lugar l${i + 1}">${bicho(jogadores[j].bicho)}<div class="degrau"><b>${i + 1}</b><span>${esc(jogadores[j].nome)}</span><em>${esc(valor)}</em></div></div>`).join('')}</div>
        ${resto.length ? `<ol class="resto" start="4">${resto.map(({ j, valor }) => `<li>${esc(jogadores[j].nome)}<em>${esc(valor)}</em></li>`).join('')}</ol>` : ''}${fim[0].nota ? `<p class="obs">${esc(fim[0].nota)}</p>` : ''}`;
      setTimeout(() => bichoFeliz(jogadores[fim[0].j].bicho), 900);
      carregar([`${jogadores[fim[0].j].bicho}-feliz`]);
    } else tela.innerHTML = `<h1>${esc(fim.titulo)}</h1><div class="estrelas">${[1, 2, 3].map((n) => `<span class="${n <= fim.estrelas ? '' : 'apagada'}">${figura('glowing-star')}</span>`).join('')}</div><p class="obs">${esc(fim.texto)}</p>`;
    modulo.resultado?.(tela, estado);
    tela.insertAdjacentHTML('beforeend', `<div class="botoes"><button type="button" class="forte" data-a='{"tipo":"comecar"}'>Jogar de novo</button><button type="button" data-a='{"tipo":"voltar"}'>Voltar à sala</button></div>`);
    tela.querySelector('.forte').focus({ preventScroll: true });
    tocar('palmas');
  }

  function desenhar(antes) {
    if (estado.fase === 'sala') espera();
    else if (estado.fase === 'fim') resultado();
    else {
      if (vista !== `jogo${estado.partida}`) {
        vista = `jogo${estado.partida}`;
        tela.className = 'tela';
        tela.innerHTML = '';
        if (jogo.pronto) marcarPartida('jogo');
        carregar(estado.jogadores.flatMap((p) => [`${p.bicho}-feliz`, `${p.bicho}-triste`]));
        cena = modulo.tv(tela, { agora: rede.agora });
      }
      cena.atualizar(estado, antes?.g);
    }
    passo();
  }
  const quadro = () => { cena?.quadro?.(rede.agora()); requestAnimationFrame(quadro); };
  requestAnimationFrame(quadro);
}
