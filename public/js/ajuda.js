import { abrirJanela } from './ui.js';

const NOVIDADES = [
  ['1.59.0', 'Modo Exército no CARDOSO 9: quartel, selva com onça, Monte Castelo, pista de obstáculos, blindados e paraquedistas no tabuleiro. Tem 68 cartas e 69 perguntas do Exército Brasileiro, com gírias da caserna, toque de corneta e marcha. Ligue no cadastro ou na engrenagem do tabuleiro, em Cenário e cartas.'],
  ['1.58.0', 'Modo Rio de Janeiro no CARDOSO 9: o tabuleiro vai para a praia, com Cristo Redentor, Pão de Açúcar, morro, Caveirão, tiroteio e bala perdida. Tem 42 cartas cariocas e 55 perguntas sobre o Rio, que valem casas. Ligue na engrenagem do tabuleiro ou no cadastro. É humor para adultos, e vem desligado.'],
  ['1.57.0', 'CARDOSO 9 com 100 cartas novas: agora são 470. Tem Guaíra e o oeste do Paraná, o norte e o litoral de Santa Catarina, outros lugares do Brasil, conhecimentos gerais do mundo e tecnologia.'],
  ['1.56.0', 'Cardoso e Ação: cada pessoa pode trocar a palavra no máximo 2 vezes; depois, tem que representar a que saiu. A Flora agora é caramelo e de pelo curto, como ela é.'],
  ['1.55.0', 'Cardoso e Ação: tabuleiro grande, de 80 casas e duas voltas, só no Quartel. Na casa amarela, as seis categorias aparecem também na TV, para a equipe escolher junto.'],
  ['1.54.0', 'Imagem Cardoso agora se chama Cardoso e Ação, e ficou cheio de efeitos: claquete para começar, palco ou paraquedas para quem acerta, tomates ou lama para quem erra, bichos que correm, voam e dormem, lugares do tabuleiro que reagem ao toque, suspense nos 10 segundos finais, pódio, fogos e medalhas.'],
  ['1.53.0', 'Imagem Cardoso ganhou a versão Quartel: barracas, jipe e pista de obstáculos no tabuleiro, e Flora, Mimi, Luke e Estela fardados. Escolha o cenário no cadastro, no celular.'],
  ['1.52.0', 'Imagem Cardoso de cara nova: o caminho agora dá a volta na praça da cidade, com coreto, igrejinha, ipês e araucárias. E mudou a regra do tempo: se ninguém acertar, uma pessoa da outra equipe representa a mesma palavra.'],
  ['1.51.0', 'Jogo novo: Imagem Cardoso, de mímica em equipes. O tabuleiro fica na TV ou no tablet, e a carta aparece só no celular de quem representa. São 120 cartas com 6 categorias, casas em que todos jogam, e a opção de desenhar no celular em vez de fazer mímica. Também dá para jogar com um celular só.'],
  ['1.50.0', 'O Sorteio entrou no clima do Ano Novo: noite na praia, balde dourado e fogos quando o nome aparece.'],
  ['1.49.0', 'Chegou o Sorteio. Cadastre os nomes pelo celular, toque em Sortear e veja o papelzinho sair do balde e abrir na TV. Cada nome sai uma vez só, e no fim dá para recomeçar com os mesmos nomes.'],
  ['1.48.0', 'No Traço Secreto, quem desenha agora troca de cor quando quiser: preto, vermelho, azul, amarelo, verde e marrom.'],
  ['1.47.0', 'No Leilão dos Baús e na Pescaria no Paraná, o celular agora tem o botão Nova partida durante o jogo, para recomeçar ou voltar à sala. Ele também se atualiza sozinho quando a tela apaga e acende de novo.'],
  ['1.46.0', 'No Leilão dos Baús, o ímã agora leva tudo o que os outros apostaram. São 60 micos novos ou refeitos, que não se repetem de uma partida para a outra, e 4 baús de mico em cada partida, que passou a ter 10 baús.'],
  ['1.45.2', 'O Leilão dos Baús e a Pescaria no Paraná voltaram a caber inteiros na tela da TV, e no Leilão os jogadores aparecem maiores na sala de espera.'],
  ['1.45.1', 'No Traço Secreto, a folha de desenho agora ocupa quase toda a altura do tablet deitado, e a tinta sai em qualquer ponto dela.'],
  ['1.45.0', 'No CARDOSO 9, quem usa a ficha de palpite fora da vez agora tem tempo para responder: 30 segundos, ou o tempo escolhido no relógio do palpite. O relógio aparece no tabuleiro e no celular, e a rodada espera.'],
  ['1.44.0', 'O Quem Está Aí? ganhou 42 bichos e 60 coisas novas, do tigre ao caminhão, e o tema Formas, com círculo, quadrado, triângulo e outras nove.'],
  ['1.43.0', 'O Quem Está Aí? agora pode ser comandado pelo celular: na TV, toque em Controlar pelo celular e aponte a câmera para o código. A resposta aparece só no celular, e a TV fica com a figura inteira, sem botões.'],
  ['1.42.0', 'Na TV, a entrada do CARDOSO 9 agora cabe inteira na tela, com o botão Ver todos os jogos em cima. O mesmo botão está no Menu do tabuleiro.'],
  ['1.41.0', 'Todos os jogos agora podem ser jogados com um celular só. No CARDOSO 9, escolha Um celular só: a carta e o tabuleiro ficam no mesmo aparelho. No Traço Secreto, a folha é o próprio celular. Na Pescaria cada um pesca durante 1 minuto, e no Leilão dos Baús o pregão é aberto, com o celular no meio da mesa. Stop e Quem Está Aí? já eram assim.'],
  ['1.40.0', 'O CARDOSO 9 agora se joga a distância. Escolha A distância no cadastro, diga quem está em cada casa e convide pelo celular. Quem está na vez escreve a resposta, o jogo confere, e as respostas sobem na tela como numa conversa.'],
  ['1.39.3', 'O CARDOSO 9 ganhou capa nova na página dos jogos, com os bichos em corrida pelo rio.'],
  ['1.39.2', 'O som do CARDOSO 9 ficou mais limpo: saiu a voz do aparelho que dizia quem acertou e quem ganhou.'],
  ['1.39.1', 'Com a narração ligada, os bichos do CARDOSO 9 ficam em silêncio, para o som não embolar.'],
  ['1.39.0', 'A narração do CARDOSO 9 ganhou mais 8 falas.'],
  ['1.38.0', 'No CARDOSO 9, carta que já saiu agora só volta depois de 2 meses. Para recomeçar antes, há o botão Zerar o histórico de cartas, no cadastro da partida.'],
  ['1.37.1', 'O tabuleiro do CARDOSO 9 voltou a caber na tela do celular, e a música de fundo ficou bem mais baixa.'],
  ['1.37.0', 'O tabuleiro do CARDOSO 9 ganhou o botão de engrenagem, com as configurações: música de fundo, pistas anteriores, relógio do palpite e narração.'],
  ['1.36.0', 'O tabuleiro do CARDOSO 9 ganhou música de fundo. Nas configurações dá para trocar entre Pulo do coelho, Céu azul, Vila tranquila e Tema do Amazonas, ou ficar sem música. Ela abaixa sozinha quando os bichos falam. E cada palpite virou uma cena no meio do rio: quem acerta salta da água, e quem erra leva uma onda e fica com um peixe na cabeça.'],
  ['1.35.0', 'Jogo novo: Leilão dos Baús. Dê o seu lance em segredo pelo celular e veja na TV se o baú tinha ouro, bomba, ímã ou um mico para pagar. Uma pessoa por rodada espia antes, e pode mentir.'],
  ['1.34.0', 'Jogo novo: Pescaria no Paraná. O rio aparece na TV, e cada pessoa pesca com o próprio celular. Quem juntar mais quilos em 2 minutos ganha, e a TV guarda o recorde do maior peixe.'],
  ['1.33.1', 'O Modo extremo do CARDOSO 9 ficou sem chuva. As nuvens, as ondas, os raios e os trovões continuam.'],
  ['1.33.0', 'A página Jogos em teste ficou com os cinco escolhidos: Pescaria no Paraná, Leilão dos Baús, O Infiltrado, Batata Quente e Noite na Vila.'],
  ['1.32.0', 'Chegou a página Jogos em teste, com jogos novos para experimentar e avaliar. O botão fica no alto da página inicial.'],
  ['1.31.0', 'Stop: a roleta vai de A a S, sem T, U e V, com teclas maiores. No celular e no tablet menor dá para escolher entre Teclado e Roleta antes de jogar.'],
  ['1.30.0', 'Stop no celular e no tablet menor: as letras viram um teclado, em ordem, de pé e com teclas maiores, e o botão fica embaixo, perto do polegar. No iPhone, o som passa a tocar mesmo no modo silencioso.'],
  ['1.29.0', 'Cada família joga na sua sala: a lista mostra só as salas em que o aparelho já entrou, e nas outras só entra quem tem o código. A sala Casa deixou de aparecer para todos e ganhou um código próprio. No Traço Secreto, a TV cria uma sala só dela na primeira vez.'],
  ['1.28.0', 'Chegou o Modo extremo no CARDOSO 9: 150 casas no mesmo rio, com chuva, raios e trovões. Escolha no Tamanho da missão, antes de começar. As regras são as mesmas, e quem perde a vez leva um raio de susto.'],
  ['1.27.1', 'Ao compartilhar o site ou salvar na tela inicial, aparece a imagem da Flora e da Estela.'],
  ['1.27.0', 'Todos os jogos ganharam o botão Erro ou sugestão: escreva o que aconteceu ou a sua ideia, e o recado chega para quem cuida do site.'],
  ['1.26.2', 'No Stop, o tic-tac ficou mais calmo e não acelera mais no fim do tempo.'],
  ['1.26.0', 'A página dos jogos agora se chama CRD Games e tem endereço novo: crd-games.up.railway.app. Salve o site de novo na tela inicial.'],
  ['1.25.0', 'O aplicativo dos jogos tem ícone novo: Flora e Estela no barco. Para ver, apague o atalho antigo e salve o site de novo na tela inicial.'],
  ['1.24.0', 'Chegou o Stop, para jogar com o tablet no meio da mesa: diga uma palavra do tema, aperte a letra e bata no botão do meio para passar a vez antes de o tempo acabar.'],
  ['1.23.0', 'Chegou o Quem Está Aí?, um jogo de memória para criança pequena, com 31 personagens, bichos, números, letras e Papai do Céu: ela olha a sombra e diz quem é, e o adulto toca em Acertou ou Não acertou.'],
  ['1.16.0', 'O tabuleiro ficou mais leve para o navegador da TV: responde antes aos toques do celular, e os bichos chegam à casa no tempo certo mesmo em aparelho lento.'],
  ['1.15.0', 'A página inicial agora é a escolha do jogo: deslize para o lado e toque no card. O CARDOSO 9 ficou com a sua própria página de início. As salas e os QR codes continuam os mesmos.'],
  ['1.14.0', 'Salas guardadas: ao tocar em Tabuleiro ou Cartas, escolha a sala e continue de onde parou. Cada sala guarda a partida, as vitórias, as palavras secretas e as cartas que já saíram. A sala Casa ficou com tudo o que já existia, e uma sala nova começa do zero.'],
  ['1.13.0', 'A categoria Coisa virou cinco: Animal, Comida e bebida, Objeto, Natureza e Festa e tradição. E chegaram 161 cartas novas: agora são 370.'],
  ['1.12.0', 'Carta que saiu agora só volta depois de uma semana, em qualquer mesa. E a opção Somente inéditas, no cadastro, deixa sair só o que nunca apareceu. Ela vale para todas as mesas.'],
  ['1.11.0', 'Carta que saiu só volta depois de 72 horas, mesmo fechando o jogo ou abrindo outra mesa. As palavras secretas ficam guardadas no aplicativo para as próximas partidas, com a mesma regra. E chegou o Mimi, um gato pequenininho, cinza com branco. Agora jogam até 10.'],
  ['1.10.0', 'Palavras secretas: antes da partida, cada um cadastra 5 palavras no celular e o jogo busca as pistas na Wikipédia. A palavra só sai quando quem a cadastrou é o leitor, porque ele já sabe a resposta. E o Jacaré ganhou a voz de um jacaré de verdade.'],
  ['1.9.0', 'Os bichos ganharam vozes gravadas de verdade e vida própria: cada um anda do seu jeito, dança quando acerta, chora quando perde a vez, dorme quando espera demais e cumprimenta quem para na mesma casa. As ordens do dia viram cena, com correnteza, redemoinho, nuvem e moeda. Toque em Itaipu, nas Cataratas, na Igrejinha e nos outros lugares para ver o que acontece. Com o relógio ligado, o coração bate nos 10 segundos finais. No fim, fogos, pódio e medalhas.'],
  ['1.8.0', 'Os bichos têm voz: quem perde a vez, erra ou deixa o tempo acabar chora, e quem acerta ou ganha comemora, com o nome dito em voz alta. O botão de som do tabuleiro liga e desliga.'],
  ['1.7.0', 'A pista aberta aparece também no tabuleiro, em letra grande, no lugar dos números, até o leitor marcar Acertou ou Errou.'],
  ['1.6.0', 'A seta ao lado do tabuleiro esconde a janela lateral. O tabuleiro ocupa a tela inteira, e a vez, o relógio, os botões e os jogadores ficam na água em volta dos números. E mais 50 cartas do Brasil, do Paraná e de Santa Catarina.'],
  ['1.5.0', 'Agora cada um escolhe o seu personagem, sem digitar nome: Arara, Luke, Lua, Flora, Bob, Billy, Estela, Sapo e Jacaré. Luke é o pitbull marrom, Lua a pitbull branca, Bob o vira-lata marrom-escuro e Billy o peludo preto e branco. Agora jogam até 9.'],
  ['1.4.0', 'Botão Pular carta, no celular e no tabuleiro: quando a carta for difícil demais, sai outra no lugar.'],
  ['1.3.0', 'Mais 55 cartas, com muita coisa do Brasil, do Paraná e de Santa Catarina. Agora dá para escolher o nível: fácil, médio, difícil ou misturado.'],
  ['1.2.0', 'Tabuleiro novo: um caminho contínuo que gira no redemoinho do Rio Paraná até a base, com a categoria e os 20 números no centro. Em volta, Itaipu, Cataratas do Iguaçu, Sete Quedas, Ponte Ayrton Senna, Igrejinha de Pedra e Marco das Três Fronteiras.'],
  ['1.1.0', 'O jogo agora se chama CARDOSO 9. Tabuleiro que desce as Sete Quedas do Rio Paraná em sete patamares, sete bichos para escolher, categorias Pessoa, Lugar, Coisa, Ano e Digital, cartas com 20 números, ordens do dia, ficha de palpite, relógio e placar de vitórias.'],
  ['1.0.0', 'Primeira versão: tabuleiro e cartas em aparelhos diferentes, 75 cartas, faróis, casas especiais e três tamanhos de estrada.'],
];
export const novidades = () => abrirJanela('Novidades', `${NOVIDADES.map(([v, t]) => `<h3>Versão ${v}</h3><p>${t}</p>`).join('')}<p class="fraco">As pistas das palavras secretas vêm da Wikipédia (CC BY-SA). Os sons são gravações do Freesound. <a href="/sons/CREDITOS.txt" target="_blank">Ver os créditos</a>.</p>`);

export const comoJogar = () => abrirJanela('Como jogar', `
  <ol class="regras">
    <li>Abra <b>Tabuleiro</b> no tablet e <b>Cartas</b> no celular. Escolha a <b>sala</b>, ou crie uma. Para o celular entrar em uma sala nova, leia o QR code ou digite o código.</li>
    <li>Cada um escolhe o seu personagem, de 2 a 10, na ordem em que estão sentados. A cada rodada, um deles é o leitor e fica com o celular, sem mostrar a ninguém.</li>
    <li>Antes de começar, cada um pode cadastrar 5 <b>palavras secretas</b> no celular. O jogo busca as pistas, e a palavra só sai quando o dono dela é o leitor. Ela fica guardada para as próximas partidas.</li>
    <li>Carta ou palavra que saiu descansa: só volta depois de <b>2 meses</b>, mesmo em outra partida. Com <b>Somente inéditas</b>, não volta. Isso vale dentro de cada sala: uma sala nova começa com todas as cartas. Para recomeçar, toque em <b>Zerar o histórico de cartas</b>, no cadastro.</li>
    <li>Pode fechar o jogo quando quiser: a sala guarda a partida, as vitórias, as palavras e as cartas. É só escolher a mesma sala para continuar.</li>
    <li>O tabuleiro mostra a categoria. Quem está na vez escolhe um número de 1 a 20, o leitor lê a pista, que aparece também no tabuleiro, e o jogador pode dar um palpite.</li>
    <li>O leitor marca <b>Acertou</b> ou <b>Errou</b>. Se errou, ou não quis arriscar, a vez passa ao próximo.</li>
    <li>Quem acerta anda uma casa para cada número que ficou fechado. O leitor anda uma casa para cada número aberto.</li>
    <li>Em cada carta, 4 números são <b>ordens do dia</b>: avançar, voltar, perder a vez, mexer com outro jogador ou ganhar uma ficha. Quem abre uma não dá palpite nessa vez.</li>
    <li>A <b>ficha de palpite</b> vale fora da vez: avise o leitor, que toca no seu nome, e o relógio começa: são 30 segundos, ou o tempo escolhido para o palpite. A rodada espera. Se errar, perde só a ficha. A distância, quem deixa o tempo acabar também perde a ficha.</li>
    <li>Carta difícil demais? Toque em <b>Pular carta</b>. Sai outra, ninguém anda e a vez continua com o mesmo jogador.</li>
    <li>Se os 20 números forem abertos e ninguém acertar, o leitor anda 20 casas.</li>
    <li><b>A distância:</b> não há leitor. O aparelho principal diz quem está em cada casa antes de cada rodada, e a pista aparece para todos. Quem está na vez escreve a resposta no celular, em maiúsculas e sem acento, e só acerta se a palavra for igual. As palavras secretas não saem neste modo, e se ninguém acertar ninguém anda.</li>
    <li><b>Um celular só:</b> o aparelho fica com o leitor, que toca no número pedido e lê a pista em voz alta. No fim da rodada o tabuleiro aparece para todos. No meio dela, toque em <b>Tabuleiro</b>: a carta fica escondida.</li>
    <li>No tablet, a <b>seta</b> ao lado do tabuleiro esconde a janela lateral e deixa o tabuleiro na tela inteira. Toque de novo para ela voltar.</li>
    <li>O <b>Modo extremo</b>, no Tamanho da missão, tem 150 casas e tempestade no rio. As regras são as mesmas, mas a partida é muito longa. Dá para parar e continuar outro dia na mesma sala.</li>
    <li>O <b>Modo Rio de Janeiro</b> e o <b>Modo Exército</b>, no cadastro ou na engrenagem do tabuleiro, trocam o cenário e usam as suas próprias cartas. Alguns números viram perguntas, com três opções: quem acerta avança 2 casas, e quem erra volta 1.</li>
    <li>Ganha quem completar a missão primeiro. Com o relógio ligado, ele avisa quando o tempo do palpite acaba.</li>
  </ol>`);
