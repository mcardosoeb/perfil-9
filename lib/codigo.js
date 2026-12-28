// Código das salas. É só ele que separa uma família da outra: sorteado, e nunca igual ao de outra sala.
import { randomInt } from 'node:crypto';

export const CASA = 'CASA'; // aposentado: era o código da sala do dono, aberto a todos até a 1.28
const LETRAS = 'ABCDEFGHJKLMNPRSTUVXZ'; // sem as que se confundem (I, O, Q)

export function sortearCodigo(existe) {
  let codigo;
  do codigo = Array.from({ length: 4 }, () => LETRAS[randomInt(LETRAS.length)]).join(''); while (codigo === CASA || existe(codigo));
  return codigo;
}

// Limite de pedidos por IP, em janelas de 10 minutos.
export function criarLimite(ErroHttp) {
  const usos = new Map();
  const chaveDe = (req, tipo) => `${tipo}|${req.headers['x-real-ip'] || req.socket.remoteAddress}`;
  const recusar = () => { throw new ErroHttp(429, 'Muitas tentativas. Espere alguns minutos.'); };
  function limitar(req, tipo, maximo) {
    const chave = chaveDe(req, tipo), agora = Date.now(), uso = usos.get(chave);
    if (!uso || uso.ate < agora) usos.set(chave, { n: 1, ate: agora + 10 * 60_000 });
    else if (++uso.n > maximo) recusar();
  }
  return {
    limitar,
    // Quem erra códigos demais para de receber qualquer sala, também a que acertaria.
    achar(req, codigo, buscar, mensagem) {
      const uso = usos.get(chaveDe(req, 'erro'));
      if (uso && uso.n >= 60 && uso.ate >= Date.now()) recusar();
      // 410 e não 404: a página antiga, ainda aberta, recarregaria a sala CASA sem parar.
      if (codigo === CASA) throw new ErroHttp(410, 'Esta sala mudou de código. Recarregue a página.');
      const sala = buscar(codigo);
      if (sala) return sala;
      limitar(req, 'erro', 60);
      throw new ErroHttp(404, mensagem);
    },
    limpar() { for (const [chave, uso] of usos) if (uso.ate < Date.now()) usos.delete(chave); },
  };
}
