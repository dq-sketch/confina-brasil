// Leitura da aba "Base geral": o cabeçalho é lido pelo NOME de cada coluna (a ordem não importa).
// A parte que depende do arquivo (exceljs) é fina; as regras ficam em lerMatriz, que é pura e testada.

export const COLUNAS_OBRIGATORIAS: readonly string[] = [
  "2020", "2021", "2022", "2023", "2024", "2025", "2026",
  "Expedição", "ID", "Nome Completo", "Idade", "Sexo", "Cargo", "Escolaridade", "Propriedade",
  "Telefone fixo", "Telefone celular", "Contato da fazenda", "Endereço eletrônico (e-mail)",
  "Endereço da fazenda", "Complemento", "Bairro", "CEP", "Cidade", "UF", "Localização",
  "Observação", "Atividades", "Capacidade estática", "Nº de matrizes",
];

export type Celula =
  | string
  | number
  | null
  | undefined
  | {
      text?: string;
      hyperlink?: string;
      richText?: { text: string }[];
      result?: unknown;
      formula?: string;
    };

export type LinhaBruta = {
  linhaPlanilha: number;
  codigo: number;
  celulas: Record<string, string | number | null>;
};

export type ResultadoLeitura = { linhas: LinhaBruta[]; erros: string[] };

// Colunas em que o link (e não o texto visível) é o dado: o Excel mostra "Ver no mapa" e guarda o endereço.
const COLUNAS_DE_LINK = new Set(["Localização"]);

// Valor simples de uma célula: o que aparece na tela (texto formatado e fórmula viram o valor visível).
// Hiperlink só vale nas colunas de link; e-mail e telefone digitados no Excel viram "mailto:"/"tel:" e não podem sujar o dado.
function valorDaCelula(c: Celula, usarLink = false): string | number | null {
  if (c === null || c === undefined) return null;
  if (typeof c === "string" || typeof c === "number") return c;
  if (usarLink && c.hyperlink) return c.hyperlink;
  if (c.richText) return c.richText.map((p) => p.text).join("");
  if (c.result !== undefined && c.result !== null) return valorDaCelula(c.result as Celula, usarLink);
  if (c.text !== undefined) return c.text;
  return null;
}

function vazia(v: string | number | null): boolean {
  return v === null || (typeof v === "string" && v.trim() === "");
}

function lerId(v: string | number | null): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" && /^\d+$/.test(v.trim()) ? Number(v.trim()) : NaN;
  return Number.isInteger(n) && n > 0 ? n : null;
}

export function lerMatriz(matriz: Celula[][]): ResultadoLeitura {
  if (matriz.length === 0) return { linhas: [], erros: ["A planilha está vazia."] };

  const nomes = matriz[0].map((c) => {
    const v = valorDaCelula(c);
    return v === null ? "" : String(v).trim();
  });

  const erros: string[] = [];
  const repetidos = [...new Set(nomes.filter((n, i) => n !== "" && nomes.indexOf(n) !== i))];
  for (const nome of repetidos) erros.push(`A coluna "${nome}" está repetida no cabeçalho.`);
  const faltando = COLUNAS_OBRIGATORIAS.filter((c) => !nomes.includes(c));
  if (faltando.length > 0) erros.push(`Faltam colunas no cabeçalho: ${faltando.join(", ")}.`);
  if (erros.length > 0) return { linhas: [], erros };

  const posicao = new Map(COLUNAS_OBRIGATORIAS.map((c) => [c, nomes.indexOf(c)]));
  const linhas: LinhaBruta[] = [];
  const porCodigo = new Map<number, number>();

  matriz.slice(1).forEach((linha, i) => {
    const numero = i + 2; // número da linha na planilha (a 1 é o cabeçalho)
    const celulas: Record<string, string | number | null> = {};
    for (const [coluna, indice] of posicao) celulas[coluna] = valorDaCelula(linha[indice], COLUNAS_DE_LINK.has(coluna));

    if (vazia(celulas["ID"])) {
      if (Object.values(celulas).some((v) => !vazia(v))) {
        erros.push(`Linha ${numero}: tem dados, mas está sem ID.`);
      }
      return;
    }
    const codigo = lerId(celulas["ID"]);
    if (codigo === null) {
      erros.push(`Linha ${numero}: ID inválido ("${celulas["ID"]}"); precisa ser um número inteiro maior que zero.`);
      return;
    }
    const anterior = porCodigo.get(codigo);
    if (anterior !== undefined) {
      erros.push(`ID ${codigo} repetido nas linhas ${anterior} e ${numero}.`);
      return;
    }
    porCodigo.set(codigo, numero);
    linhas.push({ linhaPlanilha: numero, codigo, celulas });
  });

  return { linhas, erros };
}

// Lê o arquivo .xlsx escolhido (no navegador) e entrega a aba "Base geral" já interpretada.
export async function lerArquivo(arquivo: File): Promise<ResultadoLeitura> {
  try {
    const ExcelJS = (await import("exceljs")).default;
    const pasta = new ExcelJS.Workbook();
    await pasta.xlsx.load(await arquivo.arrayBuffer());
    const aba = pasta.getWorksheet("Base geral");
    if (!aba) return { linhas: [], erros: ['O arquivo não tem a aba "Base geral".'] };

    const matriz: Celula[][] = [];
    for (let l = 1; l <= aba.rowCount; l++) {
      const linha = aba.getRow(l);
      const valores: Celula[] = [];
      for (let c = 1; c <= aba.columnCount; c++) {
        const v = linha.getCell(c).value;
        valores.push(v instanceof Date ? v.toISOString().slice(0, 10) : (v as Celula));
      }
      matriz.push(valores);
    }
    return lerMatriz(matriz);
  } catch {
    return { linhas: [], erros: ["O arquivo não parece ser uma planilha .xlsx."] };
  }
}
