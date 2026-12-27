// Tela inicial: escolher o que este aparelho vai ser.
import { desenhar, esc, logo, trocarTema } from './ui.js';
import { criarMapa } from './mapa.js';
import { comoJogar, novidades } from './ajuda.js';

export function abrirInicio(app, { versao, mesa }) {
  desenhar(app, `<div class="inicio"><div class="cena" aria-hidden="true"></div>
    <main><h1>${logo('grande')}</h1><p>Um jogador lê as pistas no celular. Os outros tentam acertar e avançam pela trilha no tablet.</p>
      <div class="escolha">
        <button class="porta tabuleiro-porta" data-ir="/tabuleiro"><b>Tabuleiro</b><span>Neste aparelho fica a trilha, à vista de todos</span></button>
        <button class="porta cartas-porta" data-ir="/cartas"><b>Cartas</b><span>Neste aparelho o leitor vê a carta, em segredo</span></button>
      </div><p class="andamento" hidden></p></main>
    <footer><nav><button data-ajuda="jogar">Como jogar</button><button data-ajuda="novidades">Novidades</button>
      <a href="https://github.com/mcardosoeb/perfil-9/issues/new" target="_blank" rel="noopener">Reporte um erro</a><button data-ajuda="tema">Dia ou noite</button></nav>
      <small>Desenvolvido por Cardoso · v${versao} · © ${new Date().getFullYear()} Cardoso. Todos os direitos reservados.</small></footer></div>`);
  app.firstChild.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-ajuda]');
    if (b) ({ jogar: comoJogar, novidades, tema: trocarTema })[b.dataset.ajuda]();
  });
  const mapa = criarMapa(app.querySelector('.cena'));
  const especiais = { 6: 'posto', 10: 'buraco', 14: 'farol', 19: 'carona', 23: 'buraco', 27: 'posto' };
  const peoes = [['vermelho', 4], ['amarelo', 9], ['azul', 13], ['branco', 20], ['roxo', 25]];
  mapa.atualizar({ fase: '', config: { casas: 30 }, especiais, jogadores: peoes.map(([cor, pos], id) => ({ id, cor, pos, nome: ' ' })) });

  if (mesa) fetch(`/api/salas/${mesa}`).then((r) => r.json()).then((m) => {
    const aviso = app.querySelector('.andamento');
    if (!m.emJogo || !aviso) return;
    aviso.innerHTML = `Partida em andamento na mesa <b>${m.codigo}</b>, com ${esc(new Intl.ListFormat('pt-BR').format(m.jogadores))}. Toque em Tabuleiro ou Cartas para continuar.`;
    aviso.hidden = false;
  }).catch(() => { /* sem rede: a tela inicial funciona igual */ });
  return () => mapa.fechar();
}
