// Liga o aparelho à sala: recebe o estado e os traços ao vivo (SSE), manda ações (POST) e o desenho do dedo (WebSocket).
import { marcarPartida } from '../js/jogou.js';
import { guardar, ler } from './comum.js';

const API = '/imagem-cardoso/api';
let aparelho = ler('imagem-aparelho');
if (!aparelho) {
  aparelho = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
  guardar('imagem-aparelho', aparelho);
}

async function pedir(rota, corpo) {
  const r = await fetch(API + rota, corpo && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
  if (r.status === 404 || r.status === 410) return null;
  const c = await r.json();
  if (!r.ok) throw new Error(c.erro);
  return c;
}
export const listarSalas = () => pedir('/salas');
export const criarSala = (nome = '') => pedir('/salas', { nome });
export const verSala = (codigo) => pedir(`/salas/${codigo}`); // null: não existe; erro: sem conexão
export const recadoDe = (erro) => (erro instanceof TypeError ? 'Sem internet. Tente de novo.' : erro.message);

export function conectar(codigo, papel, { aoMudar, aoTraco, aoCair, aoPerder, aoAvisar, aoAbrirTraco }) {
  let fonte, canal, estado, tentar, tentarCanal, fechada = false, enviando = false;
  function abrir() {
    clearTimeout(tentar);
    fonte?.close();
    fonte = new EventSource(`${API}/salas/${codigo}/eventos?papel=${papel}&aparelho=${aparelho}`);
    fonte.addEventListener('estado', (ev) => { estado = JSON.parse(ev.data); aoCair(false); marcarPartida(estado.fase); aoMudar(estado); });
    fonte.addEventListener('traco', (ev) => aoTraco(JSON.parse(ev.data)));
    fonte.onerror = async () => {
      aoCair(true);
      if (fonte.readyState !== EventSource.CLOSED || fechada) return;
      try { if (!(await verSala(codigo))) { if (!fechada) aoPerder(); return; } } catch { /* sem rede: tenta de novo */ }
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
  // O iPhone corta a ligação sem avisar quando a tela apaga.
  const tudo = () => { abrir(); abrirCanal(); };
  const voltar = () => { if (document.visibilityState === 'visible') tudo(); };
  document.addEventListener('visibilitychange', voltar);
  addEventListener('online', tudo);
  tudo();
  return {
    codigo, endereco: `${location.host}/imagem-cardoso`, qr: `${API}/salas/${codigo}/qr`,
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
        const r = await pedir(`/salas/${codigo}/acao`, { ...dados, tipo, aparelho, rev: estado.rev });
        if (!r) throw new Error('Esta sala não existe mais.');
        if (r.rev > estado.rev) estado.rev = r.rev;
        return true;
      } catch (erro) { aoAvisar(recadoDe(erro)); return false; } finally { enviando = false; }
    },
    fechar() {
      fechada = true;
      clearTimeout(tentar);
      clearTimeout(tentarCanal);
      fonte.close();
      if (canal) { canal.onclose = null; canal.close(); }
      document.removeEventListener('visibilitychange', voltar);
      removeEventListener('online', tudo);
    },
  };
}
