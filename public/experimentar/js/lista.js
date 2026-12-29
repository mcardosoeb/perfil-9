import { JOGOS } from './catalogo.js';
import { nota } from './nota.js';

const cartao = (j) => `<li style="--cor:${j.cor};--tinta:${j.tinta};--letra:'${j.letra}'"><a href="/experimentar/${j.id}"><img src="/experimentar/capas/${j.id}.jpg" width="800" height="450" alt="" loading="lazy"><h3>${j.nome}</h3><p>${j.frase}</p><p class="ficha-jogo">${j.min} a ${j.max} pessoas, ${j.tempo}</p></a>${nota(j)}</li>`;
const grupo = (titulo, texto, tela) => !JOGOS.some((j) => !j.pronto && j.tela === tela) ? '' : `<section><h2>${titulo}</h2><p>${texto}</p><ul>${JOGOS.filter((j) => !j.pronto && j.tela === tela).map(cartao).join('')}</ul></section>`;
document.querySelector('main').innerHTML = grupo('Na TV, com um celular por pessoa', 'Está sem companhia? Dá para completar com robôs.', 'tv') + grupo('Com um aparelho só', 'Um celular ou tablet passa de mão em mão.', 'um');
for (const j of JOGOS) document.fonts.add(new FontFace(j.letra, `url(/experimentar/fontes/${j.letra}.woff2)`, { display: 'swap' }));
