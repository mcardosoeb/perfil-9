// Pratos e ingredientes, usados pelo servidor e pelas telas. Cada nome é também o arquivo da figura.
export const INGREDIENTES = {
  'cut-of-meat': 'Carne', bacon: 'Bacon', banana: 'Banana', 'cheese-wedge': 'Queijo', tomato: 'Tomate', 'leafy-green': 'Alface', egg: 'Ovo', fish: 'Peixe',
  'hot-dog': 'Vina', onion: 'Cebola', potato: 'Batata', carrot: 'Cenoura', 'ear-of-corn': 'Milho', 'red-apple': 'Maçã', chestnut: 'Pinhão', 'baguette-bread': 'Pão',
  'glass-of-milk': 'Leite', 'chocolate-bar': 'Chocolate', strawberry: 'Morango', lemon: 'Limão',
};
export const PRATOS = [
  ['Barreado', 'pot-of-food', ['cut-of-meat', 'onion', 'banana']],
  ['Entrevero de pinhão', 'shallow-pan-of-food', ['chestnut', 'bacon', 'cut-of-meat', 'tomato']],
  ['Cachorro-quente', 'hot-dog', ['baguette-bread', 'hot-dog', 'tomato']],
  ['X-salada', 'hamburger', ['baguette-bread', 'cut-of-meat', 'cheese-wedge', 'leafy-green']],
  ['Omelete', 'egg', ['egg', 'cheese-wedge', 'onion']],
  ['Pizza de milho', 'pizza', ['cheese-wedge', 'tomato', 'ear-of-corn']],
  ['Torta de maçã', 'pie', ['red-apple', 'egg', 'glass-of-milk']],
  ['Cuca de banana', 'birthday-cake', ['banana', 'egg', 'glass-of-milk']],
  ['Bolo de chocolate', 'birthday-cake', ['chocolate-bar', 'egg', 'glass-of-milk', 'strawberry']],
  ['Bolo de cenoura', 'birthday-cake', ['carrot', 'egg', 'chocolate-bar']],
  ['Salada', 'green-salad', ['leafy-green', 'tomato', 'carrot', 'ear-of-corn']],
  ['Peixe assado', 'fish', ['fish', 'potato', 'lemon']],
  ['Maionese', 'potato', ['potato', 'egg', 'carrot']],
  ['Sanduíche', 'sandwich', ['baguette-bread', 'egg', 'bacon']],
  ['Pudim de leite', 'custard', ['glass-of-milk', 'egg', 'lemon']],
  ['Sopa de legumes', 'pot-of-food', ['potato', 'carrot', 'onion', 'ear-of-corn']],
  ['Moqueca', 'curry-rice', ['fish', 'tomato', 'onion', 'lemon']],
  ['Paçoca de pinhão', 'pot-of-food', ['chestnut', 'cut-of-meat', 'onion']],
];
