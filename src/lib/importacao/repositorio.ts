// Acesso ao banco para a importação da base histórica. Roda no navegador do administrador,
// com o cliente do Supabase passado por parâmetro. Quem decide se pode importar é o banco
// (funções do 0006 exigem administrador); aqui só enviamos em lotes e somamos os relatórios.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { EdicaoConhecida, LinhaImportacao } from "./montar.ts";
import { emLotes, type SituacaoCodigo } from "./previa.ts";

export type Relatorio = {
  criadas: number;
  ja_existiam: number;
  visitas_criadas: number;
  contatos_criados: number;
  contatos_reaproveitados: number;
  visitas_a_confirmar: number;
};

const RELATORIO_VAZIO: Relatorio = {
  criadas: 0,
  ja_existiam: 0,
  visitas_criadas: 0,
  contatos_criados: 0,
  contatos_reaproveitados: 0,
  visitas_a_confirmar: 0,
};

// Um lote falhou: os lotes anteriores já estão gravados (cada lote é uma transação) e
// repetir a importação continua de onde parou, sem duplicar.
export class ErroImportacao extends Error {
  lote: number;
  totalLotes: number;
  relatorioParcial: Relatorio;
  constructor(mensagem: string, lote: number, totalLotes: number, relatorioParcial: Relatorio) {
    super(mensagem);
    this.name = "ErroImportacao";
    this.lote = lote;
    this.totalLotes = totalLotes;
    this.relatorioParcial = relatorioParcial;
  }
}

function somar(a: Relatorio, b: Partial<Relatorio> | null): Relatorio {
  const x = b ?? {};
  return {
    criadas: a.criadas + (x.criadas ?? 0),
    ja_existiam: a.ja_existiam + (x.ja_existiam ?? 0),
    visitas_criadas: a.visitas_criadas + (x.visitas_criadas ?? 0),
    contatos_criados: a.contatos_criados + (x.contatos_criados ?? 0),
    contatos_reaproveitados: a.contatos_reaproveitados + (x.contatos_reaproveitados ?? 0),
    visitas_a_confirmar: a.visitas_a_confirmar + (x.visitas_a_confirmar ?? 0),
  };
}

// Pergunta ao banco quais dos códigos já existem (e se vieram de uma importação).
export async function buscarSituacaoDosCodigos(sb: SupabaseClient, codigos: number[]): Promise<SituacaoCodigo[]> {
  const resultado: SituacaoCodigo[] = [];
  for (const bloco of emLotes(codigos, 500)) {
    const { data, error } = await sb.rpc("situacao_dos_codigos", { p_codigos: bloco });
    if (error) throw new Error(error.message);
    resultado.push(...((data as SituacaoCodigo[] | null) ?? []));
  }
  return resultado;
}

// Expedições ativas e os anos das suas edições (para decidir quais visitas podem ser criadas).
export async function buscarEdicoes(sb: SupabaseClient): Promise<EdicaoConhecida[]> {
  const { data, error } = await sb.from("expedicoes").select("nome, edicoes(ano)").eq("ativa", true);
  if (error) throw new Error(error.message);
  const edicoes: EdicaoConhecida[] = [];
  for (const e of (data as { nome: string; edicoes: { ano: number }[] }[] | null) ?? []) {
    for (const ed of e.edicoes ?? []) edicoes.push({ expedicao: e.nome, ano: ed.ano });
  }
  return edicoes;
}

export async function importarEmLotes(
  sb: SupabaseClient,
  origem: string,
  linhas: LinhaImportacao[],
  opcoes: { tamanho?: number; aoProgredir?: (feitos: number, total: number) => void } = {},
): Promise<Relatorio> {
  const lotes = emLotes(linhas, opcoes.tamanho ?? 50);
  let relatorio = RELATORIO_VAZIO;
  let feitos = 0;
  for (let i = 0; i < lotes.length; i++) {
    const { data, error } = await sb.rpc("importar_lote_historico", { p_origem: origem, p_linhas: lotes[i] });
    if (error) throw new ErroImportacao(error.message, i + 1, lotes.length, relatorio);
    relatorio = somar(relatorio, data as Partial<Relatorio> | null);
    feitos += lotes[i].length;
    opcoes.aoProgredir?.(feitos, linhas.length);
  }
  return relatorio;
}

export async function resolverVisita(
  sb: SupabaseClient,
  visitaId: string,
  escolha: "confina" | "circuito_cria" | "ambas",
): Promise<void> {
  const { error } = await sb.rpc("resolver_visita_a_confirmar", { p_visita: visitaId, p_escolha: escolha });
  if (error) throw new Error(error.message);
}
