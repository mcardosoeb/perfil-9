// Eco ao contrário: grava, toca de trás para frente, grava a imitação e desvira. O som fica só na memória do aparelho.
import { audio, tocar } from '../js/som.js';
import { baralhar, esc, um, vibrar } from '../js/util.js';

export const SONS = ['palmas', 'tempo', 'botao'];
const MAXIMO = 5;
const IDEIAS = ['Bom dia, meu amor', 'Hoje tem pinhão', 'Cadê o meu chinelo?', 'Passa o café', 'A Flora comeu o pão', 'Quem quer sorvete?', 'O sapo não lava o pé', 'Vamos para a praia', 'Olha a chuva chegando', 'Eu quero mais bolo', 'Apaga a luz', 'O gato subiu no telhado', 'Lava essa louça', 'Tem jacaré no rio', 'Feliz aniversário', 'Acorda, preguiçoso'];

export function jogar(no, { nomes, sair }) {
  const pontos = Object.fromEntries(nomes.map((n) => [n, 0]));
  let fluxo = null, gravador = null, fonte = null, vivo = true, vez = 0, ideias = [], corte = 0, quadro = 0;
  let original = null, imitacao = null;
  const parar = () => { try { fonte?.stop(); } catch { /* já acabou */ } fonte = null; };

  async function microfone() {
    if (fluxo?.active) return fluxo;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('Este navegador não grava som. Tente pelo Chrome ou pelo Safari.');
    try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch { /* só no iPhone */ }
    try { fluxo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } }); } catch { throw new Error('O jogo precisa do microfone. Libere o microfone para este site e tente de novo.'); }
    return fluxo;
  }
  // Tira o silêncio das pontas, para a volta começar logo na voz.
  function aparar(som) {
    const d = som.getChannelData(0), taxa = som.sampleRate, bloco = Math.floor(taxa / 50);
    let pico = 0;
    for (let i = 0; i < d.length; i += 8) pico = Math.max(pico, Math.abs(d[i]));
    if (pico < 0.012) return null;
    const alto = (i) => { let s = 0; for (let k = i; k < Math.min(d.length, i + bloco); k++) s = Math.max(s, Math.abs(d[k])); return s > pico * 0.09; };
    let a = 0, b = d.length - bloco;
    while (a < b && !alto(a)) a += bloco;
    while (b > a && !alto(b)) b -= bloco;
    a = Math.max(0, a - bloco * 3); b = Math.min(d.length, b + bloco * 5);
    const novo = audio().createBuffer(1, Math.max(1, b - a), taxa), saida = novo.getChannelData(0), ganho = Math.min(6, 0.9 / pico);
    for (let i = a; i < b; i++) saida[i - a] = d[i] * ganho;
    return novo;
  }
  function virar(som) {
    const novo = audio().createBuffer(1, som.length, som.sampleRate);
    novo.getChannelData(0).set(Float32Array.from(som.getChannelData(0)).reverse());
    return novo;
  }
  function ouvir(som, aoFim) {
    parar();
    const ctx = audio(), esta = fonte = ctx.createBufferSource();
    esta.buffer = som; esta.connect(ctx.destination);
    esta.onended = () => { if (fonte === esta) { fonte = null; aoFim?.(); } };
    esta.start();
    return som.duration;
  }

  const tela = (html, acoes = {}) => {
    no.innerHTML = html;
    for (const [seletor, fazer] of Object.entries(acoes)) for (const b of no.querySelectorAll(seletor)) b.addEventListener('click', () => fazer(b));
  };
  const onda = '<div class="onda" aria-hidden="true">' + Array.from({ length: 21 }, () => '<i></i>').join('') + '</div>';

  // Botão de gravar: um toque começa, outro termina.
  function gravar(alvo, pronto) {
    const botao = no.querySelector('.gravar'), recado = no.querySelector('.recado-eco'), barras = [...no.querySelectorAll('.onda i')];
    botao.addEventListener('click', async () => {
      if (gravador?.state === 'recording') { gravador.stop(); return; }
      parar(); recado.textContent = '';
      let entrada;
      botao.disabled = true;
      try { entrada = await microfone(); } catch (erro) { recado.textContent = erro.message; return; } finally { botao.disabled = false; }
      if (!vivo || !botao.isConnected) return;
      const partes = [], ctx = audio(), analise = ctx.createAnalyser(), no2 = ctx.createMediaStreamSource(entrada), dados = new Uint8Array(analise.fftSize = 256);
      no2.connect(analise);
      const meu = gravador = new MediaRecorder(entrada);
      const medir = () => { analise.getByteTimeDomainData(dados); barras.forEach((b, i) => { b.style.transform = `scaleY(${(0.08 + Math.abs(dados[i * 12] - 128) / 60).toFixed(2)})`; }); quadro = requestAnimationFrame(medir); };
      meu.ondataavailable = (ev) => partes.push(ev.data);
      meu.onstop = async () => {
        clearTimeout(corte); cancelAnimationFrame(quadro); no2.disconnect();
        if (!vivo || !botao.isConnected) return;
        botao.classList.remove('gravando');
        let som = null;
        try { som = aparar(await audio().decodeAudioData(await new Blob(partes, { type: meu.mimeType }).arrayBuffer())); } catch { /* gravação vazia */ }
        if (!som) { botao.textContent = 'Gravar de novo'; recado.textContent = 'Não ouvi nada. Fale mais perto do aparelho.'; return; }
        pronto(som);
      };
      meu.start();
      vibrar(30);
      botao.classList.add('gravando'); botao.textContent = 'Parar';
      medir();
      corte = setTimeout(() => { if (meu.state === 'recording') meu.stop(); }, MAXIMO * 1000);
    });
  }

  function inicio() {
    const dono = nomes[vez % nomes.length], imita = nomes[(vez + 1) % nomes.length];
    if (!ideias.length) ideias = baralhar(IDEIAS);
    original = imitacao = null;
    tela(`<p><b>${esc(dono)}</b> grava uma frase curta. <b>${esc(imita)}</b> e os outros tampam os ouvidos.</p><p class="ideia">Uma ideia: “${ideias.pop()}”</p>${onda}<button type="button" class="gravar">Gravar</button><p class="recado-eco" role="status"></p>`);
    gravar(dono, (som) => { original = som; passar(dono, imita); });
  }
  function passar(dono, imita) {
    tela(`<h1>${esc(imita)}</h1><p>Ouça a frase ao contrário quantas vezes quiser. Depois grave a sua imitação, igualzinha.</p><button type="button" class="grande ouve">Ouvir ao contrário</button>${onda}<button type="button" class="gravar">Gravar a imitação</button><p class="recado-eco" role="status"></p>`, { '.ouve': () => { if (gravador?.state !== 'recording') ouvir(virar(original)); } });
    gravar(imita, (som) => { imitacao = som; adivinhar(dono, imita); });
  }
  function adivinhar(dono, imita) {
    const toca = () => ouvir(virar(imitacao));
    tela(`<h1>Que frase é essa?</h1><p>Esta é a imitação de ${esc(imita)}, desvirada. Menos ${esc(dono)}, todos podem adivinhar.</p><button type="button" class="grande ouve">Ouvir de novo</button><button type="button" class="grande claro revela">Mostrar a frase certa</button>`, { '.ouve': toca, '.revela': () => revelar(dono, imita) });
    toca();
  }
  function revelar(dono, imita) {
    tela(`<h1>A frase era…</h1><div class="lado-a-lado"><button type="button" class="grande certa-frase">Ouvir a frase</button><button type="button" class="grande claro volta-frase">Ouvir a imitação</button></div><p>Alguém adivinhou? Quem acertou e quem imitou ganham um ponto cada.</p><div class="escolhe">${nomes.filter((n) => n !== dono).map((n) => `<button type="button" data-nome="${esc(n)}">${esc(n)}</button>`).join('')}<button type="button" data-nome="">Ninguém</button></div>`, {
      '.certa-frase': () => ouvir(original), '.volta-frase': () => ouvir(virar(imitacao)),
      '[data-nome]': (b) => { const n = b.dataset.nome; if (n) { pontos[n] += 1; if (n !== imita) pontos[imita] += 1; tocar('palmas'); } else tocar('tempo'); placar(); },
    });
    ouvir(original);
  }
  function placar() {
    parar(); vez += 1;
    tela(`<h1>Placar</h1><ul class="placar">${Object.entries(pontos).sort((a, b) => b[1] - a[1]).map(([n, p]) => `<li><b>${esc(n)}</b><span>${p}</span></li>`).join('')}</ul><button type="button" class="grande mais">Vez de ${esc(nomes[vez % nomes.length])}</button><button type="button" class="grande claro chega">Terminar</button>`, { '.mais': inicio, '.chega': sair });
  }
  inicio();
  return () => {
    vivo = false; parar(); clearTimeout(corte); cancelAnimationFrame(quadro);
    if (gravador?.state === 'recording') gravador.stop();
    for (const t of fluxo?.getTracks() ?? []) t.stop();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* só no iPhone */ }
  };
}
