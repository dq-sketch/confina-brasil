// Regras de edição de um questionário (usadas pelo editor administrativo).
// Todas as funções são puras: devolvem um questionário novo e nunca alteram o recebido.
//
// Observação: este arquivo só importa TIPOS de outros arquivos (como logica.ts e
// modelo-confina-2026.ts), porque os testes rodam direto no Node, que exige a
// extensão ".ts" para importar valores. Por isso `achatar` tem uma cópia aqui.

import type { Opcao, Pergunta, Questionario, Secao, TipoPergunta } from "./tipos";

export type TipoCriavel =
  | "texto"
  | "textoLongo"
  | "data"
  | "telefone"
  | "email"
  | "uf"
  | "simNao"
  | "numero"
  | "percentual"
  | "moeda"
  | "ano"
  | "escolhaUnica"
  | "multiplaEscolha"
  | "ranking";

// Tipos que o editor sabe criar (nesta ordem na lista "Adicionar pergunta").
export const TIPOS_CRIAVEIS: { tipo: TipoCriavel; rotulo: string }[] = [
  { tipo: "texto", rotulo: "Texto curto" },
  { tipo: "textoLongo", rotulo: "Texto longo" },
  { tipo: "data", rotulo: "Data" },
  { tipo: "telefone", rotulo: "Telefone" },
  { tipo: "email", rotulo: "E-mail" },
  { tipo: "uf", rotulo: "Estado (UF)" },
  { tipo: "simNao", rotulo: "Sim ou não" },
  { tipo: "numero", rotulo: "Número" },
  { tipo: "percentual", rotulo: "Percentual" },
  { tipo: "moeda", rotulo: "Valor em reais" },
  { tipo: "ano", rotulo: "Ano" },
  { tipo: "escolhaUnica", rotulo: "Escolha uma opção" },
  { tipo: "multiplaEscolha", rotulo: "Escolha várias opções" },
  { tipo: "ranking", rotulo: "Ordenar opções (ranking)" },
];

// Nome de cada tipo, inclusive os que o editor ainda não cria nem edita por dentro.
export const ROTULO_TIPO: Record<TipoPergunta, string> = {
  texto: "Texto curto",
  textoLongo: "Texto longo",
  data: "Data",
  telefone: "Telefone",
  email: "E-mail",
  uf: "Estado (UF)",
  simNao: "Sim ou não",
  numero: "Número",
  percentual: "Percentual",
  moeda: "Valor em reais",
  ano: "Ano",
  escolhaUnica: "Escolha uma opção",
  multiplaEscolha: "Escolha várias opções",
  ranking: "Ordenar opções (ranking)",
  campos: "Vários campos",
  tabela: "Tabela",
  escala: "Escala",
  bloco: "Grupo de perguntas",
};

// ---------- ids ----------
const hexAleatorio = () => crypto.randomUUID().replace(/-/g, "").slice(0, 8);

// Id novo: prefixo + "_" + 8 caracteres hexadecimais, que não esteja em `usados`.
export function novoId(
  prefixo: "p" | "s" | "o",
  usados: ReadonlySet<string>,
  gerar: () => string = hexAleatorio,
): string {
  for (;;) {
    const id = `${prefixo}_${gerar()}`;
    if (!usados.has(id)) return id;
  }
}

function achatar(perguntas: Pergunta[]): Pergunta[] {
  return perguntas.flatMap((p) => (p.tipo === "bloco" ? [p, ...achatar(p.subperguntas)] : [p]));
}

// Ids de seções e de perguntas (inclusive sub-perguntas de bloco). Esses precisam
// ser únicos no questionário inteiro; os das alternativas só dentro da pergunta.
export function idsGlobais(q: Questionario): Set<string> {
  const ids = new Set<string>();
  for (const s of q.secoes) {
    ids.add(s.id);
    for (const p of achatar(s.perguntas)) ids.add(p.id);
  }
  return ids;
}

// ---------- criar ----------
export function questionarioVazio(): Questionario {
  return { secoes: [{ id: novoId("s", new Set()), titulo: "Seção 1", perguntas: [] }] };
}

export function criarOpcao(p: { opcoes: Opcao[] }): Opcao {
  return { id: novoId("o", new Set(p.opcoes.map((o) => o.id))), rotulo: "" };
}

export function criarPergunta(tipo: TipoCriavel, usados: ReadonlySet<string>): Pergunta {
  const base = { id: novoId("p", usados), enunciado: "" };
  if (tipo === "escolhaUnica" || tipo === "multiplaEscolha" || tipo === "ranking") {
    const opcoes: Opcao[] = [];
    opcoes.push(criarOpcao({ opcoes }));
    opcoes.push(criarOpcao({ opcoes }));
    return { ...base, tipo, opcoes };
  }
  return { ...base, tipo } as Pergunta;
}

export function adicionarSecao(q: Questionario): { q: Questionario; id: string } {
  const id = novoId("s", idsGlobais(q));
  const secao: Secao = { id, titulo: `Seção ${q.secoes.length + 1}`, perguntas: [] };
  return { q: { ...q, secoes: [...q.secoes, secao] }, id };
}

export function adicionarPergunta(
  q: Questionario,
  secaoId: string,
  tipo: TipoCriavel,
): { q: Questionario; id: string } {
  const p = criarPergunta(tipo, idsGlobais(q));
  return { q: alterarSecao(q, secaoId, (s) => ({ ...s, perguntas: [...s.perguntas, p] })), id: p.id };
}

// ---------- mover e alterar ----------
export function moverItem<T>(lista: readonly T[], indice: number, direcao: -1 | 1): T[] {
  const copia = [...lista];
  const destino = indice + direcao;
  if (indice < 0 || indice >= copia.length || destino < 0 || destino >= copia.length) return copia;
  [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
  return copia;
}

function mapearPerguntas(
  lista: Pergunta[],
  id: string,
  fn: (p: Pergunta) => Pergunta,
): Pergunta[] {
  return lista.map((p) => {
    if (p.id === id) return fn(p);
    if (p.tipo === "bloco") return { ...p, subperguntas: mapearPerguntas(p.subperguntas, id, fn) };
    return p;
  });
}

export function alterarPergunta(
  q: Questionario,
  id: string,
  fn: (p: Pergunta) => Pergunta,
): Questionario {
  return { ...q, secoes: q.secoes.map((s) => ({ ...s, perguntas: mapearPerguntas(s.perguntas, id, fn) })) };
}

export function alterarSecao(q: Questionario, id: string, fn: (s: Secao) => Secao): Questionario {
  return { ...q, secoes: q.secoes.map((s) => (s.id === id ? fn(s) : s)) };
}

// ---------- dependências e remoção ----------
export type Remocao =
  | { tipo: "pergunta"; id: string }
  | { tipo: "secao"; id: string }
  | { tipo: "opcao"; perguntaId: string; opcaoId: string };

export type Dependente = { id: string; numero?: string; enunciado: string };

function todas(q: Questionario): Pergunta[] {
  return q.secoes.flatMap((s) => achatar(s.perguntas));
}

// Ids das perguntas que deixam de existir com a remoção (inclui sub-perguntas de blocos).
function idsRemovidos(q: Questionario, r: Remocao): Set<string> {
  if (r.tipo === "opcao") return new Set();
  if (r.tipo === "secao") {
    const secao = q.secoes.find((s) => s.id === r.id);
    return new Set(achatar(secao?.perguntas ?? []).map((p) => p.id));
  }
  const alvo = todas(q).find((p) => p.id === r.id);
  return new Set(achatar(alvo ? [alvo] : []).map((p) => p.id));
}

// Perguntas que continuam existindo e cuja regra "mostrar só se..." usa o que será removido.
export function dependentesDe(q: Questionario, r: Remocao): Dependente[] {
  const removidos = idsRemovidos(q, r);
  return todas(q)
    .filter((p) => {
      if (removidos.has(p.id) || !p.exibirSe) return false;
      if (r.tipo === "opcao") return p.exibirSe.pergunta === r.perguntaId && p.exibirSe.valor === r.opcaoId;
      return removidos.has(p.exibirSe.pergunta);
    })
    .map((p) => ({ id: p.id, numero: p.numero, enunciado: p.enunciado }));
}

function retirar(lista: Pergunta[], id: string): Pergunta[] {
  return lista
    .filter((p) => p.id !== id)
    .map((p) => (p.tipo === "bloco" ? { ...p, subperguntas: retirar(p.subperguntas, id) } : p));
}

// Remove o item e apaga a regra "mostrar só se..." das perguntas que dependiam dele
// (elas passam a aparecer sempre). A tela avisa quem são antes de chamar esta função.
export function remover(q: Questionario, r: Remocao): Questionario {
  const dependentes = dependentesDe(q, r).map((d) => d.id);

  let resultado: Questionario;
  if (r.tipo === "secao") {
    resultado = { ...q, secoes: q.secoes.filter((s) => s.id !== r.id) };
  } else if (r.tipo === "pergunta") {
    resultado = { ...q, secoes: q.secoes.map((s) => ({ ...s, perguntas: retirar(s.perguntas, r.id) })) };
  } else {
    resultado = alterarPergunta(q, r.perguntaId, (p) =>
      "opcoes" in p ? { ...p, opcoes: p.opcoes.filter((o) => o.id !== r.opcaoId) } : p,
    );
  }

  for (const id of dependentes) {
    resultado = alterarPergunta(resultado, id, (p) => {
      const copia = { ...p };
      delete copia.exibirSe;
      return copia;
    });
  }
  return resultado;
}
