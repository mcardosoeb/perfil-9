// Temas do jogo. Cada figura: { id, nome, fala (a frase da resposta), imagem ou texto grande }.
const lista = (texto) => texto.trim().split('\n').map((linha) => {
  const [id, artigo, nome, extra] = linha.split('|').map((p) => p.trim());
  // Sem artigo na lista é plural.
  return { id, nome, fala: artigo ? `É ${artigo} ${nome}!` : `São os ${nome}!`, imagem: id, extra };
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
pinguim|o|Pinguim
tigre|o|Tigre
panda|o|Panda
canguru|o|Canguru
coruja|a|Coruja
papagaio|o|Papagaio
tubarao|o|Tubarão
golfinho|o|Golfinho
polvo|o|Polvo
caranguejo|o|Caranguejo
caracol|o|Caracol
joaninha|a|Joaninha
formiga|a|Formiga
aranha|a|Aranha
cabra|a|Cabra
raposa|a|Raposa
camelo|o|Camelo
rinoceronte|o|Rinoceronte
flamingo|o|Flamingo
cisne|o|Cisne
peru|o|Peru
aguia|a|Águia
morcego|o|Morcego
ourico|o|Ouriço
gorila|o|Gorila
lhama|a|Lhama
bicho-preguica|o|Bicho-preguiça
pintinho|o|Pintinho
foca|a|Foca
lagosta|a|Lagosta
lagartixa|a|Lagartixa
lagarta|a|Lagarta
pavao|o|Pavão
esquilo|o|Esquilo
boi|o|Boi
galinha|a|Galinha
grilo|o|Grilo
camarao|o|Camarão
burro|o|Burrinho
veado|o|Veado
passarinho|o|Passarinho
agua-viva|a|Água-viva
escorpiao|o|Escorpião`);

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
dinossauro|o|Dinossauro
chapeuzinho-vermelho|a|Chapeuzinho Vermelho
lobo-mau|o|Lobo Mau
tres-porquinhos||Três Porquinhos
pinoquio|o|Pinóquio
branca-de-neve|a|Branca de Neve
rapunzel|a|Rapunzel
saci|o|Saci
principe|o|Príncipe
super-heroina|a|Super-heroína
mago|o|Mago
genio|o|Gênio da lâmpada
fantasminha|o|Fantasminha
et|o|ET
monstrinho|o|Monstrinho
ursinho|o|Ursinho
astronauta|o|Astronauta
policial|o|Policial
cozinheira|a|Cozinheira
fazendeiro|o|Fazendeiro
medica|a|Médica
dancarina|a|Dançarina`);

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
sorvete|o|Sorvete
caminhao|o|Caminhão
trator|o|Trator
moto|a|Moto
foguete|o|Foguete
helicoptero|o|Helicóptero
carro-de-bombeiro|o|Carro de bombeiro
ambulancia|a|Ambulância
despertador|o|Despertador
cadeira|a|Cadeira
cama|a|Cama
livro|o|Livro
lapis|o|Lápis
tesoura|a|Tesoura
oculos||Óculos
cartola|a|Cartola
tenis|o|Tênis
meia|a|Meia
camiseta|a|Camiseta
vestido|o|Vestido
escova-de-dentes|a|Escova de dentes
telefone|o|Telefone
televisao|a|Televisão
guitarra|a|Guitarra
tambor|o|Tambor
martelo|o|Martelo
balde|o|Balde
vassoura|a|Vassoura
colher|a|Colher
bolo|o|Bolo
pizza|a|Pizza
cenoura|a|Cenoura
morango|o|Morango
abacaxi|o|Abacaxi
melancia|a|Melancia
laranja|a|Laranja
milho|o|Milho
pipoca|a|Pipoca
pirulito|o|Pirulito
presente|o|Presente
pipa|a|Pipa
mochila|a|Mochila
vela|a|Vela
lampada|a|Lâmpada
coroa|a|Coroa
nuvem|a|Nuvem
arco-iris|o|Arco-íris
escada|a|Escada
patins|o|Patins
skate|o|Skate
cogumelo|o|Cogumelo
pera|a|Pera
limao|o|Limão
hamburguer|o|Hambúrguer
patinete|o|Patinete
sino|o|Sino
cacto|o|Cacto
castelo|o|Castelo
mamadeira|a|Mamadeira
ioio|o|Ioiô
banheira|a|Banheira`);

// Desenhos nossos: a sombra é a forma lisa, e o rosto só aparece na resposta.
const formas = lista(`
forma-circulo|o|Círculo|Parece uma bola
forma-quadrado|o|Quadrado|Tem quatro lados iguais
forma-triangulo|o|Triângulo|Parece uma fatia de pizza
forma-retangulo|o|Retângulo|Parece uma porta deitada
forma-oval|o|Oval|Parece um ovo
forma-losango|o|Losango|Parece uma pipa
forma-estrela|a|Estrela|Brilha no céu
forma-coracao|o|Coração|Quer dizer amor
forma-meia-lua|a|Meia-lua|Parece a lua no céu
forma-seta|a|Seta|Mostra o caminho
forma-pentagono|o|Pentágono|Tem cinco lados
forma-hexagono|o|Hexágono|Parece a casinha da abelha`);

const ceu = lista(`
papai-do-ceu|o|Papai do Céu|Jesus
mamae-do-ceu|a|Mamãe do Céu|Nossa Senhora
anjo|o|Anjinho
igreja|a|Igreja
cruz|a|Cruz
terco|o|Terço`);

const NOMES = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
const CONTAR = ['', 'sol', 'gato', 'bola', 'maca', 'estrela', 'pato', 'flor', 'peixe', 'balao', 'borboleta'];
const numeros = NOMES.map((nome, n) => ({ id: `n${n}`, texto: String(n), nome: nome[0].toUpperCase() + nome.slice(1), fala: `É o número ${nome}!`, contar: n ? { imagem: CONTAR[n], vezes: n } : null }));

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
  return { id: `l${letra}`, texto: letra, nome: `${letra} de ${palavra}`, fala: `É a letra ${som}, de ${palavra}!`, contar: { imagem, vezes: 1 } };
});

export const TEMAS = {
  bichos: { nome: 'Bichos', pergunta: 'Que bicho é esse?', capa: 'elefante', cor: '#58a942', figuras: bichos },
  personagens: { nome: 'Personagens', pergunta: 'Quem é esse?', capa: 'princesa', cor: '#c2519d', figuras: personagens },
  coisas: { nome: 'Coisas', pergunta: 'O que é isso?', capa: 'bola', cor: '#e07a1f', figuras: coisas },
  formas: { nome: 'Formas', pergunta: 'Que forma é essa?', capa: 'forma-triangulo', cor: '#0f8f8a', figuras: formas },
  numeros: { nome: 'Números', pergunta: 'Que número é esse?', letra: '3', cor: '#2f7fd0', figuras: numeros },
  letras: { nome: 'Letras', pergunta: 'Que letra é essa?', letra: 'A', cor: '#d2423c', figuras: letras },
  ceu: { nome: 'Papai do Céu', pergunta: 'Quem está aí?', capa: 'papai-do-ceu', cor: '#d9a010', figuras: ceu },
};
