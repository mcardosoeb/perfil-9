// Guarda as mesas e o acervo em memória e em JSON, gravado de forma atômica, para sobreviver a reinícios.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { importarMesas, novoAcervo } from './acervo.js';
import { categoriaDaPalavra } from '../public/js/pistas.js';
import { completar } from './jogo.js';

const VALIDADE = 7 * 24 * 60 * 60_000;

export function abrirArmazem(pasta, cartas) {
  const salas = new Map(); // código -> { estado, em }
  const arquivo = join(pasta, 'mesas.json'), arquivoAcervo = join(pasta, 'acervo.json');
  mkdirSync(pasta, { recursive: true });
  // Arquivo estragado: guarda uma cópia e segue sem ele.
  const lido = (caminho, usar) => {
    try { return usar(JSON.parse(readFileSync(caminho, 'utf8'))); } catch (erro) {
      if (erro.code === 'ENOENT') return null;
      console.error(`Não consegui ler ${caminho}:`, erro.message);
      try { renameSync(caminho, `${caminho}.ruim`); } catch { /* segue sem ele */ }
      return null;
    }
  };
  let acervo = lido(arquivoAcervo, (a) => ({ ...novoAcervo(), ...a }));
  lido(arquivo, (mesas) => {
    if (!acervo) {
      acervo = importarMesas(mesas, cartas);
      const usadas = mesas.map((s) => s.estado.usadas?.length ?? 0).filter(Boolean);
      console.log(`Acervo criado: ${Object.keys(acervo.vistas).length} cartas diferentes, usadas ${usadas.reduce((a, b) => a + b, 0)} vezes em ${usadas.length} mesas (${usadas.join(', ')}). Palavras guardadas: ${acervo.palavras.length}.`);
    }
    for (const s of mesas) salas.set(s.estado.codigo, { ...s, estado: completar(s.estado, { cartas, acervo, sorteio: Math.random }) });
  });
  acervo ??= novoAcervo();
  for (const p of acervo.palavras) if (p.categoria === 'coisa') p.categoria = categoriaDaPalavra(p); // a categoria "coisa" acabou

  let espera = null;
  function gravarAgora() {
    clearTimeout(espera);
    espera = null;
    for (const [caminho, dados] of [[arquivoAcervo, acervo], [arquivo, [...salas.values()]]]) {
      try {
        writeFileSync(`${caminho}.tmp`, JSON.stringify(dados));
        renameSync(`${caminho}.tmp`, caminho);
      } catch (erro) { console.error(`Não consegui gravar ${caminho}:`, erro.message); }
    }
  }
  const agendar = () => { espera ??= setTimeout(gravarAgora, 500); };

  return {
    salas, acervo,
    gravarAgora,
    guardar(estado) { salas.set(estado.codigo, { estado, em: Date.now() }); agendar(); },
    limpar(emUso) {
      for (const [codigo, s] of salas) {
        const vazia = !s.estado.jogadores.length && Date.now() - s.em > 24 * 60 * 60_000;
        if ((vazia || Date.now() - s.em > VALIDADE) && !emUso(codigo)) { salas.delete(codigo); agendar(); }
      }
    },
  };
}
