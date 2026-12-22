// Regras do campo em funções puras (sem banco, sem tela), testadas com dados inventados.

export type EdicaoDoCampo = { id: string; ano: number; ativa: boolean };

// A edição que recebe as visitas novas: a de maior ano entre as ativas (mesma regra do banco, `edicao_de_campo`).
export function edicaoDoCampo(edicoes: EdicaoDoCampo[]): EdicaoDoCampo | null {
  let melhor: EdicaoDoCampo | null = null;
  for (const e of edicoes) if (e.ativa && (!melhor || e.ano > melhor.ano)) melhor = e;
  return melhor;
}

export type StatusFicha = "nao_iniciada" | "em_andamento" | "concluida";

export type Ficha = {
  id: string;
  versao_id: string;
  status: "em_andamento" | "concluida";
  respostas: Record<string, unknown>;
};

export type QuestionarioDoCampo = {
  id: string;
  nome: string;
  em_campo: boolean;
  versoes: { id: string; numero: number; publicada: boolean }[];
};

export type ItemDaVisita = {
  questionarioId: string;
  nome: string;
  versaoId: string;
  ficha: Ficha | null;
  status: StatusFicha;
};

// Um item por questionário da visita. A versão da ficha existente manda (não muda se outra for publicada
// depois); sem ficha, vale a última versão publicada. Questionário fora do campo ou sem versão publicada
// só aparece se já tiver ficha (o trabalho feito não pode sumir).
export function itensDaVisita(questionarios: QuestionarioDoCampo[], fichas: Ficha[]): ItemDaVisita[] {
  const itens: ItemDaVisita[] = [];
  for (const q of questionarios) {
    const ids = new Set(q.versoes.map((v) => v.id));
    const ficha = fichas.find((f) => ids.has(f.versao_id)) ?? null;
    if (ficha) {
      itens.push({ questionarioId: q.id, nome: q.nome, versaoId: ficha.versao_id, ficha, status: ficha.status });
      continue;
    }
    if (!q.em_campo) continue;
    const publicada = q.versoes.filter((v) => v.publicada).sort((a, b) => b.numero - a.numero)[0];
    if (!publicada) continue;
    itens.push({ questionarioId: q.id, nome: q.nome, versaoId: publicada.id, ficha: null, status: "nao_iniciada" });
  }
  return itens;
}

export function podeConcluirVisita(itens: ItemDaVisita[]): boolean {
  return itens.length > 0 && itens.every((i) => i.status === "concluida");
}

export type VisitaDaFazenda = {
  id: string;
  edicao_id: string | null;
  origem: "historica" | "campo";
  status: "em_andamento" | "concluida";
  tecnico_id: string | null;
  tecnico_nome: string | null;
};

export type SituacaoNaEdicao =
  | { acao: "nova" }
  | { acao: "continuar"; visitaId: string }
  | { acao: "retomar"; visitaId: string }
  | { acao: "ocupada"; por: string | null }
  | { acao: "concluida"; visitaId: string };

// O que o técnico pode fazer com uma fazenda na edição de campo. Só contam as visitas dessa edição
// (visitas "a confirmar", sem edição, e de outras edições não interferem).
export function situacaoNaEdicao(visitas: VisitaDaFazenda[], edicaoId: string, meuId: string): SituacaoNaEdicao {
  const daEdicao = visitas.filter((v) => v.edicao_id === edicaoId);
  const minha = daEdicao.find((v) => v.tecnico_id === meuId && v.status === "em_andamento");
  if (minha) return { acao: "continuar", visitaId: minha.id };
  const historica = daEdicao.find((v) => v.origem === "historica" && v.tecnico_id === null);
  if (historica) return { acao: "retomar", visitaId: historica.id };
  const dosOutros = daEdicao.find((v) => v.tecnico_id !== null && v.tecnico_id !== meuId && v.status === "em_andamento");
  if (dosOutros) return { acao: "ocupada", por: dosOutros.tecnico_nome };
  const concluida = daEdicao.find((v) => v.status === "concluida");
  if (concluida) return { acao: "concluida", visitaId: concluida.id };
  return { acao: "nova" };
}
