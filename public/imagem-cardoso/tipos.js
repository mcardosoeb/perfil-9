// Que casa é cada uma. O servidor usa esta mesma função (lib/imagem-cardoso/regras.js).
// 'todos': todas as equipes jogam. 'escolha': a equipe escolhe a categoria, e todas jogam. O Início e o Fim são de todos.
export function tipoDaCasa(n, fim) {
  if (n === 0 || n === fim || n % 5 === 0) return 'todos';
  return n % 7 === 2 ? 'escolha' : 'comum';
}
// Os cenários e quem há em cada um. No quartel, só os bichos que o dono gerou fardados.
export const TEMAS = ['praca', 'militar'], FARDADOS = ['amarelo', 'marinho', 'azul', 'laranja'];
