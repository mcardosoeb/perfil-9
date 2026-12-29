// Figuras da casa: imagens que o adulto escolhe. Ficam só neste aparelho (IndexedDB) e nunca são enviadas ao servidor.
const LADO = 700;
let banco;
function abrir() {
  return banco ??= new Promise((ok, falha) => {
    const p = indexedDB.open('quem-esta-ai', 1);
    p.onupgradeneeded = () => p.result.createObjectStore('figuras', { keyPath: 'id' });
    p.onsuccess = () => ok(p.result);
    p.onerror = () => falha(p.error);
  });
}
async function usar(modo, tarefa) {
  const t = (await abrir()).transaction('figuras', modo), p = tarefa(t.objectStore('figuras'));
  return new Promise((ok, falha) => { t.oncomplete = () => ok(p.result); t.onerror = t.onabort = () => falha(t.error); });
}
export const listar = () => usar('readonly', (s) => s.getAll());
export const tirar = (id) => usar('readwrite', (s) => s.delete(id));
export async function guardar(figura) {
  navigator.storage?.persist?.(); // pede ao navegador para não apagar sozinho
  await usar('readwrite', (s) => s.put(figura));
}

export async function lerImagem(arquivo) {
  const url = await new Promise((ok, falha) => { const l = new FileReader(); l.onload = () => ok(l.result); l.onerror = falha; l.readAsDataURL(arquivo); });
  const img = new Image();
  img.src = url;
  await img.decode();
  const escala = Math.min(1, LADO / Math.max(img.naturalWidth, img.naturalHeight));
  const tela = document.createElement('canvas');
  tela.width = Math.max(1, Math.round(img.naturalWidth * escala));
  tela.height = Math.max(1, Math.round(img.naturalHeight * escala));
  tela.getContext('2d').drawImage(img, 0, 0, tela.width, tela.height);
  return tela;
}

// Tira o fundo: a partir das bordas, apaga tudo o que tem cor parecida com a da borda e está ligado a ela.
// Devolve os pixels com transparência e quanto sobrou da figura (0 a 1).
export function tirarFundo({ data, width: w, height: h }, tolerancia) {
  const px = new Uint8ClampedArray(data), fora = new Uint8Array(w * h), pilha = [];
  const borda = [];
  for (let x = 0; x < w; x++) borda.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) borda.push(y * w, y * w + w - 1);
  const opacos = borda.filter((i) => px[i * 4 + 3] > 40);
  const meio = (c) => { const v = opacos.map((i) => px[i * 4 + c]).sort((a, b) => a - b); return v[v.length >> 1] ?? 255; };
  const fundo = [meio(0), meio(1), meio(2)], limite = tolerancia * tolerancia * 3;
  const some = (i) => {
    const p = i * 4;
    return px[p + 3] <= 40 || (px[p] - fundo[0]) ** 2 + (px[p + 1] - fundo[1]) ** 2 + (px[p + 2] - fundo[2]) ** 2 <= limite;
  };
  const ver = (i) => { if (!fora[i] && some(i)) { fora[i] = 1; pilha.push(i); } };
  borda.forEach(ver);
  while (pilha.length) {
    const i = pilha.pop(), x = i % w;
    if (x) ver(i - 1);
    if (x < w - 1) ver(i + 1);
    if (i >= w) ver(i - w);
    if (i < w * (h - 1)) ver(i + w);
  }
  let resta = 0, x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let i = 0; i < w * h; i++) {
    if (fora[i]) { px[i * 4 + 3] = 0; continue; }
    resta++;
    const x = i % w, y = (i - x) / w;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return { px, resta: resta / (w * h), corte: resta ? [x0, y0, x1 - x0 + 1, y1 - y0 + 1] : null };
}

export function recortar(tela, tolerancia) {
  const w = tela.width, h = tela.height;
  const { px, resta, corte } = tirarFundo(tela.getContext('2d').getImageData(0, 0, w, h), tolerancia);
  if (!corte) return null;
  const inteira = document.createElement('canvas'), justa = document.createElement('canvas');
  inteira.width = w; inteira.height = h;
  inteira.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0);
  [justa.width, justa.height] = [corte[2], corte[3]];
  justa.getContext('2d').drawImage(inteira, -corte[0], -corte[1]);
  return { url: justa.toDataURL('image/png'), resta };
}

// Para foto com fundo cheio, em que a silhueta não dá certo: quadradinhos grandes no lugar do contorno.
export function quadradinhos(tela) {
  const p = document.createElement('canvas'), g = document.createElement('canvas'), n = 9;
  const e = n / Math.max(tela.width, tela.height);
  p.width = Math.max(2, Math.round(tela.width * e)); p.height = Math.max(2, Math.round(tela.height * e));
  p.getContext('2d').drawImage(tela, 0, 0, p.width, p.height);
  g.width = tela.width; g.height = tela.height;
  const c = g.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.drawImage(p, 0, 0, g.width, g.height);
  return { url: tela.toDataURL('image/jpeg', 0.86), capa: g.toDataURL('image/png') };
}
