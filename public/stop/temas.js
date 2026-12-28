// Cada carta tem dois temas: o de cima é mais fácil e o de baixo pede mais. Quem abre a rodada escolhe um.
// Só entra tema com resposta para a maioria das 20 letras.
export const CARTAS = `
Um animal|Um animal que vive na água
Uma comida|Algo que se come no café da manhã
Um nome de mulher|Uma santa ou um santo
Um nome de homem|Um personagem da Bíblia
Uma cidade do Brasil|Uma cidade do Paraná
Um país|Uma capital
Uma profissão|Alguém que trabalha de uniforme
Algo que tem na cozinha|Um eletrodoméstico ou utensílio
Uma parte do corpo|Algo que dói ou incomoda
Uma fruta|Um sabor de sorvete
Um objeto da escola|Uma matéria ou assunto que se estuda
Uma cor ou um tom de cor|Algo que é sempre verde
Um esporte|Algo que um atleta usa
Um personagem de desenho animado|Um super-herói ou vilão
Uma cantora ou um cantor|Uma palavra que aparece em música romântica
Um filme|Algo que se vê no cinema
Uma marca|Algo que se compra pela internet
Uma roupa ou um calçado|Algo que se usa no frio
Algo que tem no quarto|Algo que fica embaixo da cama
Um brinquedo ou uma brincadeira|Algo que se faz no recreio
Algo que se leva para a praia|Uma praia ou cidade do litoral
Uma bebida|Algo gelado
Algo que tem na fazenda|Algo que se planta
Um meio de transporte|Uma peça ou parte do carro
Algo que faz barulho|Algo que se faz em silêncio
Um instrumento musical|Um estilo de música ou dança
Algo que se guarda na geladeira|Um ingrediente de bolo
Algo redondo|Algo que rola ou gira
Algo que tem no banheiro|Algo que se usa para ficar cheiroso
Um inseto ou bicho pequeno|Um bicho que dá medo
Algo que tem na festa junina|Algo que tem em festa de aniversário
Um presente|Algo que cabe no bolso
Uma flor ou planta|Uma árvore
Algo doce|Uma sobremesa
Algo que voa|Algo que se vê no céu
Algo que tem no mercado|Algo que se compra na padaria
Uma ferramenta|Algo que tem na obra
Um lugar para passear|Um ponto turístico
Algo que se faz nas férias|Algo que vai na mala de viagem
Algo que tem no hospital|Uma doença ou um machucado
Algo de metal|Algo de madeira
Algo quente|Algo que se faz no fogão
Um sentimento|Uma qualidade de um amigo
Um defeito|Algo que dá raiva
Um apelido|Um nome de cachorro
Algo que se faz em casa|Uma desculpa para chegar atrasado
Algo que tem no quartel|Algo que se leva para acampar
Algo que tem na igreja|Algo que se comemora
Um salgado ou lanche|Um recheio de pizza ou pastel
Uma verdura ou legume|Algo que se põe na salada
Algo que tem na rua|Algo que se vê da janela do carro
Algo que quebra|Algo que não pode molhar
Algo que a gente perde|Algo que se procura
Algo pequeno|Algo que cabe em uma caixa de fósforos
Algo grande|Algo mais pesado que uma pessoa
Algo que tem no churrasco|Um tempero ou molho
Uma palavra de cinco letras|Uma palavra que termina com O
Um verbo|Algo que se faz com as mãos
Um time de futebol|Algo que se fala no jogo de futebol
Um jogador de futebol|Uma pessoa famosa do Brasil
Algo que tem no celular|Um aplicativo ou site
Algo que tem no computador|Algo que se faz na internet
Algo que se faz de manhã|Algo que se faz antes de dormir
Algo que tem no sítio|Algo que se vê no rio
Uma cidade de Santa Catarina|Um estado, uma cidade ou um rio do Brasil
Algo que as crianças adoram|Algo que os avós dizem ou fazem
Um personagem de história infantil|Algo que tem no castelo
Algo que custa caro|Algo que se compra com dez reais
Algo que tem no armário|Algo que se dobra ou enrola
Algo que gruda ou mancha|Algo que se lava
Uma palavra em inglês|Um lugar fora do Brasil
Algo que tem no Natal|Um enfeite
`.trim().split('\n').map((l) => l.split('|'));
