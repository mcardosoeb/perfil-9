// O que se pode escrever no palpite a distância: letra maiúscula sem acento, número, espaço e hífen.
// Sem tela nem rede: o celular usa enquanto a pessoa escreve, e as regras (lib/jogo.js) conferem de novo.
export const maiusculas = (t) => String(t).normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().replace(/[^A-Z0-9 -]/g, '');
