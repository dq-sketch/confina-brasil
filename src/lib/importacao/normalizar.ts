// Regras de limpeza dos valores da planilha histórica. Funções puras (sem banco, sem arquivo).
import { semAcento } from "../texto.ts";

// Textos que a planilha usa no lugar de "sem informação".
const MARCADORES_VAZIOS = new Set(["", "-", "–", "´-", "nao informada", "nao informado", "nao respondeu"]);

// Texto aparado e com espaços únicos; vazio, "-" e "Não informada/o" viram null; número vira texto.
export function limpar(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const texto = String(v).replace(/\s+/g, " ").trim();
  if (MARCADORES_VAZIOS.has(semAcento(texto))) return null;
  return texto;
}

// Número de um valor da planilha: "6.00" -> 6, "6,5" -> 6.5, "1.500" -> 1500 (ponto de milhar).
export function numeroOuNulo(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const texto = limpar(v);
  if (texto === null) return null;
  if (/^\d{1,3}(\.\d{3})+$/.test(texto)) return Number(texto.replace(/\./g, ""));
  if (/^\d+([.,]\d+)?$/.test(texto)) return Number(texto.replace(",", "."));
  return null;
}

// Nome para comparar pessoas: sem acento, minúsculas, espaços únicos.
export function chaveNome(v: string): string {
  return semAcento(v).replace(/\s+/g, " ").trim();
}

const ATIVIDADES: Record<string, string> = {
  cria: "Cria",
  recria: "Recria",
  "engorda/terminacao": "Engorda/Terminação",
  "ciclo completo": "Ciclo completo",
  leite: "Leite",
  "estacao pre-embarque": "Estação pré-embarque",
};

// "Recria, Engorda/terminação" -> lista normalizada; o que não for reconhecido vai à parte
// (o texto original continua guardado no cadastro).
export function atividadesDe(v: unknown): { lista: string[]; naoReconhecidas: string[] } {
  const lista: string[] = [];
  const naoReconhecidas: string[] = [];
  const texto = limpar(v);
  if (texto === null) return { lista, naoReconhecidas };

  for (const pedaco of texto.split(/,|\s+e\s+/)) {
    let item = pedaco;
    const dentroDeParenteses = item.match(/\(([^)]*)\)/);
    if (dentroDeParenteses) {
      const extra = dentroDeParenteses[1].trim();
      if (extra && !naoReconhecidas.includes(extra)) naoReconhecidas.push(extra);
      item = item.replace(/\([^)]*\)/, "");
    }
    item = item.replace(/\s+/g, " ").trim();
    if (!item) continue;
    const canonica = ATIVIDADES[semAcento(item)];
    if (canonica) {
      if (!lista.includes(canonica)) lista.push(canonica);
    } else if (!naoReconhecidas.includes(item)) {
      naoReconhecidas.push(item);
    }
  }
  return { lista, naoReconhecidas };
}

export type MeioContato = {
  tipo: "celular" | "fixo" | "email";
  valor: string; // exatamente como veio
  valor_normalizado: string; // só dígitos (telefone) ou minúsculas (e-mail)
  ordem: number;
};

// "(17) 9 1111-2222 / (17) 3333-4444" -> dois itens. Telefone sem nenhum dígito e e-mail sem "@" são descartados
// (continuam na linha original guardada).
export function meiosDe(tipo: MeioContato["tipo"], v: unknown): MeioContato[] {
  const texto = limpar(v);
  if (texto === null) return [];
  const separador = tipo === "email" ? /\s*[/;,]\s*|\s+e\s+|\s+/ : /\s*[/;,]\s*|\s+e\s+/;
  const meios: MeioContato[] = [];
  for (const pedaco of texto.split(separador)) {
    const valor = pedaco.trim().replace(/^(mailto|tel):/i, "").trim();
    if (!valor) continue;
    const valor_normalizado = tipo === "email" ? valor.toLowerCase() : valor.replace(/\D/g, "");
    if (tipo === "email" ? !valor.includes("@") : valor_normalizado === "") continue;
    meios.push({ tipo, valor, valor_normalizado, ordem: meios.length + 1 });
  }
  return meios;
}
