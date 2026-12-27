# Na Pista

Jogo de adivinhação por pistas para 2 a 8 pessoas. Um aparelho (tablet) mostra o tabuleiro e outro (celular) mostra a carta ao leitor da vez, os dois ligados em tempo real.

É um jogo original: nome, regras, tabuleiro, visual e cartas próprios. "Na Pista" é um nome provisório.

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
| `DATA_DIR` | Pasta onde as mesas ficam guardadas. No Railway, `/data` (volume). |

## Publicar no Railway

1. Crie um serviço a partir deste repositório.
2. Crie um volume montado em `/data` e a variável `DATA_DIR=/data`.
3. Use `/saude` como verificação de saúde e gere um domínio.

Use uma réplica só: as mesas ficam na memória do servidor.

## Cartas

Ficam em `dados/cartas-*.txt`: uma linha `# categoria | Resposta` e 12 pistas, uma por linha, com uma linha em branco entre as cartas. Categorias: `gente`, `lugar`, `objeto`, `natureza` e `sabor`. Escreva pistas próprias, sem copiar de outros jogos. `npm test` confere o formato e se alguma pista entrega a resposta.
