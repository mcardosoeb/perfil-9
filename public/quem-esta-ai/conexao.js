// A ligação entre a TV, onde o jogo roda, e o celular do adulto, que comanda.
const API = '/quem-esta-ai/api/salas';
const mandar = (rota, corpo) => fetch(rota, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
async function resposta(r) {
  const c = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(c.erro ?? 'Algo deu errado. Tente de novo.'), { status: r.status });
  return c;
}
export const qr = (codigo) => `${API}/${codigo}/qr`;
export const endereco = () => `${location.host}/quem-esta-ai/celular`;

// guardada: { codigo, chave } da última vez, para o celular continuar valendo depois de recarregar a TV.
export async function ligarTv(guardada, { aoAgir, aoCelulares }) {
  const chave = guardada?.chave ?? Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
  let codigo = guardada?.codigo, fonte, tentar, tela = null, enviando = false, pendente = false, fechada = false;
  const registrar = async () => { ({ codigo } = await resposta(await mandar(API, { codigo, chave }))); };

  async function enviar() {
    pendente = true;
    if (enviando) return;
    enviando = true;
    while (pendente && !fechada) {
      pendente = false;
      try { await resposta(await mandar(`${API}/${codigo}/tela`, { chave, tela })); } catch { break; } // ao religar, a tela vai de novo
    }
    enviando = false;
  }
  function abrir() {
    clearTimeout(tentar);
    fonte?.close();
    fonte = new EventSource(`${API}/${codigo}/eventos?papel=tv&chave=${chave}`);
    fonte.onopen = enviar;
    fonte.onmessage = (ev) => { const d = JSON.parse(ev.data); if (d.acao) aoAgir(d.acao); else aoCelulares(d.celulares); };
    fonte.onerror = () => {
      if (fonte.readyState !== EventSource.CLOSED || fechada) return; // caindo só a rede, o navegador volta sozinho
      tentar = setTimeout(religar, 2000);
    };
  }
  async function religar() {
    try { await registrar(); } catch { if (!fechada) tentar = setTimeout(religar, 5000); return; }
    if (!fechada) abrir();
  }
  await registrar();
  abrir();
  return {
    get sala() { return { codigo, chave }; },
    mostrar(nova) { tela = nova; enviar(); },
    fechar() { fechada = true; clearTimeout(tentar); fonte.close(); mandar(`${API}/${codigo}/tela`, { chave, tela: null }).catch(() => {}); },
  };
}

export async function ligarCelular(codigo, { aoMudar, aoCair, aoPerder }) {
  await resposta(await fetch(`${API}/${codigo}`));
  let fonte, tentar, falhas = 0;
  function abrir() {
    clearTimeout(tentar);
    fonte?.close();
    fonte = new EventSource(`${API}/${codigo}/eventos?papel=celular`);
    fonte.onmessage = (ev) => { falhas = 0; aoMudar(JSON.parse(ev.data)); };
    fonte.onerror = () => {
      aoCair();
      if (fonte.readyState !== EventSource.CLOSED) return;
      // O servidor reiniciou e a TV ainda não voltou. Poucas tentativas: código errado demais bloqueia a internet da casa.
      if (++falhas > 8) return parar();
      tentar = setTimeout(abrir, 4000);
    };
  }
  const acordar = () => { if (document.visibilityState === 'visible') abrir(); };
  function parar() {
    clearTimeout(tentar);
    fonte.close();
    document.removeEventListener('visibilitychange', acordar);
    removeEventListener('online', abrir);
    aoPerder();
  }
  document.addEventListener('visibilitychange', acordar);
  addEventListener('online', abrir);
  abrir();
  return { agir: async (tipo, valor, n) => resposta(await mandar(`${API}/${codigo}/acao`, { tipo, valor, n })) };
}
