# CARDOSO 9

Comandos: `npm start`, `npm test`. Node 22, uma dependência (`qrcode-generator`), sem etapa de build.

## Onde fica o quê
- `lib/jogo.js`: regras puras e o que cada aparelho pode ver (`visao`).
- `lib/cartas.js` e `dados/`: baralho. `lib/armazem.js`: mesas gravadas em `DATA_DIR`.
- `server.js`: arquivos, ações (POST com `rev`, que barra toque duplo) e atualização ao vivo (SSE).
- `public/js/`: `tabuleiro.js` (tablet), `cartas.js` (celular), `mapa.js` (trilha em SVG), `ui.js` (peças comuns).

## Decisões
- 2026-12-27, pedido do dono: tela inicial com a escolha entre Tabuleiro e Cartas, em aparelhos ligados entre si.
- O jogo é original. Não usar marca, cartas, arte, layout ou manual de jogos comerciais.
- A resposta só vai para o celular que abriu a carta; o tabuleiro a recebe quando a rodada acaba.
- Sem login: quem tem o código de 4 letras entra na mesa.
- 2026-12-27, pedido do dono: o jogo se chama CARDOSO 9; mostrar prévia para análise antes de publicar.
- O visual (floresta em miniatura, bichos brasileiros em `animais.js`, varal de bandeirinhas no nome) é próprio; não aproximar de jogo comercial.
- O nome aparece em `index.html`, no manifesto, em `logo()` de `ui.js`, `server.js` e `package.json`.
- A cada entrega, subir a versão no `package.json` e acrescentar o item em `ajuda.js` (Novidades).
