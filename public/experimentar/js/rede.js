// Ligação ao vivo com a sala. Religa sozinha, e guarda a diferença entre o relógio daqui e o da partida.
import { guardar, lembrar } from './util.js';

export function aparelho() {
  let id = lembrar('aparelho');
  if (!id) { id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''); guardar('aparelho', id); }
  return id;
}

export function ligar({ sala, papel, aoEstado, aoEvento, aoErro, aoCair }) {
  let canal = null, espera = 500, acabou = false, base = 0, quando = 0;
  const endereco = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/experimentar/api/ao-vivo?sala=${sala}&papel=${papel}${papel === 'celular' ? `&aparelho=${aparelho()}` : ''}`;
  function abrir() {
    const este = canal = new WebSocket(endereco);
    este.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      espera = 500;
      if (m.e) { base = m.t; quando = performance.now(); aoEstado(m.e); }
      if (m.v) aoEvento(m.v, m.d);
      if (m.erro) aoErro(m.erro);
    };
    este.onclose = async () => {
      if (acabou || canal !== este) return;
      aoCair(false);
      try {
        const r = await fetch(`/experimentar/api/salas/${sala}`);
        if (r.status === 404) { acabou = true; return aoCair(true); }
      } catch { /* sem internet: tenta de novo */ }
      setTimeout(abrir, espera);
      espera = Math.min(8000, espera * 1.8);
    };
  }
  abrir();
  // O iPhone corta a ligação com a tela apagada e nem sempre avisa: na volta, liga de novo, para não ficar numa tela antiga.
  let saiu = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { saiu = Date.now(); return; }
    if (acabou) return;
    espera = 500;
    if (Date.now() - saiu > 3000 && canal.readyState <= 1) { const velho = canal; abrir(); velho.close(); }
  });
  return {
    mandar(acao) { if (canal.readyState === 1) canal.send(JSON.stringify(acao)); },
    agora: () => base + (performance.now() - quando) / 1000, // relógio da partida
  };
}

// Todo elemento com data-ate mostra os segundos que faltam; com data-total, vira barra.
export function relogios(agora) {
  const passo = () => {
    for (const no of document.querySelectorAll('[data-ate]')) {
      const falta = Math.max(0, Number(no.dataset.ate) - agora()), { total } = no.dataset;
      if (total) no.style.transform = `scaleX(${Math.min(1, falta / total).toFixed(3)})`;
      else { const texto = no.dataset.minutos !== undefined ? `${Math.floor(Math.ceil(falta) / 60)}:${String(Math.ceil(falta) % 60).padStart(2, '0')}` : String(Math.ceil(falta)); if (no.textContent !== texto) no.textContent = texto; }
      no.classList.toggle('acabando', total ? falta < total * 0.3 : falta <= 5);
    }
  };
  setInterval(passo, 100);
  return passo;
}
