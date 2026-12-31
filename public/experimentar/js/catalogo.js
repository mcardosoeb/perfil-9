// Os jogos em teste. O servidor usa a mesma lista para aceitar os recados e as salas.
// pronto: já saiu dos testes. Tem card no hub e endereço próprio (/ID), e não pede avaliação.
// um: o que muda quando um jogo de TV é jogado com um celular só, de mão em mão (/ID/um-celular, em jogos/ID-um.js).
// tela 'tv': cenário na TV e um celular por pessoa. tela 'um': um aparelho só para todos.
export const JOGOS = [
  { id: 'pescaria', pronto: true, nome: 'Pescaria no Paraná', tela: 'tv', min: 1, max: 8, tempo: '2 minutos', cor: '#0b5a66', tinta: '#ffffff', letra: 'shrikhand',
    frase: 'Lance a linha, espere a fisgada e puxe sem arrebentar.',
    regras: ['Segure Lançar: quanto mais tempo, mais fundo vai a linha. Os grandes ficam no fundo.', 'Quando o celular avisar, toque em Fisgar.', 'Segure para puxar e solte quando a linha ficar esticada demais.', 'Ganha quem juntar mais quilos.'],
    um: { frase: 'Cada um pesca durante 1 minuto e passa o celular adiante.', regras: ['Um de cada vez: são 60 segundos de pesca para cada pessoa.', 'Segure Lançar: quanto mais tempo, mais fundo vai a linha. Os grandes ficam no fundo.', 'Quando o anzol tremer, toque em Fisgar. Segure para puxar e solte se a linha ficar vermelha.', 'Ganha quem juntar mais quilos.'] } },
  { id: 'leilao', pronto: true, nome: 'Leilão dos Baús', tela: 'tv', min: 2, max: 8, tempo: '8 minutos', cor: '#5b1a45', tinta: '#ffffff', letra: 'rye',
    frase: 'Lances secretos em baús fechados. Pode vir ouro ou um mico.',
    regras: ['Todos começam com 20 moedas e dão um lance secreto.', 'Uma pessoa por rodada espia o baú. Ela pode contar a verdade ou blefar.', 'O maior lance paga e abre. Pode ter ouro, bomba, mico ou ímã, que leva tudo o que os outros apostaram.', 'Depois de 10 baús, vence quem tiver mais moedas.'],
    um: { frase: 'Um espia em segredo, e o leilão é aberto, com o celular no meio da mesa.', regras: ['Todos começam com 20 moedas e ganham 2 a cada baú.', 'O celular vai para uma pessoa, que espia o baú sozinha. Ela pode contar a verdade ou blefar.', 'Com o celular na mesa, cada um toca no seu nome para cobrir o lance. Se ninguém cobrir, o martelo bate.', 'O maior lance paga e abre. Pode ter ouro, bomba, mico ou ímã, que leva tudo o que os outros apostaram.', 'Depois de 10 baús, vence quem tiver mais moedas.'] } },
  { id: 'infiltrado', nome: 'O Infiltrado', tela: 'um', min: 3, max: 10, tempo: '5 minutos por rodada', cor: '#2c4a5e', tinta: '#ffffff', letra: 'special-elite',
    frase: 'Todos sabem a palavra, menos um. Quem está fingindo?',
    regras: ['O aparelho passa de mão em mão. Todos veem a palavra, menos o infiltrado.', 'Cada um diz uma dica curta. Se for clara demais, o infiltrado descobre a palavra.', 'A família vota. Se pegar o infiltrado, ele ainda pode se salvar dizendo a palavra.'] },
  { id: 'batata', nome: 'Batata Quente', tela: 'um', min: 2, max: 10, tempo: '5 minutos', cor: '#e4570f', tinta: '#ffffff', letra: 'luckiest-guy',
    frase: 'Diga uma palavra do tema e passe antes que exploda.',
    regras: ['Diga uma palavra do tema e toque na batata para passar a vez.', 'Ninguém sabe quando ela explode.', 'Quem estiver com a batata na hora perde uma vida. São três para cada um.'] },
  { id: 'vila', nome: 'Noite na Vila', tela: 'um', min: 5, max: 12, tempo: '15 minutos', cor: '#221c52', tinta: '#ffffff', letra: 'almendra',
    frase: 'O aparelho narra a história. Descubram quem é o lobo.',
    regras: ['Cada um vê em segredo quem é: lobo, vidente, curandeira ou morador.', 'À noite todos fecham os olhos, e o narrador chama um de cada vez.', 'De dia a vila conversa e vota em um suspeito.', 'A vila vence se pegar os lobos. Os lobos vencem quando forem tantos quanto os moradores.'] },
];
export const achar = (id) => JOGOS.find((j) => j.id === id);
export const caminho = (j) => (j.pronto ? `/${j.id}` : `/experimentar/${j.id}`);
export const PREFIXO = 'teste-'; // como as prévias aparecem na Central
export const naCentral = (j) => (j.pronto ? j.id : PREFIXO + j.id);
