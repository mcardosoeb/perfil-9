// Peças usadas pela TV e pelo celular.
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ESCAPES[c]);
export const TIMES = ['Vermelho', 'Azul'];
export const TINTAS = ['#e0162b', '#1748e6'];
export const DESAFIOS = {
  'um-traco': { nome: 'Um traço só', regra: 'Tirou o dedo, acabou o desenho.' },
  'cabeca-baixo': { nome: 'De cabeça para baixo', regra: 'Na TV, o desenho aparece virado.' },
  some: { nome: 'Desenho que some', regra: 'Cada traço apaga em poucos segundos.' },
};
export const pontos = (n) => `${n} ${n === 1 ? 'ponto' : 'pontos'}`;
export const jogador = (e, id) => e.jogadores.find((j) => j.id === id);
export const artistas = (e) => e.artistas.map((id) => jogador(e, id));
export const juntar = (nomes) => (nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}` : nomes[0] ?? '');
export const nomesDe = (e, ids) => juntar(ids.map((id) => jogador(e, id)?.nome ?? '?'));

export function guardar(chave, valor) { try { localStorage.setItem(chave, valor); } catch { /* modo privado */ } }
export function ler(chave) { try { return localStorage.getItem(chave); } catch { return null; } }

// Cada aparelho conta sozinho a partir do que o servidor mandou.
export function criarRelogio(aoContar) {
  let fim = 0, prazo = null, ultimo = null, ritmo = null;
  const contar = () => {
    const segundos = Math.max(0, Math.ceil((fim - Date.now()) / 1000));
    if (segundos === ultimo) return;
    ultimo = segundos;
    aoContar(segundos);
  };
  const parar = () => { clearInterval(ritmo); ritmo = null; };
  return {
    acertar(e) {
      if (!e.prazo) { prazo = null; return parar(); }
      if (prazo !== e.prazo) { prazo = e.prazo; fim = Date.now() + e.prazo - e.agora; ultimo = null; }
      ritmo ??= setInterval(contar, 200);
      contar();
    },
    repetir() { ultimo = null; if (ritmo) contar(); },
    parar,
  };
}

let trava = null;
export async function manterAcesa() {
  if (trava || !navigator.wakeLock || document.visibilityState !== 'visible') return;
  try {
    trava = await navigator.wakeLock.request('screen');
    trava.addEventListener('release', () => { trava = null; });
  } catch { trava = null; }
}
