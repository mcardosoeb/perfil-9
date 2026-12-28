import test from 'node:test';
import assert from 'node:assert/strict';
import { adivinharCategoria, montarCarta, simples } from '../public/js/pistas.js';

const extract = `O tucano-toco (Ramphastos toco) é uma ave da família dos ranfastídeos que vive na América do Sul. O habitat do tucano é o cerrado brasileiro. Os tucanos comem frutas, insetos e ovos de outros pássaros.
== Descrição ==
O tucano possui um bico grande e leve de cor alaranjada. O tucano tem o corpo coberto por penas pretas e a garganta branca. O bico ajuda a controlar a temperatura do corpo nos dias mais quentes. Os ninhos são feitos em ocos de árvores altas, longe dos predadores do chão.
O tucano pode viver até vinte anos na natureza. Este fato é conhecido por todos os moradores da região. As duas asas são curtas para o tamanho do corpo do animal. A fêmea põe de dois a quatro ovos brancos por ninhada. Ele também canta de manhã bem cedo no alto das árvores.`;

test('monta 16 pistas do artigo sem entregar a resposta nem trocar o sentido', () => {
  const c = montarCarta('tucano', { title: 'Tucano-toco', extract, description: 'espécie de ave' });
  assert.equal(c.resposta, 'Tucano');
  assert.equal(c.categoria, 'animal');
  assert.equal(new Set(c.pistas).size, 16);
  assert.ok(c.pistas.every((p) => !simples(p).includes('tucan')));
  assert.equal(c.pistas[0], 'É uma ave da família dos ranfastídeos que vive na América do Sul');
  assert.ok(!c.pistas.some((p) => p.startsWith('É o cerrado'))); // quem é o cerrado é o habitat, não o tucano
  assert.ok(!c.pistas.some((p) => /^(Este|Ele)/.test(p)));
});

test('artigo curto demais não vira carta', () => {
  assert.equal(montarCarta('tucano', { title: 'Tucano', extract: 'O tucano é uma ave.' }), null);
});

test('adivinha a categoria pelo começo do artigo', () => {
  const casos = [
    ['Santos Dumont', 'aeronauta e inventor brasileiro', 'Alberto Santos Dumont (Palmira, 20 de julho de 1873 — Guarujá, 23 de julho de 1932) foi um aeronauta.', 'pessoa'],
    ['Curitiba', 'município e capital do Paraná', 'Curitiba é um município brasileiro.', 'lugar'],
    ['Geladeira', 'eletrodoméstico', 'Geladeira é um eletrodoméstico que conserva alimentos.', 'objeto'],
    ['Lasanha', 'prato italiano', 'Lasanha é uma massa em camadas.', 'comida'], ['Orquídea', 'família de plantas', 'As orquídeas são uma flor muito cultivada.', 'natureza'],
    ['Frevo', 'dança brasileira', 'O frevo é um ritmo do Recife.', 'tradicao'],
    ['WhatsApp', 'aplicativo de mensagens', 'WhatsApp é um aplicativo de mensagens.', 'digital'], ['1984', '', '', 'ano'],
  ];
  for (const [palavra, descricao, texto, certa] of casos) assert.equal(adivinharCategoria(palavra, descricao, texto), certa, palavra);
});
