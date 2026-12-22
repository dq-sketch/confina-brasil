// Acesso ao banco para o editor de questionários. Roda no navegador do administrador,
// com o cliente do Supabase (`createClient` de "@/lib/supabase/client"), passado por parâmetro.
//
// A segurança de verdade vem do banco: só o administrador escreve (RLS) e uma versão
// publicada não pode ser alterada (0003) nem excluída (0004). Aqui garantimos que a tela
// nunca diga "feito" quando o banco não fez: o Supabase devolve 0 linhas, sem erro,
// quando a regra de acesso filtra a linha, por isso conferimos quantas linhas mudaram.

import type { SupabaseClient } from "@supabase/supabase-js";
import { questionarioVazio } from "./edicao.ts";
import type { Questionario } from "./tipos";

// Erro com mensagem em português, própria para mostrar ao usuário.
export class ErroEdicao extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroEdicao";
  }
}

// Texto para mostrar ao usuário: a mensagem do ErroEdicao, ou a padrão para qualquer outro erro.
export function mensagemDeErro(e: unknown, padrao: string): string {
  return e instanceof ErroEdicao ? e.message : padrao;
}

export function exigirLinhas(dados: unknown[] | null, minimo: number, mensagem: string): void {
  if (!dados || dados.length < minimo) throw new ErroEdicao(mensagem);
}

// A versão que serve de ponto de partida: a última publicada; sem publicada, a mais recente.
export function versaoDeOrigem<T extends { numero: number; publicada: boolean }>(
  versoes: T[],
): T | undefined {
  const maior = (lista: T[]) => lista.reduce<T | undefined>((a, v) => (!a || v.numero > a.numero ? v : a), undefined);
  return maior(versoes.filter((v) => v.publicada)) ?? maior(versoes);
}

export function proximoNumero(versoes: { numero: number }[]): number {
  return versoes.reduce((m, v) => Math.max(m, v.numero), 0) + 1;
}

function nomeValido(nome: string): string {
  const limpo = nome.trim();
  if (limpo === "") throw new ErroEdicao("Informe o nome do questionário.");
  return limpo;
}

function expedicaoValida(expedicaoId: string): string {
  const limpo = expedicaoId.trim();
  if (limpo === "") throw new ErroEdicao("Escolha a expedição do questionário.");
  return limpo;
}

// Campos gravados em `questionarios` ao criar: tudo aparado e validado antes de falar com o banco.
export function camposNovoQuestionario(dados: {
  nome: string;
  descricao?: string;
  expedicaoId: string;
}): { nome: string; descricao: string | null; expedicao_id: string } {
  const nome = nomeValido(dados.nome);
  const expedicao_id = expedicaoValida(dados.expedicaoId);
  return { nome, descricao: dados.descricao?.trim() || null, expedicao_id };
}

async function inserirVersao(
  sb: SupabaseClient,
  questionarioId: string,
  numero: number,
  definicao: Questionario,
): Promise<string> {
  const { data, error } = await sb
    .from("questionario_versoes")
    .insert({ questionario_id: questionarioId, numero, definicao, publicada: false })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

// Cria o questionário e a primeira versão (rascunho). Se a versão falhar, desfaz o questionário.
async function criarComPrimeiraVersao(
  sb: SupabaseClient,
  campos: { nome: string; descricao?: string | null; expedicao_id: string },
  definicao: Questionario,
): Promise<{ versaoId: string }> {
  const { data, error } = await sb.from("questionarios").insert(campos).select("id").single();
  if (error) throw error;
  try {
    return { versaoId: await inserirVersao(sb, data.id as string, 1, definicao) };
  } catch (e) {
    await sb.from("questionarios").delete().eq("id", data.id);
    throw e;
  }
}

export async function criarQuestionario(
  sb: SupabaseClient,
  dados: { nome: string; descricao?: string; expedicaoId: string },
): Promise<{ versaoId: string }> {
  return criarComPrimeiraVersao(sb, camposNovoQuestionario(dados), questionarioVazio());
}

export async function duplicarQuestionario(
  sb: SupabaseClient,
  origemId: string,
  nome: string,
  expedicaoId: string,
): Promise<{ versaoId: string }> {
  const campos = camposNovoQuestionario({ nome, expedicaoId });
  const { data, error } = await sb
    .from("questionario_versoes")
    .select("numero, publicada, definicao")
    .eq("questionario_id", origemId);
  if (error) throw error;
  const origem = versaoDeOrigem(data ?? []);
  if (!origem) throw new ErroEdicao("O questionário de origem não tem nenhuma versão para copiar.");
  return criarComPrimeiraVersao(sb, campos, structuredClone(origem.definicao as Questionario));
}

export async function criarNovaVersao(
  sb: SupabaseClient,
  questionarioId: string,
): Promise<{ versaoId: string }> {
  const { data, error } = await sb
    .from("questionario_versoes")
    .select("numero, publicada, definicao")
    .eq("questionario_id", questionarioId);
  if (error) throw error;
  const versoes = data ?? [];
  if (versoes.some((v) => !v.publicada)) throw new ErroEdicao("Já existe um rascunho deste questionário.");
  const origem = versaoDeOrigem(versoes);
  const definicao = origem ? structuredClone(origem.definicao as Questionario) : questionarioVazio();
  return { versaoId: await inserirVersao(sb, questionarioId, proximoNumero(versoes), definicao) };
}

export async function salvarRascunho(
  sb: SupabaseClient,
  versaoId: string,
  definicao: Questionario,
): Promise<void> {
  const { data, error } = await sb
    .from("questionario_versoes")
    .update({ definicao })
    .eq("id", versaoId)
    .eq("publicada", false)
    .select("id");
  if (error) throw error;
  exigirLinhas(data, 1, "Não foi possível salvar: esta versão não é mais um rascunho ou você não tem permissão.");
}

// Só marca como publicada. A conferência do conteúdo é feita pela tela, antes de chamar.
export async function publicarVersao(sb: SupabaseClient, versaoId: string): Promise<void> {
  const { data, error } = await sb
    .from("questionario_versoes")
    .update({ publicada: true, publicada_em: new Date().toISOString() })
    .eq("id", versaoId)
    .eq("publicada", false)
    .select("id");
  if (error) throw error;
  exigirLinhas(data, 1, "Esta versão já foi publicada ou não pode ser publicada.");
}

export async function excluirRascunho(sb: SupabaseClient, versaoId: string): Promise<void> {
  const { data, error } = await sb
    .from("questionario_versoes")
    .delete()
    .eq("id", versaoId)
    .eq("publicada", false)
    .select("id");
  if (error) throw error;
  exigirLinhas(data, 1, "Não foi possível excluir: a versão não é um rascunho ou você não tem permissão.");
}

export async function excluirQuestionario(sb: SupabaseClient, id: string): Promise<void> {
  const { data: versoes, error: erroVersoes } = await sb
    .from("questionario_versoes")
    .select("publicada")
    .eq("questionario_id", id);
  if (erroVersoes) throw erroVersoes;
  if ((versoes ?? []).some((v) => v.publicada)) {
    throw new ErroEdicao("Este questionário tem versão publicada e não pode ser excluído.");
  }
  const { data, error } = await sb.from("questionarios").delete().eq("id", id).select("id");
  if (error) throw error;
  exigirLinhas(data, 1, "Não foi possível excluir o questionário.");
}

export async function renomearQuestionario(
  sb: SupabaseClient,
  id: string,
  dados: { nome: string; descricao?: string },
): Promise<void> {
  const nome = nomeValido(dados.nome);
  const { data, error } = await sb
    .from("questionarios")
    .update({ nome, descricao: dados.descricao?.trim() || null })
    .eq("id", id)
    .select("id");
  if (error) throw error;
  exigirLinhas(data, 1, "Não foi possível renomear o questionário.");
}

// O administrador liga ou desliga o uso do questionário no campo (só o administrador altera, pela RLS).
export async function definirEmCampo(sb: SupabaseClient, questionarioId: string, valor: boolean): Promise<void> {
  const { data, error } = await sb
    .from("questionarios")
    .update({ em_campo: valor })
    .eq("id", questionarioId)
    .select("id");
  if (error) throw error;
  exigirLinhas(data, 1, "Não foi possível alterar o uso no campo.");
}
