// Palavras secretas: cada jogador cadastra as suas no celular, e as pistas vêm da Wikipédia.
// Ficam guardadas para as próximas partidas; a que sai descansa 2 meses.
import { avisar, CATEGORIAS, confirmar, esc, ICONES, iconeCategoria, miniatura } from './ui.js';
import { procurar } from './pistas.js';
export const PALAVRAS = 5;

const daquiA = (quando) => {
  const horas = Math.max(1, Math.ceil((quando - Date.now()) / 3_600_000)), dias = Math.round(horas / 24);
  return horas > 36 ? `volta em ${dias} dias` : `volta em ${horas} ${horas === 1 ? 'hora' : 'horas'}`;
};

export const faltamPalavras = (e) => e.jogadores.filter((j) => (e.palavras?.[j.id] ?? 0) < PALAVRAS);
// Começar sem todas as palavras é permitido, mas só depois de avisar.
export function comecar(e, conexao) {
  if (e.config.distancia) return conexao.agir('iniciar'); // a distância não saem palavras secretas
  const nomes = faltamPalavras(e).map((j) => esc(j.nome));
  if (!nomes.length) return conexao.agir('iniciar');
  const lista = nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : nomes[0];
  confirmar('Começar assim mesmo?', `Faltam palavras de ${lista}. Sem elas, saem as cartas do baralho.`, 'Começar', () => conexao.agir('iniciar'));
}

export function abrirPalavras(tela, { mesa, jogador, conexao, voltar }) {
  let palavras = [], achada = null, buscando = false, aberta = false, fechada = false;
  const cabeca = `<button class="discreto" data-p="voltar">${ICONES.voltar} Voltar</button>`;

  function pintar() {
    if (fechada) return;
    if (!aberta) {
      tela.innerHTML = `<div class="passar">${miniatura(jogador.cor)}<p>Passe o celular para</p><h1>${esc(jogador.nome)}</h1><p>Ninguém mais pode olhar as palavras.</p>
        <button class="botao grande" data-p="abrir">Sou ${esc(jogador.nome)}</button><button class="discreto" data-p="voltar">Voltar</button></div>`;
    } else if (achada) {
      tela.innerHTML = `<div class="meio palavras"><h2>${esc(achada.resposta)}</h2><p class="fraco">Achei: ${esc(achada.artigo)}${achada.sobre ? ` (${esc(achada.sobre)})` : ''}.</p>
        <h3>Categoria</h3><div class="filtros">${Object.entries(CATEGORIAS).map(([c, n]) => `<button class="${c}" data-categoria="${c}" aria-pressed="${c === achada.categoria}">${iconeCategoria(c)}${n}</button>`).join('')}</div>
        <h3>Pistas</h3><p class="fraco">Confira se fazem sentido. Se alguma ficou ruim ou entrega a resposta, troque.</p>
        <ol class="conferir">${achada.pistas.map((p, i) => `<li><span>${esc(p)}</span><button class="botao vazado" data-troca="${i}" ${achada.reserva.length ? '' : 'disabled'}>Trocar</button></li>`).join('')}</ol></div>
        <div class="rodape-acoes"><button class="botao vazado" data-p="descartar">Descartar</button><button class="botao" data-p="guardar">Guardar</button></div>`;
    } else {
      const prontas = palavras.filter((p) => p.pronta), faltam = Math.max(0, PALAVRAS - prontas.length);
      const lista = (itens, nota) => `<ul class="minhas">${itens.map((p) => `<li><b>${esc(p.resposta)}</b>${nota(p)}<button class="redondo" data-tirar="${esc(p.id)}" aria-label="Tirar ${esc(p.resposta)}">${ICONES.tirar}</button></li>`).join('')}</ul>`;
      tela.innerHTML = `<div class="meio palavras">${cabeca}<div class="chamada">${miniatura(jogador.cor)}<h2>Palavras de ${esc(jogador.nome)}</h2><p>Vale animal, lugar, pessoa famosa, objeto ou aplicativo. Elas só saem quando você for o leitor e ficam guardadas para as próximas partidas.</p></div>
        ${faltam ? '' : '<p class="pronto">Suas 5 palavras estão prontas.</p>'}
        <form><label for="palavra">${faltam ? (faltam === 1 ? 'Falta 1 palavra' : `Faltam ${faltam} palavras`) : 'Se quiser, guarde mais para outras partidas'}</label><input id="palavra" maxlength="40" autocomplete="off" autocapitalize="sentences" enterkeyhint="search" placeholder="Escreva uma palavra" ${buscando ? 'disabled' : ''}>
          <button class="botao ${faltam ? '' : 'vazado'} grande" ${buscando ? 'disabled' : ''}>${buscando ? 'Buscando pistas...' : 'Buscar pistas'}</button></form>
        ${prontas.length ? `<h3>Prontas para jogar</h3>${lista(prontas, () => '')}` : ''}
        ${prontas.length < palavras.length ? `<h3>Descansando</h3><p class="fraco">Já saíram em uma partida e voltam sozinhas depois de 2 meses.</p>${lista(palavras.filter((p) => !p.pronta), (p) => `<span>${p.volta ? daquiA(p.volta) : 'já saiu'}</span>`)}` : ''}
        <button class="botao ${faltam ? 'vazado' : ''} grande" data-p="voltar">Pronto, esconder</button></div>`;
    }
  }

  async function carregar() {
    try {
      const r = await fetch(`/api/salas/${mesa}/palavras?jogador=${jogador.id}`), corpo = await r.json();
      if (!r.ok) throw new Error(corpo.erro);
      palavras = corpo;
    } catch (erro) { avisar(erro instanceof TypeError ? 'Sem internet. Tente de novo.' : erro.message); }
    pintar();
  }

  async function buscar(palavra) {
    if (buscando || !palavra) return;
    buscando = true;
    pintar();
    tela.querySelector('input').value = palavra;
    let erro = null;
    try { achada = await procurar(palavra); } catch (x) { erro = x.name === 'TimeoutError' || x instanceof TypeError ? 'A internet não respondeu. Tente de novo.' : x.message; }
    buscando = false;
    if (fechada) return;
    pintar();
    if (erro) { avisar(erro); tela.querySelector('input').value = palavra; } else tela.scrollTop = 0;
  }

  // Outro celular pode ter mexido na mesa no mesmo instante: tenta de novo uma vez.
  const agir = async (tipo, dados) => (await conexao.agir(tipo, dados, true)) || (await new Promise((ok) => setTimeout(ok, 700)), conexao.agir(tipo, dados));

  const enviar = (ev) => { ev.preventDefault(); buscar(tela.querySelector('input').value.trim()); };
  const clicar = async (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.categoria) { achada.categoria = b.dataset.categoria; return pintarMantendo(); }
    if (b.dataset.troca) {
      const i = Number(b.dataset.troca);
      achada.reserva.push(achada.pistas[i]); // a trocada volta para o fim da fila
      achada.pistas[i] = achada.reserva.shift();
      return pintarMantendo();
    }
    if (b.dataset.tirar) {
      const p = palavras.find((x) => x.id === b.dataset.tirar);
      return confirmar(`Tirar ${esc(p.resposta)}?`, 'A palavra e as pistas dela saem do aplicativo.', 'Tirar', async () => { await agir('removerPalavra', { jogador: jogador.id, palavra: p.id }); carregar(); });
    }
    const acao = b.dataset.p;
    if (acao === 'voltar') return voltar();
    if (acao === 'abrir') { aberta = true; return carregar(); }
    if (acao === 'descartar') { achada = null; pintar(); tela.scrollTop = 0; }
    if (acao === 'guardar') {
      b.disabled = true;
      const { resposta, categoria, pistas } = achada;
      if (await agir('guardarPalavra', { jogador: jogador.id, resposta, categoria, pistas })) { achada = null; tela.scrollTop = 0; await carregar(); } else b.disabled = false;
    }
  };
  function pintarMantendo() { const y = tela.scrollTop; pintar(); tela.scrollTop = y; }
  tela.addEventListener('click', clicar);
  tela.addEventListener('submit', enviar);
  tela.ultimoHtml = null;
  pintar();
  return () => { fechada = true; tela.removeEventListener('click', clicar); tela.removeEventListener('submit', enviar); tela.ultimoHtml = null; };
}
