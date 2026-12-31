// O celular de cada pessoa: entrar na sala com nome e bicho, os controles do jogo e o resultado.
import { ANIMAIS } from '/js/animais.js';
import { marcarPartida } from '/js/jogou.js';
import { achar, caminho } from './catalogo.js';
import { nota } from './nota.js';
import { ligar, relogios } from './rede.js';
import { avisar, bicho, esc, guardar, lembrar, manterAcesa, pintar, plural, topo, vibrar } from './util.js';

const ORDEM = ['amarelo', 'laranja', 'azul', 'branco', 'turquesa', 'cinza', 'marinho', 'vermelho', 'roxo', 'verde'];

export async function abrir(app, jogo, modulo) {
  const sala = (new URLSearchParams(location.search).get('sala') ?? '').toUpperCase();
  document.body.classList.add('no-celular');
  const fora = (texto) => { app.className = 'capa'; app.innerHTML = `${topo(jogo)}<h1>${jogo.nome}</h1><p class="frase">${texto}</p><a class="botao forte" href="${caminho(jogo)}">Digitar outro código</a>`; };
  if (!/^[A-Z]{4}$/.test(sala)) return fora('Falta o código da sala.');
  try {
    const r = await fetch(`/experimentar/api/salas/${sala}`), corpo = await r.json();
    if (!r.ok) return fora(esc(corpo.erro));
    if (corpo.jogo !== jogo.id) return location.replace(`${caminho(achar(corpo.jogo))}/celular?sala=${sala}`);
  } catch { return fora('Sem internet. Recarregue a página.'); }
  guardar('sala.' + jogo.id, sala);

  let estado = null, vista = '', cena = null, escolhido = lembrar('bicho');
  const rede = ligar({ sala, papel: 'celular', aoErro: (m) => { avisar(m); vibrar(60); },
    aoCair(acabou) { if (acabou) fora('Esta sala acabou. Abra o jogo de novo na TV.'); else avisar('Sem ligação com o jogo. Tentando de novo…'); },
    aoEvento(nome, dados) { cena?.evento?.(nome, dados, estado); },
    aoEstado(e) { estado = e; desenhar(); },
  });
  const passo = relogios(rede.agora);
  app.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-a]');
    if (!b) return;
    manterAcesa();
    rede.mandar(JSON.parse(b.dataset.a));
  });

  // No meio da partida, qualquer pessoa recomeça ou volta à sala, sempre com uma confirmação.
  const dialogo = document.createElement('dialog');
  dialogo.className = 'papel pergunta';
  dialogo.setAttribute('aria-label', 'Nova partida');
  dialogo.innerHTML = `<p>Esta partida acaba para todos.</p><button type="button" data-a='{"tipo":"recomecar"}'>Começar nova partida</button><button type="button" data-a='{"tipo":"voltar"}'>Voltar à sala</button><button type="button">Continuar jogando</button>`;
  document.body.append(dialogo);
  dialogo.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (b?.dataset.a) rede.mandar(JSON.parse(b.dataset.a));
    if (b || ev.target === dialogo) dialogo.close();
  });

  const donos = () => Object.fromEntries(estado.jogadores.filter((p, j) => !p.robo && j !== estado.eu).map((p) => [p.bicho, p.nome]));
  function entrada() {
    if (vista !== 'entrada') {
      vista = 'entrada'; cena = null; pintar(app, '');
      app.className = 'capa';
      app.innerHTML = `${topo(jogo)}<h1>${jogo.nome}</h1><form class="entrada"><label>Seu nome<input name="nome" maxlength="14" required autocomplete="off" autocapitalize="words" value="${esc(lembrar('nome', ''))}"></label><p class="rotulo">Seu bicho</p><div class="bichos"></div><button class="forte">Entrar no jogo</button></form>`;
      app.querySelector('.bichos').addEventListener('click', (ev) => { const b = ev.target.closest('[data-bicho]'); if (b) { escolhido = b.dataset.bicho; entrada(); } });
      app.querySelector('form').addEventListener('submit', (ev) => {
        ev.preventDefault();
        manterAcesa();
        const nome = ev.target.nome.value;
        guardar('nome', nome); guardar('bicho', escolhido);
        rede.mandar({ tipo: 'entrar', nome, bicho: escolhido });
      });
    }
    const usados = donos();
    if (!escolhido || usados[escolhido]) escolhido = ORDEM.find((b) => !usados[b]);
    pintar(app.querySelector('.bichos'), ORDEM.map((b) => `<button type="button" data-bicho="${b}" aria-pressed="${b === escolhido}" ${usados[b] ? 'disabled' : ''}>${bicho(b)}<span>${ANIMAIS[b].nome}</span></button>`).join(''));
    pintar(app.querySelector('.forte'), estado.fase === 'jogo' ? 'Partida em andamento. Espere a próxima' : 'Entrar no jogo');
    app.querySelector('.forte').disabled = estado.fase === 'jogo';
  }
  function espera() {
    vista = 'espera'; cena = null;
    const eu = estado.jogadores[estado.eu], falta = jogo.min - estado.jogadores.length;
    app.className = 'capa';
    pintar(app, `${topo(jogo)}<div class="eu">${bicho(eu.bicho)}<b>${esc(eu.nome)}</b></div><p class="frase">${falta > 0 ? `Falta ${plural(falta, 'jogador', 'jogadores')}. Chame alguém ou complete com robôs.` : `${plural(estado.jogadores.length, 'jogador', 'jogadores')} na sala. Quando todos entrarem, comece.`}</p>
      <div class="pilha"><button type="button" class="forte" data-a='{"tipo":"comecar"}' ${falta > 0 ? 'disabled' : ''}>Começar</button><button type="button" data-a='{"tipo":"robo"}' ${estado.jogadores.length >= jogo.max ? 'disabled' : ''}>Pôr um robô</button></div>
      <h2>Como se joga</h2><ol class="regras">${jogo.regras.map((r) => `<li>${esc(r)}</li>`).join('')}</ol>`);
  }
  function resultado() {
    vista = 'fim'; cena = null;
    const { fim, eu } = estado, lugar = Array.isArray(fim) ? fim.findIndex((p) => p.j === eu) : -1;
    app.className = 'capa';
    pintar(app, `${topo(jogo)}<div class="eu">${bicho(estado.jogadores[eu].bicho)}</div><h1>${lugar < 0 ? esc(fim.titulo) : lugar === 0 ? 'Você venceu!' : `${lugar + 1}º lugar`}</h1><p class="frase">${lugar < 0 ? esc(fim.texto) : esc(fim[lugar].valor)}</p>
      <div class="pilha"><button type="button" class="forte" data-a='{"tipo":"comecar"}'>Jogar de novo</button><button type="button" data-a='{"tipo":"voltar"}'>Voltar à sala</button></div>${nota(jogo)}`);
  }
  function desenhar() {
    if (estado.fase !== 'jogo') dialogo.close();
    if (estado.eu < 0) entrada();
    else if (estado.fase === 'sala') espera();
    else if (estado.fase === 'fim') { if (vista !== 'fim') resultado(); }
    else {
      if (vista !== `jogo${estado.partida}`) {
        vista = `jogo${estado.partida}`;
        app.className = 'controle';
        if (jogo.pronto) marcarPartida('jogo');
        pintar(app, '');
        app.innerHTML = '<div class="barra"><button type="button">Nova partida</button></div>';
        app.querySelector('.barra button').addEventListener('click', () => dialogo.showModal());
        const dentro = document.createElement('div');
        dentro.className = 'dentro';
        app.append(dentro);
        cena = modulo.celular(dentro, { mandar: rede.mandar, agora: rede.agora });
      }
      cena.atualizar(estado);
    }
    passo();
  }
}
