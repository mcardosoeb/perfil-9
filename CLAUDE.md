# CARDOSO 9

Comandos: `npm start`, `npm test`. Node 22, duas dependências (`qrcode-generator` e `ws`), sem etapa de build.

## Onde fica o quê
- `lib/jogo.js`: regras puras e o que cada aparelho pode ver (`visao`).
- `lib/cartas.js` e `dados/`: baralho. `lib/armazem.js`: salas, cada uma com a partida e o acervo, gravadas em `DATA_DIR/salas.json`.
- `server.js`: arquivos, ações (POST com `rev`, que barra toque duplo) e atualização ao vivo (SSE).
- `public/js/`: `tabuleiro.js` (tablet), `cartas.js` (celular), `mapa.js` (trilha em SVG), `ui.js` (peças comuns).

- Traço Secreto (`/traco-secreto`), separado do CARDOSO 9: `lib/traco-secreto/` (`jogo.js` regras e `visao`, `servidor.js` rotas, SSE e WebSocket do traço, `armazem.js` salas), `dados/traco-secreto/` e `public/traco-secreto/` (`tv.js`, `celular.js`, `folha.js` o desenho, `personagens.js`, `som.js`). `server.js` só o encaixa.

## Decisões
- 2026-12-28, pedido do dono: Traço Secreto, com identidade própria (oficina de cartazes, tinta vermelha contra azul; eram rosa e azul, e ele pediu os times Vermelho e Azul). Não copiar visual nem sons do CARDOSO 9, e não mudar o CARDOSO 9 por causa dele.
- 2026-12-28, pedido do dono: os personagens do Traço Secreto são os mesmos do CARDOSO 9 (no lugar de Lápis, Pincel, Giz e Carimbo). `personagens.js` usa `public/js/animais.js` com borda de adesivo: bicho novo entra nos dois jogos.
- 2026-12-28, pedido do dono: no Traço Secreto cada pessoa digita o nome e o jogo sorteia o personagem (no CARDOSO 9 continua a escolha do bicho, sem nome). O traço não escorre: ele não gostou do efeito derretido. Durante o desenho há um botão de acerto para cada time, e os pontos vão para o time tocado.
- Traço Secreto: a palavra nunca vai para a TV nem para o outro celular antes do fim da rodada; o teste joga partidas inteiras conferindo isso. Depois do resultado não há desfazer, só corrigir quem acertou.
- Traço Secreto: o traço sobe por WebSocket (0,28 s até a TV, contra 0,40 s com POST em fila, com 130 ms por sentido). O celular reenvia o traço inteiro depois de uma queda, e o servidor aproveita só o que falta.
- Traço Secreto: a TV é um palco fixo de 1920 x 1080 ajustado por `transform: scale`, sem animação contínua. Só `transform` e `opacity` se mexem, e o amassado troca de pose em passos.
- Traço Secreto: palavra desenhada descansa uma semana na sala; a que só foi oferecida pode voltar. Quatro mãos pede 2 celulares e 3 pessoas no time, para sobrar quem adivinhe.
- O dono joga: não listar as palavras em mensagem nem na prévia, só o índice dos temas.
- 2026-12-27, pedido do dono: tela inicial com a escolha entre Tabuleiro e Cartas, em aparelhos ligados entre si.
- O jogo é original. Não usar marca, cartas, arte, layout ou manual de jogos comerciais.
- A resposta só vai para o celular que abriu a carta; o tabuleiro a recebe quando a rodada acaba.
- Sem login: quem tem o código de 4 letras entra na mesa.
- 2026-12-27, pedido do dono: o jogo se chama CARDOSO 9; mostrar prévia para análise antes de publicar.
- 2026-12-27, pedido do dono: jogar como o clássico de pistas que a família conhece. Só a mecânica: 20 números por carta (16 pistas próprias e 4 surpresas), um número por vez, ficha de palpite. Textos e cartas são nossos.
- 2026-12-27, pedido do dono: bichos em miniatura (`animais.js`), cenário do Rio Paraná com as Sete Quedas, toques militares, nome moderno sem bandeirinhas (`logo()`).
- 2026-12-27, pedido do dono: tabuleiro de caminho contínuo, com a categoria e os 20 números no próprio tabuleiro, e lugares de Guaíra e região em volta. `mapa.js`: espiral no redemoinho do Rio Paraná, cinco cascatas, `MARCOS` nos cantos. Já recusou a trilha em cobrinha. Não usar trilha em 8 ou 9, casas de quebra-cabeça nem faixas de cor, que são do jogo comercial.
- 2026-12-27, pedido do dono: cartas para brasileiros do Paraná e de Santa Catarina, sem coisa absurda nem muita cultura americana; nível fácil, médio ou difícil escolhido no cadastro. Conferir os fatos das pistas em fonte antes de incluir.
- 2026-12-27, pedido do dono: Pular carta a qualquer momento da rodada, no celular e no tabuleiro. Mesmo leitor, mesma vez, ninguém anda; dá para desfazer.
- 2026-12-27, pedido do dono: o jogador não digita nome, só escolhe o personagem: Arara, Luke (pitbull marrom), Lua (pitbull branca), Flora (vira-lata caramelo), Bob (vira-lata marrom bem escuro), Billy (vira-lata peludo, preto com branco), Estela (salsicha caramelo), Sapo e Jacaré (o lagarto). Só esses e os que ele pedir depois. Nomes em `PERSONAGENS` (`lib/jogo.js`) e em `ANIMAIS`.
- 2026-12-27, pedido do dono: uma seta esconde a janela lateral durante a partida (classe `solto`), e o que estava nela se espalha pela água em volta do quadro. `mapa.js` mede a água livre (`--lago-*`) e diz se sobra dos lados ou em cima e embaixo (`data-agua`).
- 2026-12-27, pedido do dono: a pista aberta aparece também no tabuleiro (`pistaAtual` em `visao`), no lugar dos números, enquanto o palpite não é marcado. A resposta continua só no celular.
- 2026-12-27, pedido do dono: o bicho chora quando perde a vez, erra ou o tempo acaba, e comemora quando acerta ou ganha, com a fala "Fulano ganhou!". Tocados por `som.js`, só no tabuleiro.
- 2026-12-27, pedido do dono: os sons sintetizados ficaram "cibernéticos"; agora são gravações reais em `public/sons` (Freesound, CC0 e CC BY; todo som novo entra em `CREDITOS.txt`).
- 2026-12-27, pedido do dono: bichos com vida (jeito de andar, dança, lágrimas, sono, cumprimento), surpresas em cena, lugares que reagem ao toque, suspense nos 10 segundos finais, fogos, pódio e medalhas (`medalhas` em `lib/jogo.js`). `mapa.js` move o grupo `corpo`; o CSS anima só o `jeito`; `cenas.js` desenha os efeitos.
- 2026-12-27, pedido do dono: antes da partida, cada jogador cadastra 5 palavras (`palavras` no estado) e o jogo busca as pistas. A palavra só sai na rodada em que o dono é o leitor, e uma carta do baralho com a mesma resposta não sai. A busca é feita pelo celular (`pistas.js`, Wikipédia), porque ela recusa pedidos de servidores. O tabuleiro recebe só quantas cada um tem, nunca quais.
- 2026-12-28, pedido do dono: personagem novo, Mimi, gato pequenininho cinza com branco (`marinho`).
- 2026-12-28, pedido do dono: carta que saiu só volta depois de 72 horas, mesmo fechando o jogo ou abrindo outra mesa, e as palavras cadastradas ficam guardadas para as próximas partidas com a mesma regra. Fica em `lib/acervo.js`; as palavras são do personagem. Se tudo estiver descansando, valem os outros níveis e, por fim, a carta mais antiga.
- 2026-12-28, pedido do dono: o descanso passou de 72 horas para uma semana, e entrou a opção Somente inéditas (`acervo.ineditas`).
- 2026-12-28, pedido do dono: a categoria Coisa era genérica demais e virou Animal, Comida e bebida, Objeto, Natureza e Festa e tradição. Não criar outra categoria que sirva para tudo. O sorteio dá a mesma chance a cada carta, porque as categorias têm tamanhos diferentes.
- 2026-12-28, pedido do dono: cada sala tem o seu histórico de cartas, palavras e Somente inéditas (substitui o acervo comum a todas as mesas). As salas não vencem, e o jogador escolhe a sala ao tocar em Tabuleiro ou Cartas. A sala `CASA` recebeu tudo o que existia; sala nova começa do zero. O aparelho lista a Casa e as salas em que já entrou (cookie `salas`); nas outras, só com o código.
- 2026-12-28, pedido do dono: a raiz do site é um hub com um card por jogo, imagem em cima e nome embaixo (`public/hub.html`, `public/css/hub.css`, imagens em `public/jogos/`). O CARDOSO 9 começa em `/cardoso-9`; `/tabuleiro?mesa=` e `/cartas?mesa=` continuam dele, porque estão nos QR codes e nos favoritos. Cada jogo novo usa o seu próprio caminho. O hub não segue o estilo do CARDOSO 9: ele pediu opções modernas e escolheu o carrossel (`public/js/hub.js`), um jogo por vez, com a página na cor do jogo.
- 2026-12-28, pedido do dono: o jogo atrasava no navegador da TV. `mapa.js` tem duas camadas (o cenário e, por cima, `.vivo` com os bichos), para o cenário não ser redesenhado a cada passo. Animação escondida também gasta: só declare `animation` junto da classe que a mostra (`.mexe .jato`). A classe `leve` entra sozinha em aparelho lento.
- 2026-12-28, pedido do dono: apoio por Pix no hub, porque ele paga a hospedagem e vai divulgar o site. Quem é novo não vê pedido nenhum: só depois da primeira partida no aparelho (cookie `jogou`, `jogou.js`), porque ele achou chato pedir logo na chegada. Daí em diante fica só o discreto: QR code pequeno no canto direito no PC e na TV, link no rodapé no celular. A janela grande abre só quando a pessoa toca nele. Ele recusou o bloco grande no rodapé, a faixa lateral e a janela que abria sozinha. `public/pix.svg` e o `data-pix` do botão trazem o mesmo código, sem valor, da conta que ele escolheu; trocar os dois juntos. O `data-pix` vai em base64, porque a chave é um e-mail e robôs de spam leem a página: não escrever a chave em texto no repositório.
- 2026-12-28, pedido do dono: tarja no hub, como a de notícias, com o nome completo e o dia de quem ajudou, sem valor. Só ele cadastra, em `/apoiadores`, com senha (`lib/apoio.js`, dados em `DATA_DIR/apoio.json`). O link que cria a senha sai no registro do servidor e vale uma vez.
- 2026-12-28, pedido do dono: Quem Está Aí? (`/quem-esta-ai`, em `public/quem-esta-ai/`), para uma criança de 3 anos desenvolver a memória. Ela olha e fala; o adulto toca em Acertou ou Não acertou, e o nome aparece nos dois casos. Um aparelho só, sem sala nem servidor. Bichos, personagens, coisas, números, letras e Papai do Céu (a família é católica). O que ela errou volta (`escolha.js`). Não pede Pix nem marca `jogou`. Sem palmas no acerto: ele pediu para tirar.
- Quem Está Aí?: ele pediu Mickey e Minnie. O site é público, então o repositório não leva desenho de personagem com dono; o adulto põe a imagem em Figuras da casa (`casa.js`), que recorta, faz a sombra e guarda só no aparelho.
- `REGRAS` em `lib/jogo.js` sobe quando uma partida em andamento não puder continuar; a mesa volta ao cadastro com os personagens e as vitórias.
- O nome aparece em `index.html`, `hub.html`, em `logo()` de `ui.js`, `server.js` e `package.json`.
- A cada entrega, subir a versão no `package.json` e acrescentar o item em `ajuda.js` (Novidades).
