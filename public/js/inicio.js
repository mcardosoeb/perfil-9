// Tela inicial: escolher o que este aparelho vai ser.
import { desenhar, esc, ICONES, logo, trocarTema } from './ui.js';
import { criarMapa } from './mapa.js';
import { comoJogar, novidades } from './ajuda.js';
import { abrirRecado } from './recado.js';

export function abrirInicio(app, { versao, mesa }) {
  desenhar(app, `<div class="inicio"><main><a class="outros" href="/">${ICONES.voltar}Ver todos os jogos</a><h1>${logo('grande')}</h1>
      <p>Um lê as pistas no celular. Os outros tentam acertar e avançam pelo Rio Paraná no tablet.</p>
      <div class="escolha">
        <button class="porta tabuleiro-porta" data-ir="/tabuleiro"><b>Tabuleiro</b><span>Para o tablet, à vista de todos</span></button>
        <button class="porta cartas-porta" data-ir="/cartas"><b>Cartas</b><span>Para o celular de quem lê, em segredo</span></button>
        <button class="porta um-porta" data-ir="/um-celular"><b>Um celular só</b><span>Cartas e tabuleiro no mesmo aparelho, de mão em mão</span></button>
      </div><p class="andamento" hidden></p>
      <footer><nav><button data-ajuda="jogar">Como jogar</button><button data-ajuda="novidades">Novidades</button>
      <button data-ajuda="recado">Erro ou sugestão</button><button data-ajuda="tema">Dia ou noite</button></nav>
      <small>Desenvolvido por Cardoso · v${versao} · © ${new Date().getFullYear()} Cardoso. Todos os direitos reservados.</small></footer></main>
    <div class="cena" aria-hidden="true"></div></div>`);
  app.firstChild.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-ajuda]');
    if (b) ({ jogar: comoJogar, novidades, recado: () => abrirRecado('cardoso-9'), tema: trocarTema })[b.dataset.ajuda]();
  });
  const mapa = criarMapa(app.querySelector('.cena'));
  const peoes = [['laranja', 4], ['amarelo', 9], ['vermelho', 14], ['verde', 19], ['azul', 25], ['roxo', 30], ['branco', 36]];
  mapa.atualizar({ fase: '', config: { casas: 40 }, jogadores: peoes.map(([cor, pos], id) => ({ id, cor, pos, nome: ' ' })) });

  if (mesa) fetch(`/api/salas/${mesa}`).then((r) => (r.ok ? r.json() : null)).then((m) => {
    const aviso = app.querySelector('.andamento');
    if (!m?.emJogo || !aviso) return;
    aviso.innerHTML = `Partida em andamento na sala <b>${esc(m.nome)}</b>, com ${esc(new Intl.ListFormat('pt-BR').format(m.jogadores.map((j) => j.nome)))}. Escolha como vai jogar e entre na sala para continuar.`;
    aviso.hidden = false;
  }).catch(() => { /* sem rede: a tela inicial funciona igual */ });
  return () => mapa.fechar();
}
