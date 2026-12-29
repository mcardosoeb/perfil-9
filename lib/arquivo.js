// Um arquivo JSON pequeno em DATA_DIR, gravado inteiro de cada vez e trocado no fim, para uma queda não deixar metade.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function abrirArquivo(pasta, nome, padrao) {
  const arquivo = join(pasta, nome);
  let dados = padrao;
  try { dados = { ...padrao, ...JSON.parse(readFileSync(arquivo, 'utf8')) }; } catch (erro) {
    if (erro.code !== 'ENOENT') {
      console.error(`Não consegui ler ${nome}:`, erro.message);
      try { renameSync(arquivo, `${arquivo}.ruim`); } catch { /* segue sem ele */ }
    }
  }
  function gravar(novo) {
    mkdirSync(pasta, { recursive: true });
    writeFileSync(`${arquivo}.tmp`, JSON.stringify(novo), { mode: 0o600 });
    renameSync(`${arquivo}.tmp`, arquivo);
  }
  return { dados, gravar };
}
