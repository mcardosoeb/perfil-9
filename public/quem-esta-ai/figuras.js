// Temas do jogo. Cada figura: { id, nome, fala (com o artigo), imagem ou texto grande }.
const lista = (texto) => texto.trim().split('\n').map((linha) => {
  const [id, artigo, nome, extra] = linha.split('|').map((p) => p.trim());
  return { id, nome, fala: `${artigo} ${nome}`, imagem: id, extra };
});

const bichos = lista(`
elefante|o|Elefante
girafa|a|Girafa
gato|o|Gato
cachorro|o|Cachorro
vaca|a|Vaca
galo|o|Galo
porco|o|Porco
cavalo|o|Cavalo
macaco|o|Macaco
leao|o|Leão
tartaruga|a|Tartaruga
peixe|o|Peixe
coelho|o|Coelho
pato|o|Pato
borboleta|a|Borboleta
cobra|a|Cobra
jacare|o|Jacaré
ovelha|a|Ovelha
abelha|a|Abelha
zebra|a|Zebra
hipopotamo|o|Hipopótamo
sapo|o|Sapo
urso|o|Urso
rato|o|Rato
baleia|a|Baleia
pinguim|o|Pinguim`);

const personagens = lista(`
princesa|a|Princesa
sereia|a|Sereia
fada|a|Fada
robo|o|Robô
dragao|o|Dragão
papai-noel|o|Papai Noel
boneco-de-neve|o|Boneco de Neve
unicornio|o|Unicórnio
palhaco|o|Palhaço
dinossauro|o|Dinossauro`);

const coisas = lista(`
bola|a|Bola
casa|a|Casa
carro|o|Carro
banana|a|Banana
sol|o|Sol
lua|a|Lua
flor|a|Flor
arvore|a|Árvore
maca|a|Maçã
aviao|o|Avião
barco|o|Barco
chave|a|Chave
bicicleta|a|Bicicleta
trem|o|Trem
estrela|a|Estrela
balao|o|Balão
onibus|o|Ônibus
guarda-chuva|o|Guarda-chuva
sorvete|o|Sorvete`);

const ceu = lista(`
papai-do-ceu|o|Papai do Céu|Jesus
mamae-do-ceu|a|Mamãe do Céu|Nossa Senhora
anjo|o|Anjinho
igreja|a|Igreja
cruz|a|Cruz
terco|o|Terço`);

const NOMES = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
const CONTAR = ['', 'sol', 'gato', 'bola', 'maca', 'estrela', 'pato', 'flor', 'peixe', 'balao', 'borboleta'];
const numeros = NOMES.map((nome, n) => ({ id: `n${n}`, texto: String(n), nome: nome[0].toUpperCase() + nome.slice(1), fala: `o número ${nome}`, contar: n ? { imagem: CONTAR[n], vezes: n } : null }));

// letra | como se fala | palavra | figura. K, W e Y ficam de fora: quase não há palavra simples com elas.
const letras = `
A|a|Abelha|abelha
B|bê|Bola|bola
C|cê|Casa|casa
D|dê|Dado|dado
E|é|Elefante|elefante
F|éfe|Flor|flor
G|gê|Gato|gato
H|agá|Hipopótamo|hipopotamo
I|i|Ilha|ilha
J|jóta|Jacaré|jacare
L|éle|Leão|leao
M|ême|Macaco|macaco
N|êne|Navio|navio
O|ó|Ovelha|ovelha
P|pê|Pato|pato
Q|quê|Queijo|queijo
R|érre|Rato|rato
S|ésse|Sapo|sapo
T|tê|Tartaruga|tartaruga
U|u|Uva|uva
V|vê|Vaca|vaca
X|xis|Xícara|xicara
Z|zê|Zebra|zebra`.trim().split('\n').map((linha) => {
  const [letra, som, palavra, imagem] = linha.split('|');
  return { id: `l${letra}`, texto: letra, nome: `${letra} de ${palavra}`, fala: `a letra ${som}, de ${palavra}`, contar: { imagem, vezes: 1 } };
});

export const TEMAS = {
  bichos: { nome: 'Bichos', pergunta: 'Que bicho é esse?', capa: 'elefante', cor: '#58a942', figuras: bichos },
  personagens: { nome: 'Personagens', pergunta: 'Quem é esse?', capa: 'princesa', cor: '#c2519d', figuras: personagens },
  coisas: { nome: 'Coisas', pergunta: 'O que é isso?', capa: 'bola', cor: '#e07a1f', figuras: coisas },
  numeros: { nome: 'Números', pergunta: 'Que número é esse?', letra: '3', cor: '#2f7fd0', figuras: numeros },
  letras: { nome: 'Letras', pergunta: 'Que letra é essa?', letra: 'A', cor: '#d2423c', figuras: letras },
  ceu: { nome: 'Papai do Céu', pergunta: 'Quem está aí?', capa: 'papai-do-ceu', cor: '#d9a010', figuras: ceu },
};
