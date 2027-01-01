# CARDOSO 9

Jogo de adivinhação por pistas para 2 a 10 pessoas. Um aparelho (tablet) mostra o tabuleiro e outro (celular) mostra a carta ao leitor da vez, os dois ligados em tempo real.

É um jogo original: nome, tabuleiro, visual e cartas próprios. O tabuleiro é uma espiral no Rio Paraná, com lugares de Guaíra e região em volta.

## Regras em resumo

Cada carta tem 20 números: 16 pistas e 4 surpresas sorteadas. Na sua vez, o jogador abre um número e pode dar um palpite. Quem acerta anda uma casa por número fechado (no mínimo 1) e o leitor anda uma por número aberto. Se ninguém acertar, o leitor anda 20. Uma carta difícil demais pode ser pulada. As regras completas estão em "Como jogar", dentro do jogo.

## Página inicial

A raiz do site (`/`) é a escolha do jogo, com um card por jogo. O CARDOSO 9 começa em `/cardoso-9`. Para incluir outro jogo, ponha uma imagem 4:3 em `public/jogos/` e um item na lista de `public/hub.html`, com a cor da página (`data-cor`) e a do texto (`data-tinta`).

## Traço Secreto

Jogo de desenho em times, em `/traco-secreto`: a TV mostra a folha, e 1 ou 2 celulares comandam tudo. Ninguém toca na TV. As regras completas estão no menu do celular, em "Como jogar".

- Numa tela grande, o endereço abre a TV na última sala usada (ou na Casa). Num celular, abre a escolha da sala. Trocar de sala no celular leva a TV junto.
- As salas ficam em `DATA_DIR/traco-secreto`, um arquivo por sala, separadas das salas do CARDOSO 9.
- As palavras ficam em `dados/traco-secreto/palavras.txt`: temas com `#` e uma linha por nível (`fácil`, `média` ou `difícil`). As ideias para quatro mãos ficam em `duplas.txt`: `nível: metade | metade | ideia inteira`.

## Sorteio

Sorteio de nomes, em `/sorteio`: o celular cadastra os nomes e sorteia, e na TV um papelzinho salta do balde e abre com o nome. Cada nome sai uma vez só; no fim, dá para recomeçar com os mesmos. Cabem 120 nomes por sala. As salas ficam em `DATA_DIR/sorteio.json`.

## Com um celular só

Todo jogo também se joga com um único celular, passado de mão em mão. A opção fica na entrada de cada jogo. Stop e Quem Está Aí? sempre foram assim. O Quem Está Aí? também pode ficar na TV, com o celular do adulto no comando.

## Rodar no computador

Precisa do Node 22 ou mais novo.

```
npm install
npm start        # http://localhost:3000
npm test
```

## Variáveis de ambiente

| Nome | Para que serve |
| --- | --- |
| `PORT` | Porta do servidor. O Railway define sozinho. |
| `DATA_DIR` | Pasta onde as salas ficam guardadas (`salas.json`). No Railway, `/data` (volume). |
| `TROCAR_SENHA_APOIO` | Só para senha esquecida: com `1`, o servidor apaga a senha de `/central` ao iniciar e põe um link novo no registro. Tire a variável depois de criar a senha. |

## Publicar no Railway

1. Crie um serviço a partir deste repositório.
2. Crie um volume montado em `/data` e a variável `DATA_DIR=/data`.
3. Use `/saude` como verificação de saúde e gere um domínio.

Use uma réplica só: as salas ficam na memória do servidor.

## Cartas

Ficam em `dados/cartas-*.txt`: uma linha `# categoria | Resposta | nível` e 16 pistas, uma por linha, com uma linha em branco entre as cartas. Categorias: `pessoa`, `lugar`, `animal`, `comida`, `objeto`, `natureza`, `tradicao`, `ano` e `digital`. Níveis: `fácil`, `médio` e `difícil`, conforme a resposta seja mais ou menos conhecida. Escreva pistas próprias, sem copiar de outros jogos. `npm test` confere o formato e se alguma pista entrega a resposta.
