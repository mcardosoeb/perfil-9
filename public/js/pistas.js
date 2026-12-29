// Procura na Wikipédia em português a palavra que o jogador cadastrou e monta as 16 pistas dela.
// A busca sai do próprio celular: a Wikipédia limita os pedidos que vêm de servidores.
export const PISTAS = 16;
const MINIMO = 7; // com menos frases boas que isso, a carta ficaria só com pistas de letras
const API = 'https://pt.wikipedia.org/w/api.php?origin=*&format=json&formatversion=2&action=query&redirects=1&';

export const simples = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const LIGACOES = new Set(['para', 'pelo', 'pela', 'com', 'dos', 'das', 'uma', 'uns', 'sobre', 'entre', 'comum', 'grande', 'santo', 'santa', 'rio', 'sao']);
// Começo das palavras que entregariam a resposta: "avestruz" pega também "avestruzes".
const raizes = (...nomes) => [...new Set(nomes.flatMap((n) => simples(n).split(/[^a-z0-9]+/)).filter((p) => (p.length > 2 || /^\d+$/.test(p)) && !LIGACOES.has(p)).map((p) => (p.length > 5 ? p.slice(0, -1) : p)))];
const entrega = (frase, partes) => {
  const palavras = simples(frase).split(/[^a-z0-9]+/);
  return partes.some((p) => palavras.some((q) => q.startsWith(p)));
};

const ABREVIA = /\b(Sr|Sra|Dr|Dra|St|Sto|Sta|Jr|séc|Séc|aprox|ex|Ex|etc|cf|km|ca|c|d\.C|a\.C|[A-Z])\.\s/g;
function frases(texto) {
  return texto.replace(/[\u00a0\u2009\u202f]/g, ' ').split('\n').filter((l) => l.trim() && !/^=+.*=+$/.test(l.trim())).flatMap((linha) => {
    let limpa = linha;
    for (let i = 0; i < 3; i++) limpa = limpa.replace(/\s*\([^()]*\)/g, '').replace(/\s*\[[^[\]]*\]/g, '');
    return limpa.replace(ABREVIA, (m) => m.replace('. ', '.\u00a0')).split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý0-9"“])/);
  }).map((f) => f.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').trim());
}

const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const VERBO = '(?:é|são|foi|foram|era|eram|tem|têm|possui|possuem|pode|podem|vive|vivem|costuma|costumam|consiste|está|estão|fica|ficam|surgiu|nasceu|começou|recebeu|venceu|ganhou|usa|usam|come|comem|serve|chega|chegam|mede|pesa|atinge|alimenta-se|alimentam-se|permite|contém|apresenta|apresentam|utiliza|mantém|conquistou|tornou-se|faz|fazem|produz|oferece|abriga|conta|existe|existem|ocupa|representa|costumava|surgiram|também (?:é|são|foi|tem|pode)|não (?:é|tem|pode|possui))';
// "O avestruz é uma ave" vira "É uma ave". Só quando o sujeito é a própria resposta: "O habitat do avestruz é a África" não pode virar "É a África".
function semSujeito(frase, partes, primeira) {
  const m = frase.match(new RegExp(`^(.{0,110}?)\\s(${VERBO})\\s(.+)$`, 'u'));
  if (!m) return frase;
  const sujeito = simples(m[1].split(', ').at(-1)).replace(/^(o|a|os|as|um|uma)\s/, '').split(' ');
  if (primeira ? !entrega(m[1], partes) : !partes.some((p) => sujeito[0].startsWith(p)) || sujeito.length > 6) return frase;
  return maiuscula(`${m[2]} ${m[3]}`);
}

const SOLTAS = /^(este|esta|esse|essa|estes|estas|esses|essas|isto|isso|aquele|aquela|ele|ela|eles|elas|além|porém|no entanto|entretanto|contudo|todavia|assim|portanto|por isso|já|mas|e|também|tal|tais|ambos|ambas|outro|outra|outros|outras|segundo ele|depois disso|com isso|dessa|desse|desta|deste|nessa|nesse|nesta|neste|como resultado|dentre|ao contrário|enquanto|embora|ou seja|por exemplo|seu|sua|seus|suas|o mesmo|a mesma|em seguida|apesar|consequentemente|logo|então|posteriormente|onde|que|qual)\b/iu;
// Coisas de adulto ficam fora: o jogo é da família.
const IMPROPRIAS = /p[êe]nis|glande|vagina|sexual|sexo|estupr|suic[íi]d|assassin|c[óo]pula|coito|nazis|droga|pornogr|castra|garota|morte|matou/iu;
const VAGAS = /\b(deste|desta|desse|dessa|nesse|nessa|neste|nesta|esse|essa|este|esta|ambos|ambas|o termo|a palavra|conforme|citado|supracitado|acima|abaixo|mesmo ano|ano anterior|dias antes|do artigo)\b/iu;
const RUINS = /https?:|www\.|\{|\}|=|ISBN|Predefinição|Ver também|Ligações|Referências|\\|→|;|:$|displaystyle|"$/u;
function arrumar(frase, partes, primeira) {
  let f = semSujeito(frase, partes, primeira);
  const direta = f !== frase; // a frase fala da própria resposta
  // Frase comprida: fica até a última vírgula que ainda deixa sentido, sem parar no meio de uma lista.
  if (f.length > 125) {
    const corte = f.slice(0, 125).search(/,(?=\s(?:que|sendo|tendo|mas|embora|além|quando|onde|porém|podendo|com|e)\s[^,]*$)/u);
    if (corte < 45) return null;
    f = f.slice(0, corte);
  }
  f = f.replace(/[.,]+$/, '');
  if (f.length < 24 || SOLTAS.test(f) || RUINS.test(f) || entrega(f, partes)) return null;
  if ((f.match(/["“”«»]/g) ?? []).length % 2 || !/^[A-ZÀ-Ý0-9]/u.test(f) || f.split(' ').length < 5) return null;
  if (IMPROPRIAS.test(f) || VAGAS.test(f) || (!direta && f.length < 40)) return null;
  return { texto: maiuscula(f), direta };
}

// Espalha a escolha pelo artigo inteiro, sempre com as duas primeiras frases, que dizem o que a coisa é.
function espalhar(lista, quantas) {
  if (lista.length <= quantas) return lista;
  const resto = lista.slice(2), passo = resto.length / (quantas - 2);
  return [...lista.slice(0, 2), ...Array.from({ length: quantas - 2 }, (_, i) => resto[Math.floor(i * passo)])];
}

function deLetras(palavra) {
  const letras = [...simples(palavra).replace(/[^a-z0-9]/g, '')], nomes = palavra.trim().split(/\s+/).length;
  const vogais = letras.filter((l) => 'aeiou'.includes(l)).length;
  if (/^\d+$/.test(palavra)) return [`A soma dos algarismos é ${letras.reduce((s, l) => s + Number(l), 0)}`, `Termina com ${letras.at(-1)}`];
  return [
    `A resposta tem ${letras.length} letras`, `Termina com a letra ${letras.at(-1).toUpperCase()}`, `Tem ${vogais} ${vogais === 1 ? 'vogal' : 'vogais'}`,
    `Começa com a letra ${letras[0].toUpperCase()}`, `A resposta tem ${nomes === 1 ? 'uma palavra só' : `${nomes} palavras`}`,
    `A letra do meio é ${letras[Math.floor((letras.length - 1) / 2)].toUpperCase()}`, `Tem ${letras.length - vogais} consoantes`,
    letras.length === new Set(letras).size ? 'Nenhuma letra se repete' : `Usa ${new Set(letras).size} letras diferentes`, `A segunda letra é ${letras[1]?.toUpperCase()}`,
  ];
}

export function adivinharCategoria(palavra, descricao, texto) {
  if (/^\d{1,4}$/.test(palavra.trim())) return 'ano';
  // Verbete de gente abre com o nascimento entre parênteses: "(Palmira, 20 de julho de 1873 - ...) foi um".
  if (/^[^(\n]{2,120}\([^)]*\d{1,2}º? de [a-zç]+ de \d{4}[^)]*\)[^.]{0,60}?\s(é|foi|era) uma? /.test(texto)) return 'pessoa';
  const d = simples(`${descricao} ${texto.slice(0, 260)}`);
  if (/\b(aplicativo|rede social|site|software|jogo eletronico|jogos eletronicos|videogame|plataforma digital|navegador|internet|empresa de tecnologia|programa de computador|sistema operacional)\b/.test(d)) return 'digital';
  if (/\b(nascid[oa]|nasceu|cantora?|atriz|ator|futebolista|jogadora?|escritora?|politic[oa]|presidente|apresentadora?|pintora?|santa?|personagem|profission|humorista|cientista|piloto|inventora?|compositora?|music[oa]|medic[oa]|general|militar|imperador|imperatriz|rainha|rei)\b/.test(simples(descricao)) || /\b(e|foi) uma? [a-z]*\s?(cantora?|atriz|ator|futebolista|ex-futebolista|escritora?|politic[oa]|apresentadora?|pintora?|personagem|humorista|cientista|piloto|profissional|jogadora?)\b/.test(d)) return 'pessoa';
  if (/\b(municipio|cidade|capital|pais|estado|ilha|bairro|montanha|praia|continente|lago|parque|cachoeira|catarata|rio d|regiao|estadio|aeroporto|ponte|museu)\b/.test(simples(descricao || texto.slice(0, 160)))) return 'lugar';
  // Vale o que aparece primeiro: "ave que come frutas" é animal, "fruta que atrai aves" é comida.
  const TIPOS = {
    objeto: /\b(eletrodomestico|aparelho|instrumento|ferramenta|maquina|veiculo|utensilio|objeto|dispositivo|equipamento|movel|brinquedo|peca|roupa|calcado|embarcacao|aeronave|arma)\b/,
    animal: /\b(animal|animais|ave|aves|mamiferos?|peixes?|repteis?|reptil|anfibios?|insetos?|aracnideos?|moluscos?|crustaceos?|felinos?|canideos?|roedor|primatas?|cachorro|serpentes?|dinossauros?)\b/,
    comida: /\b(frutas?|frutos?|pratos?|bebidas?|doces?|alimentos?|alimenticio|comidas?|sobremesas?|culinaria|gastronomia|iguaria|massa|molho|salgado|sanduiche|bolo|legumes?|verduras?|hortalicas?|cereal|tempero|carne|queijo|cerveja|vinho)\b/,
    natureza: /\b(planta|arvore|flor|flores|especie vegetal|fenomeno|astro|estrela|planeta|satelite natural|corpo celeste|mineral|rocha|metal|elemento quimico|vento|tempestade|precipitacao)\b/,
    tradicao: /\b(festa|festival|feriado|celebracao|comemoracao|danca|lenda|folclore|luta|arte marcial|esporte|desporto|genero musical|ritmo|tradicao|costume)\b/,
  };
  const achados = Object.entries(TIPOS).map(([tipo, re]) => [tipo, d.search(re)]).filter(([, onde]) => onde >= 0).sort((a, b) => a[1] - b[1]);
  return achados[0]?.[0] ?? 'objeto';
}
// Palavra guardada na época em que existia a categoria "coisa".
export const categoriaDaPalavra = ({ resposta, pistas }) => {
  const c = adivinharCategoria(resposta, '', pistas.join('. '));
  return ['animal', 'comida', 'natureza', 'tradicao'].includes(c) ? c : 'objeto';
};

export function montarCarta(palavra, { title, extract = '', description = '' }) {
  const partes = raizes(palavra, title.replace(/\s*\(.*\)/, '')), vistas = new Set(), boas = [];
  frases(extract).forEach((f, i) => {
    const pista = arrumar(f, partes, i === 0), chave = pista && simples(pista.texto).slice(0, 32);
    if (pista && !vistas.has(chave)) { vistas.add(chave); boas.push(pista); }
  });
  if (boas.length < MINIMO) return null;
  // Primeiro as frases que falam da própria resposta; as outras completam.
  const quantas = PISTAS - 2, diretas = boas.filter((b) => b.direta).map((b) => b.texto), outras = boas.filter((b) => !b.direta).map((b) => b.texto);
  const daqui = espalhar(diretas, quantas), frasesBoas = [...daqui, ...(daqui.length < quantas ? espalhar(outras, Math.max(2, quantas - daqui.length)).slice(0, quantas - daqui.length) : [])];
  const pistas = [...frasesBoas, ...deLetras(palavra)].slice(0, PISTAS);
  return pistas.length < PISTAS ? null : { resposta: maiuscula(palavra.trim()), categoria: adivinharCategoria(palavra, description, extract), pistas, sobre: description || pistas[0], reserva: [...diretas, ...outras, ...deLetras(palavra)].filter((p) => !pistas.includes(p)).slice(0, 40) };
}

async function pedir(busca) {
  const r = await fetch(API + busca, { signal: AbortSignal.timeout(12_000) });
  if (r.status === 429) throw new Error('Muitas buscas seguidas. Espere um minuto e tente de novo.');
  if (!r.ok) throw new Error('A Wikipédia não respondeu. Tente de novo.');
  return (await r.json()).query ?? {};
}
const abrirArtigo = async (titulo) => (await pedir(`prop=extracts|pageprops|description&explaintext=1&titles=${encodeURIComponent(titulo)}`)).pages?.[0];

// Devolve a carta e o título do artigo, ou um erro que o jogador entende.
export async function procurar(palavra) {
  const serve = (artigo, nome) => (artigo && !artigo.missing && !('disambiguation' in (artigo.pageprops ?? {})) ? montarCarta(nome, artigo) : null);
  const direto = await abrirArtigo(palavra), carta = serve(direto, palavra);
  if (carta) return { ...carta, artigo: direto.title };
  // Nome com vários sentidos, artigo curto ou erro de digitação: tenta os resultados da busca.
  const buscar = (q) => pedir(`list=search&srlimit=5&srprop=&srinfo=suggestion&srsearch=${encodeURIComponent(q)}`);
  let { search = [], searchinfo } = await buscar(palavra), nome = palavra;
  if (searchinfo?.suggestion && !search.length) { nome = searchinfo.suggestion; ({ search = [] } = await buscar(nome)); }
  const partes = raizes(nome);
  for (const { title } of search.filter((s) => entrega(s.title, partes) && s.title !== direto?.title).slice(0, 3)) {
    const artigo = await abrirArtigo(title), outra = serve(artigo, nome);
    if (outra) return { ...outra, artigo: artigo.title };
  }
  throw new Error(`Não achei pistas suficientes para "${palavra}". Tente outra palavra ou escreva de outro jeito.`);
}
