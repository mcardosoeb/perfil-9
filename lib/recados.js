// Erros e sugestões que as pessoas mandam de qualquer jogo. Ficam em DATA_DIR/recados.json, e só o dono lê, na Central.
import { randomUUID } from 'node:crypto';
import { JOGOS as EM_TESTE, PREFIXO } from '../public/experimentar/js/catalogo.js';
import { abrirArquivo } from './arquivo.js';

export const JOGOS = { 'cardoso-9': 'CARDOSO 9', 'traco-secreto': 'Traço Secreto', 'quem-esta-ai': 'Quem Está Aí?', stop: 'Stop', sorteio: 'Sorteio', 'imagem-cardoso': 'Cardoso e Ação', ...Object.fromEntries(EM_TESTE.filter((j) => j.pronto).map((j) => [j.id, j.nome])), site: 'Página inicial',
  // Prévias que o dono recusou: só o nome, para os recados antigos continuarem legíveis.
  'teste-cozinha': 'Cozinha em Pânico (recusado)', 'teste-corrida': 'Corrida dos Bichos (recusado)', 'teste-tesouro': 'Mapa do Tesouro (recusado)', 'teste-conquista': 'Conquista do Sul (recusado)', 'teste-eco': 'Eco ao Contrário (recusado)',
  ...Object.fromEntries(EM_TESTE.map((j) => [PREFIXO + j.id, `${j.nome} (em teste)`])) };
const TIPOS = ['erro', 'sugestao'], MAX_RECADOS = 1000, MAX_TEXTO = 1000, MAX_NOME = 40;

// Só o suficiente para repetir o erro no mesmo tipo de aparelho.
export function resumirAparelho(agente = '', toque = false) {
  const tem = (...nomes) => nomes.find(([padrao]) => padrao.test(agente))?.[1];
  const aparelho = tem([/SMART-TV|SmartTV|Tizen|Web0S|BRAVIA|Google ?TV|AFT[A-Z]/i, 'TV'], [/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android.*Mobile/, 'Celular Android'], [/Android/, 'Tablet Android'],
    [/Windows/, 'Computador Windows'], [/Macintosh/, toque ? 'iPad' : 'Mac'], [/CrOS/, 'Chromebook'], [/Linux/, 'Computador Linux']);
  const navegador = tem([/Edg/, 'Edge'], [/SamsungBrowser/, 'Samsung Internet'], [/OPR|Opera/, 'Opera'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']);
  return [aparelho ?? 'Aparelho desconhecido', navegador].filter(Boolean).join(', ');
}

const limpar = (texto) => (typeof texto === 'string' ? texto.replace(/\r\n?/g, '\n').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim() : '');

export function criarRecados({ pastaDados, versao, ErroHttp }) {
  const { dados, gravar } = abrirArquivo(pastaDados, 'recados.json', { recados: [] });
  let { recados } = dados; // do mais antigo para o mais recente
  const trocar = (novos) => { gravar({ recados: novos }); recados = novos; };

  return {
    novos: () => recados.filter((r) => !r.visto).length,
    listar: () => [...recados].reverse().map((r) => ({ ...r, jogo: JOGOS[r.jogo] })),
    receber(corpo, agente) {
      const texto = limpar(corpo.texto), nome = limpar(corpo.nome).replace(/\n/g, ' ');
      if (!Object.hasOwn(JOGOS, corpo.jogo) || !TIPOS.includes(corpo.tipo)) throw new ErroHttp(422, 'Recado inválido.');
      if (!texto) throw new ErroHttp(422, 'Escreva o recado antes de enviar.');
      if (texto.length > MAX_TEXTO || nome.length > MAX_NOME) throw new ErroHttp(422, `Use até ${MAX_TEXTO} letras no recado e ${MAX_NOME} no nome.`);
      let guardados = recados;
      if (guardados.length >= MAX_RECADOS) { // cheio: sai o resolvido mais antigo, nunca um que o dono ainda não resolveu
        const sai = guardados.findIndex((r) => r.resolvido);
        if (sai < 0) throw new ErroHttp(503, 'A caixa de recados está cheia. Tente outro dia.');
        guardados = guardados.toSpliced(sai, 1);
      }
      const tela = /^\d{2,5} x \d{2,5}$/.test(corpo.tela) ? corpo.tela : '';
      trocar([...guardados, { id: randomUUID(), em: Date.now(), jogo: corpo.jogo, tipo: corpo.tipo, texto, nome, versao, aparelho: resumirAparelho(agente, corpo.toque === true), tela, visto: false, resolvido: false }]);
    },
    // Só até onde o dono viu: o que chegou depois continua novo.
    verAte(em) { if (recados.some((r) => !r.visto && r.em <= em)) trocar(recados.map((r) => (r.em <= em ? { ...r, visto: true } : r))); },
    resolver(id, resolvido) { trocar(recados.map((r) => (r.id === id ? { ...r, resolvido, visto: true } : r))); },
    apagar(id) { trocar(recados.filter((r) => r.id !== id)); },
  };
}
