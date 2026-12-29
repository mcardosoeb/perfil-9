// Liga o aparelho à sala: recebe o estado ao vivo e manda as ações.
import { avisar, guardar, ler } from './ui.js';
import { marcarPartida } from './jogou.js';

let aparelho = ler('aparelho');
if (!aparelho) {
  aparelho = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
  guardar('aparelho', aparelho);
}

async function pedir(rota, opcoes) {
  const r = await fetch(rota, opcoes);
  if (r.status === 404 || r.status === 410) return null; // 410: o código CASA, aposentado
  const c = await r.json();
  if (!r.ok) throw new Error(c.erro);
  return c;
}
export const listarSalas = () => pedir('/api/salas');
export const criarSala = (nome) => pedir('/api/salas', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nome }) });
// null: não existe; erro: sem conexão.
export const verSala = (codigo) => pedir(`/api/salas/${codigo}`);

export function conectar(codigo, papel, { aoMudar, aoCair, aoPerder }) {
  let fonte, estado, tentar, fechada = false, enviando = false;

  function abrir() {
    clearTimeout(tentar);
    fonte?.close();
    fonte = new EventSource(`/api/salas/${codigo}/eventos?papel=${papel}&aparelho=${aparelho}`);
    fonte.onmessage = (ev) => { estado = JSON.parse(ev.data); aoCair(false); marcarPartida(estado.fase); aoMudar(estado); };
    fonte.onerror = async () => {
      aoCair(true);
      if (fonte.readyState !== EventSource.CLOSED || fechada) return;
      try { if (!(await verSala(codigo))) return aoPerder(); } catch { /* sem rede: tenta de novo */ }
      if (!fechada) tentar = setTimeout(abrir, 2000);
    };
  }
  const voltar = () => { if (document.visibilityState === 'visible') abrir(); };
  document.addEventListener('visibilitychange', voltar);
  addEventListener('online', abrir);
  abrir();

  return {
    async agir(tipo, dados = {}, calado = false) {
      if (enviando || !estado) return false;
      enviando = true;
      try {
        const r = await fetch(`/api/salas/${codigo}/acao`, {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ...dados, tipo, aparelho, rev: estado.rev }),
        });
        if (!r.ok) { if (!calado) avisar((await r.json()).erro); }
        else estado.rev = (await r.json()).rev;
        return r.ok;
      } catch {
        avisar('Sem internet. Tente de novo.');
        return false;
      } finally { enviando = false; }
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
