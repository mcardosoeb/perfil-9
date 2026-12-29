// Liga o aparelho à sala: recebe o estado e os traços ao vivo (SSE), manda ações (POST) e o traço do dedo (WebSocket).
import { guardar, ler } from './comum.js';
import { marcarPartida } from '/js/jogou.js';

const API = '/traco-secreto/api';
let aparelho = ler('traco-aparelho');
if (!aparelho) {
  aparelho = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
  guardar('traco-aparelho', aparelho);
}

async function pedir(rota, corpo) {
  const r = await fetch(API + rota, corpo && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
  if (r.status === 404 || r.status === 410) return null; // 410: o código CASA, aposentado
  const c = await r.json();
  if (!r.ok) throw new Error(c.erro);
  return c;
}
export const listarSalas = () => pedir('/salas');
export const criarSala = (nome) => pedir('/salas', { nome });
export const verSala = (codigo) => pedir(`/salas/${codigo}`); // null: não existe; erro: sem conexão
// A TV e os outros celulares da sala vão junto.
export const levarTodos = (de, para) => pedir(`/salas/${de}/levar`, { para });

export function conectar(codigo, papel, { aoMudar, aoTraco, aoCair, aoIr, aoPerder, aoAvisar, aoAbrirTraco }) {
  let fonte, canal, estado, tentar, tentarCanal, fechada = false, enviando = false;

  function abrir() {
    clearTimeout(tentar);
    fonte?.close();
    fonte = new EventSource(`${API}/salas/${codigo}/eventos?papel=${papel}&aparelho=${aparelho}`);
    fonte.addEventListener('estado', (ev) => { estado = JSON.parse(ev.data); aoCair(false); marcarPartida(estado.fase); aoMudar(estado); });
    fonte.addEventListener('traco', (ev) => aoTraco(JSON.parse(ev.data)));
    fonte.addEventListener('ir', (ev) => aoIr(JSON.parse(ev.data).sala));
    fonte.onerror = async () => {
      aoCair(true);
      if (fonte.readyState !== EventSource.CLOSED || fechada) return;
      try { if (!(await verSala(codigo))) return aoPerder(); } catch { /* sem rede: tenta de novo */ }
      if (!fechada) tentar = setTimeout(abrir, 2000);
    };
  }
  function abrirCanal() {
    if (papel !== 'celular') return;
    clearTimeout(tentarCanal);
    if (canal) { canal.onclose = null; canal.close(); }
    canal = new WebSocket(`${location.protocol.replace('http', 'ws')}//${location.host}${API}/traco?sala=${codigo}&aparelho=${aparelho}`);
    canal.onopen = () => aoAbrirTraco?.();
    canal.onclose = () => { if (!fechada) tentarCanal = setTimeout(abrirCanal, 800); };
  }
  const tudo = () => { abrir(); abrirCanal(); };
  const voltar = () => { if (document.visibilityState === 'visible') tudo(); };
  document.addEventListener('visibilitychange', voltar);
  addEventListener('online', tudo);
  tudo();

  return {
    codigo,
    endereco: `${location.host}/traco-secreto`,
    qr: `${API}/salas/${codigo}/qr`,
    galeria: () => pedir(`/salas/${codigo}/galeria`),
    // Devolve false se o canal caiu: quem chama reenvia em aoAbrirTraco.
    traco(m) {
      if (canal?.readyState !== WebSocket.OPEN) return false;
      canal.send(JSON.stringify(m));
      return true;
    },
    async agir(tipo, dados = {}) {
      if (enviando || !estado) return false;
      enviando = true;
      try {
        const { rev } = await pedir(`/salas/${codigo}/acao`, { ...dados, tipo, aparelho, rev: estado.rev }) ?? {};
        if (rev > estado.rev) estado.rev = rev;
        return Boolean(rev);
      } catch (erro) {
        aoAvisar(erro instanceof TypeError ? 'Sem internet. Tente de novo.' : erro.message);
        return false;
      } finally { enviando = false; }
    },
    fechar() {
      fechada = true;
      clearTimeout(tentar);
      clearTimeout(tentarCanal);
      fonte.close();
      canal?.close();
      document.removeEventListener('visibilitychange', voltar);
      removeEventListener('online', tudo);
    },
  };
}
