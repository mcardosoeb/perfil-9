// Liga o aparelho à sala: recebe o estado ao vivo (SSE) e manda as ações (POST).
import { marcarPartida } from '../js/jogou.js';

const API = '/sorteio/api';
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

export function conectar(codigo, papel, { aoMudar, aoCair, aoPerder }) {
  let fonte, estado, tentar, fechada = false;
  function abrir() {
    clearTimeout(tentar);
    fonte?.close();
    fonte = new EventSource(`${API}/salas/${codigo}/eventos?papel=${papel}`);
    fonte.onmessage = (ev) => { estado = JSON.parse(ev.data); aoCair(false); if (estado.saiu.length) marcarPartida('sorteio'); aoMudar(estado); };
    fonte.onerror = async () => {
      aoCair(true);
      if (fonte.readyState !== EventSource.CLOSED || fechada) return;
      try { if (!(await verSala(codigo))) { if (!fechada) aoPerder(); return; } } catch { /* sem rede: tenta de novo */ }
      if (!fechada) tentar = setTimeout(abrir, 2000);
    };
  }
  // O iPhone corta a ligação sem avisar quando a tela apaga.
  const voltar = () => { if (document.visibilityState === 'visible') abrir(); };
  document.addEventListener('visibilitychange', voltar);
  addEventListener('online', abrir);
  abrir();
  return {
    codigo, endereco: `${location.host}/sorteio`, qr: `${API}/salas/${codigo}/qr`,
    // Devolve { repetidos }, ou lança o erro com o recado pronto para mostrar.
    async agir(tipo, dados = {}) {
      try {
        const r = await pedir(`/salas/${codigo}/acao`, { ...dados, tipo, rev: estado?.rev });
        if (!r) throw new Error('Esta sala não existe mais.');
        return r;
      } catch (erro) { throw new Error(recadoDe(erro)); }
    },
    fechar() {
      fechada = true;
      clearTimeout(tentar);
      fonte.close();
      document.removeEventListener('visibilitychange', voltar);
      removeEventListener('online', abrir);
    },
  };
}
