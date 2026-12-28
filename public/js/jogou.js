// Marca que este aparelho já jogou, em qualquer jogo: o pedido de ajuda do hub só aparece depois disso.
// Quem grava o cookie é o servidor, porque o Safari apaga em 7 dias o que a página guarda sozinha.
export const jaJogou = () => /(?:^|;\s*)jogou=1/.test(document.cookie);
let pedindo = false;

export function marcarPartida(fase) {
  if (fase === 'cadastro' || pedindo || jaJogou()) return;
  pedindo = true;
  fetch('/api/apoio/jogou', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
    .catch(() => { /* tenta na próxima jogada */ })
    .finally(() => { pedindo = false; });
}
