import type {
  Coluna,
  Condicao,
  Pergunta,
  Questionario,
  Respostas,
  RespostaMultipla,
  RespostaRanking,
  RespostaTabela,
  RespostaUnica,
} from "./tipos";

export function idsLinhasLivres(p: { linhasLivres?: number }): string[] {
  return Array.from({ length: p.linhasLivres ?? 0 }, (_, i) => `livre${i + 1}`);
}

export function chaveCelula(linha: string, coluna: string) {
  return `${linha}|${coluna}`;
}

export function numeroDe(valor: unknown): number | null {
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : null;
  if (typeof valor !== "string") return null;
  const limpo = valor.trim().replace(",", ".");
  if (limpo === "" || !/^-?\d+(\.\d+)?$/.test(limpo)) return null;
  return Number(limpo);
}

// ---------- Condições ("mostrar só se...") ----------
function opcoesMarcadas(resposta: unknown): string[] {
  if (!resposta || typeof resposta !== "object") return [];
  const r = resposta as Partial<RespostaUnica & RespostaMultipla>;
  if (typeof r.op === "string") return [r.op];
  if (Array.isArray(r.ops)) return r.ops;
  return [];
}

export function condicaoAtendida(c: Condicao, respostas: Respostas): boolean {
  const resp = respostas[c.pergunta];
  const marcadas = opcoesMarcadas(resp);
  const preenchida = !estaVazia(resp);
  switch (c.op) {
    case "igual":
      return c.valor !== undefined && marcadas.length === 1 && marcadas[0] === c.valor;
    case "diferente":
      return !(c.valor !== undefined && marcadas.includes(c.valor));
    case "contem":
      return c.valor !== undefined && marcadas.includes(c.valor);
    case "preenchida":
      return preenchida;
    case "vazia":
      return !preenchida;
  }
}

export function visivel(p: Pergunta, respostas: Respostas): boolean {
  return !p.exibirSe || condicaoAtendida(p.exibirSe, respostas);
}

// ---------- Respostas vazias ----------
export function estaVazia(resposta: unknown): boolean {
  if (resposta === undefined || resposta === null) return true;
  if (typeof resposta === "string") return resposta.trim() === "";
  if (typeof resposta === "boolean") return !resposta;
  if (typeof resposta === "number") return false;
  if (Array.isArray(resposta)) return resposta.length === 0;
  if (typeof resposta === "object") {
    const o = resposta as Record<string, unknown>;
    if ("op" in o) return !o.op;
    if ("ops" in o) return !Array.isArray(o.ops) || o.ops.length === 0;
    if ("pos" in o) return Object.keys((o as RespostaRanking).pos ?? {}).length === 0;
    if ("cel" in o) {
      const t = o as unknown as RespostaTabela;
      return !t.excl && Object.values(t.cel ?? {}).every((v) => v === "" || v === false);
    }
    return Object.values(o).every(estaVazia);
  }
  return false;
}

// ---------- Percursos ----------
export function achatar(perguntas: Pergunta[]): Pergunta[] {
  return perguntas.flatMap((p) =>
    p.tipo === "bloco" ? [p, ...achatar(p.subperguntas)] : [p],
  );
}

export function todasAsPerguntas(q: Questionario): Pergunta[] {
  return q.secoes.flatMap((s) => achatar(s.perguntas));
}

// Perguntas que o entrevistado de fato vê, considerando as condições
// (uma sub-pergunta some junto com o bloco que a contém).
export function perguntasVisiveis(perguntas: Pergunta[], respostas: Respostas): Pergunta[] {
  return perguntas.flatMap((p) => {
    if (!visivel(p, respostas)) return [];
    return p.tipo === "bloco"
      ? [p, ...perguntasVisiveis(p.subperguntas, respostas)]
      : [p];
  });
}

// ---------- Validação ----------
const TOLERANCIA = 0.01;

function validarTabelaCelulas(
  colunas: Coluna[],
  linhasIds: string[],
  r: RespostaTabela,
): string | null {
  for (const l of linhasIds) {
    for (const c of colunas) {
      if (c.tipo === "numero" || c.tipo === "percentual" || c.tipo === "moeda") {
        const v = r.cel?.[chaveCelula(l, c.id)];
        if (typeof v === "string" && v.trim() !== "" && numeroDe(v) === null) {
          return "Há um valor numérico inválido na tabela.";
        }
      }
    }
  }
  return null;
}

// Devolve a mensagem de erro, ou null se está tudo certo.
export function validar(p: Pergunta, resposta: unknown): string | null {
  const vazia = estaVazia(resposta);
  if (p.tipo === "bloco") return null; // as sub-perguntas são validadas uma a uma

  if (p.obrigatoria && vazia) return "Resposta obrigatória.";
  if (vazia) return null;

  switch (p.tipo) {
    case "numero":
    case "percentual":
    case "moeda":
    case "ano":
      if (numeroDe(resposta) === null) return "Digite um número válido.";
      if (p.tipo === "percentual") {
        const n = numeroDe(resposta)!;
        if (n < 0 || n > 100) return "O percentual deve estar entre 0 e 100.";
      }
      return null;
    case "email":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(resposta).trim())
        ? null
        : "E-mail inválido.";
    case "campos": {
      const r = (resposta ?? {}) as Record<string, string>;
      for (const c of p.campos) {
        const v = r[c.id];
        if (c.tipo === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())) {
          return `E-mail inválido em "${c.rotulo}".`;
        }
        if (["numero", "percentual", "moeda", "ano"].includes(c.tipo) && v && numeroDe(v) === null) {
          return `Número inválido em "${c.rotulo}".`;
        }
      }
      if (p.somaDeve !== undefined) {
        const soma = p.campos
          .filter((c) => c.tipo === "percentual")
          .reduce((acc, c) => acc + (numeroDe(r[c.id]) ?? 0), 0);
        if (Math.abs(soma - p.somaDeve) > TOLERANCIA) {
          return `A soma deve ser ${p.somaDeve}% (atual: ${formatarNumero(soma)}%).`;
        }
      }
      return null;
    }
    case "tabela": {
      const r = resposta as RespostaTabela;
      const linhasIds = [...p.linhas.map((l) => l.id), ...idsLinhasLivres(p)];
      return validarTabelaCelulas(p.colunas, linhasIds, r);
    }
    case "escala": {
      const r = resposta as Record<string, number>;
      if (p.obrigatoria && p.afirmacoes.some((a) => !r[a.id])) {
        return "Responda todas as afirmações.";
      }
      return null;
    }
    default:
      return null;
  }
}

export function validarTudo(
  q: Questionario,
  respostas: Respostas,
): { id: string; numero?: string; enunciado: string; erro: string }[] {
  const erros: { id: string; numero?: string; enunciado: string; erro: string }[] = [];
  for (const s of q.secoes) {
    for (const p of perguntasVisiveis(s.perguntas, respostas)) {
      const erro = validar(p, respostas[p.id]);
      if (erro) erros.push({ id: p.id, numero: p.numero, enunciado: p.enunciado, erro });
    }
  }
  return erros;
}

export function formatarNumero(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, "");
}

// Soma automática de uma coluna do tipo "soma".
export function somaDaLinha(coluna: Coluna, linha: string, r: RespostaTabela): number | null {
  const partes = (coluna.somaDe ?? []).map((c) => numeroDe(r.cel?.[chaveCelula(linha, c)]));
  if (partes.every((x) => x === null)) return null;
  return partes.reduce<number>((acc, x) => acc + (x ?? 0), 0);
}
