// Acesso ao banco para a área de campo. Roda no navegador do técnico, com o cliente do Supabase
// passado por parâmetro. A segurança de verdade vem do banco (RLS e funções do 0007); aqui
// garantimos que a tela nunca diga "feito" quando o banco não fez (o Supabase devolve 0 linhas,
// sem erro, quando a regra de acesso filtra a linha).
import type { SupabaseClient } from "@supabase/supabase-js";
import { hojeBr } from "../datas.ts";
import type { Respostas } from "../questionario/tipos.ts";
import { edicaoDoCampo, type Ficha, type QuestionarioDoCampo, type VisitaDaFazenda } from "./regras.ts";
import type { DadosFazendaNova } from "./fazendaNova.ts";

const NAO_SALVOU = "Não foi possível salvar: a visita não está mais em andamento ou não é sua.";

type ErroBanco = { message: string; code?: string };

// Mensagem em português para o usuário: regra de acesso negada vira o aviso padrão; o resto mantém a do banco.
const SEM_CONEXAO = "Sem conexão com a internet. Tente de novo.";

function falha(e: ErroBanco): Error {
  if (e.code === "42501") return new Error(NAO_SALVOU);
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(e.message)) return new Error(SEM_CONEXAO);
  return new Error(e.message);
}

function exigirUma(data: unknown[] | null): void {
  if (!data || data.length < 1) throw new Error(NAO_SALVOU);
}

// Expedições com edição de campo e ao menos um questionário em campo com versão publicada.
export async function buscarExpedicoesDoCampo(
  sb: SupabaseClient,
): Promise<{ id: string; nome: string; edicaoId: string; ano: number }[]> {
  const { data, error } = await sb
    .from("expedicoes")
    .select("id, nome, ordem, edicoes(id, ano, ativa), questionarios(id, em_campo, versoes:questionario_versoes(id, publicada))")
    .eq("ativa", true)
    .order("ordem");
  if (error) throw falha(error);
  type Linha = {
    id: string;
    nome: string;
    edicoes: { id: string; ano: number; ativa: boolean }[];
    questionarios: { em_campo: boolean; versoes: { publicada: boolean }[] }[];
  };
  const resultado: { id: string; nome: string; edicaoId: string; ano: number }[] = [];
  for (const x of (data ?? []) as unknown as Linha[]) {
    const edicao = edicaoDoCampo(x.edicoes ?? []);
    const temQuestionario = (x.questionarios ?? []).some((q) => q.em_campo && (q.versoes ?? []).some((v) => v.publicada));
    if (edicao && temQuestionario) resultado.push({ id: x.id, nome: x.nome, edicaoId: edicao.id, ano: edicao.ano });
  }
  return resultado;
}

export type Fazenda = {
  id: string;
  codigo: number;
  nome: string;
  cidade: string | null;
  uf: string | null;
  responsavel: string | null;
};

// Todas as fazendas, em páginas de 1000 (o servidor limita cada resposta e o cadastro já passa disso).
export async function buscarFazendas(sb: SupabaseClient): Promise<Fazenda[]> {
  const PAGINA = 1000;
  const todas: Fazenda[] = [];
  for (let inicio = 0; ; inicio += PAGINA) {
    const { data, error } = await sb
      .from("propriedades")
      .select("id, codigo, nome, cidade, uf, responsavel")
      .order("codigo")
      .range(inicio, inicio + PAGINA - 1);
    if (error) throw falha(error);
    const pagina = (data ?? []) as Fazenda[];
    todas.push(...pagina);
    if (pagina.length < PAGINA) return todas;
  }
}

export async function buscarVisitasDaFazenda(sb: SupabaseClient, propriedadeId: string): Promise<VisitaDaFazenda[]> {
  const { data, error } = await sb
    .from("visitas")
    .select("id, edicao_id, origem, status, tecnico_id, tecnico:perfis!tecnico_id(nome)")
    .eq("propriedade_id", propriedadeId);
  if (error) throw falha(error);
  type Linha = Omit<VisitaDaFazenda, "tecnico_nome"> & { tecnico: { nome: string } | null };
  return ((data ?? []) as unknown as Linha[]).map(({ tecnico, ...v }) => ({ ...v, tecnico_nome: tecnico?.nome || null }));
}

// A visita nasce com o id do cliente: repetir o envio não cria outra.
export async function iniciarVisita(
  sb: SupabaseClient,
  a: { id: string; propriedadeId: string; edicaoId: string; modalidade: "presencial" | "remoto"; tecnicoId: string },
): Promise<void> {
  const { error } = await sb.from("visitas").upsert(
    {
      id: a.id,
      propriedade_id: a.propriedadeId,
      edicao_id: a.edicaoId,
      modalidade: a.modalidade,
      origem: "campo",
      status: "em_andamento",
      tecnico_id: a.tecnicoId,
      data_visita: hojeBr(),
    },
    { onConflict: "id", ignoreDuplicates: true },
  );
  if (error) throw falha(error);
}

export async function retomarVisita(sb: SupabaseClient, visitaId: string): Promise<void> {
  const { error } = await sb.rpc("retomar_visita_historica", { p_visita: visitaId });
  if (error) throw falha(error);
}

export async function cadastrarFazendaNova(
  sb: SupabaseClient,
  a: { id: string; contatoId: string } & DadosFazendaNova,
): Promise<number> {
  const { data, error } = await sb.rpc("cadastrar_propriedade_de_campo", {
    p_id: a.id,
    p_contato_id: a.contatoId,
    p_nome: a.nome,
    p_cidade: a.cidade,
    p_uf: a.uf,
    p_contato_nome: a.contatoNome,
    p_contato_celular: a.contatoCelular,
  });
  if (error) throw falha(error);
  return Number(data);
}

export async function buscarQuestionariosDaVisita(sb: SupabaseClient, expedicaoId: string): Promise<QuestionarioDoCampo[]> {
  const { data, error } = await sb
    .from("questionarios")
    .select("id, nome, em_campo, versoes:questionario_versoes(id, numero, publicada)")
    .eq("expedicao_id", expedicaoId)
    .order("criado_em");
  if (error) throw falha(error);
  return (data ?? []) as unknown as QuestionarioDoCampo[];
}

export async function buscarFichas(sb: SupabaseClient, visitaId: string): Promise<Ficha[]> {
  const { data, error } = await sb.from("respostas_visita").select("id, versao_id, status, respostas").eq("visita_id", visitaId);
  if (error) throw falha(error);
  return (data ?? []) as Ficha[];
}

// A ficha nasce com o id do cliente: repetir o envio não cria outra. Se já existe uma ficha para esta visita e
// versão com OUTRO id (a tela foi aberta duas vezes, em dois aparelhos ou depois de uma queda), usa a existente.
// Devolve o id que vale.
export async function criarFicha(
  sb: SupabaseClient,
  a: { id: string; visitaId: string; versaoId: string; respostas: Respostas },
): Promise<string> {
  const { error } = await sb
    .from("respostas_visita")
    .upsert({ id: a.id, visita_id: a.visitaId, versao_id: a.versaoId, respostas: a.respostas }, { onConflict: "id", ignoreDuplicates: true });
  if (!error) return a.id;
  if (error.code !== "23505") throw falha(error);
  const { data, error: erroBusca } = await sb
    .from("respostas_visita")
    .select("id")
    .eq("visita_id", a.visitaId)
    .eq("versao_id", a.versaoId)
    .maybeSingle();
  if (erroBusca) throw falha(erroBusca);
  const existente = (data as { id: string } | null)?.id;
  if (!existente) throw falha(error);
  return existente;
}

async function mudarFicha(sb: SupabaseClient, id: string, campos: Record<string, unknown>): Promise<void> {
  const { data, error } = await sb.from("respostas_visita").update(campos).eq("id", id).select("id");
  if (error) throw falha(error);
  exigirUma(data);
}

export const salvarFicha = (sb: SupabaseClient, id: string, respostas: Respostas) => mudarFicha(sb, id, { respostas });
export const concluirFicha = (sb: SupabaseClient, id: string) => mudarFicha(sb, id, { status: "concluida" });
export const reabrirFicha = (sb: SupabaseClient, id: string) => mudarFicha(sb, id, { status: "em_andamento" });

// Repetir depois de uma resposta perdida não pode virar erro: se a visita já está concluída e é do mesmo técnico, é sucesso.
export async function concluirVisita(sb: SupabaseClient, visitaId: string, tecnicoId: string): Promise<void> {
  const { data, error } = await sb.from("visitas").update({ status: "concluida" }).eq("id", visitaId).select("id");
  if (error) throw falha(error);
  if (data && data.length >= 1) return;
  const { data: atual } = await sb.from("visitas").select("id, status, tecnico_id").eq("id", visitaId).maybeSingle();
  const v = atual as { status: string; tecnico_id: string | null } | null;
  if (v && v.status === "concluida" && v.tecnico_id === tecnicoId) return;
  throw new Error(NAO_SALVOU);
}
