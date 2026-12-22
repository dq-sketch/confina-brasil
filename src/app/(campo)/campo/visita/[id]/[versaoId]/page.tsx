import { notFound, redirect } from "next/navigation";
import { getPerfilAtual } from "@/lib/perfil";
import { createClient } from "@/lib/supabase/server";
import { preencherCabecalho } from "@/lib/campo/cabecalho";
import { hojeBr } from "@/lib/datas";
import type { Questionario, Respostas } from "@/lib/questionario/tipos";
import { Ficha } from "./ficha";

type Visita = {
  id: string;
  status: "em_andamento" | "concluida";
  tecnico_id: string | null;
  propriedade: {
    nome: string;
    cidade: string | null;
    uf: string | null;
    telefone: string | null;
    celular: string | null;
    email: string | null;
    responsavel: string | null;
  } | null;
  propriedade_id: string;
  edicao: { expedicao_id: string } | null;
};

export default async function PreencherQuestionario({
  params,
}: PageProps<"/campo/visita/[id]/[versaoId]">) {
  const { id, versaoId } = await params;
  const perfil = await getPerfilAtual();
  if (!perfil) redirect("/login");
  const supabase = await createClient();

  const { data: dv } = await supabase
    .from("visitas")
    .select(
      "id, status, tecnico_id, propriedade_id, propriedade:propriedades(nome, cidade, uf, telefone, celular, email, responsavel), edicao:edicoes(expedicao_id)",
    )
    .eq("id", id)
    .maybeSingle();
  const visita = dv as unknown as Visita | null;
  if (!visita || (visita.tecnico_id !== perfil.id && perfil.papel !== "admin")) notFound();

  const { data: dver } = await supabase
    .from("questionario_versoes")
    .select("numero, definicao, publicada, questionario:questionarios(nome, expedicao_id)")
    .eq("id", versaoId)
    .maybeSingle();
  const versao = dver as unknown as {
    numero: number;
    definicao: Questionario;
    publicada: boolean;
    questionario: { nome: string; expedicao_id: string | null } | null;
  } | null;
  if (!versao || !visita.edicao || versao.questionario?.expedicao_id !== visita.edicao.expedicao_id) notFound();

  const { data: df } = await supabase
    .from("respostas_visita")
    .select("id, status, respostas")
    .eq("visita_id", id)
    .eq("versao_id", versaoId)
    .maybeSingle();
  const ficha = df as { id: string; status: "em_andamento" | "concluida"; respostas: Respostas } | null;
  // Só uma versão publicada pode começar a ser respondida; uma ficha já iniciada continua na sua versão.
  if (!ficha && !versao.publicada) notFound();

  let respostasIniciais: Respostas = ficha?.respostas ?? {};
  if (!ficha && visita.propriedade) {
    const { data: dc } = await supabase
      .from("propriedade_contatos")
      .select("contato:contatos(nome, cargo, sexo, idade, escolaridade)")
      .eq("propriedade_id", visita.propriedade_id)
      .eq("ordem", 1)
      .maybeSingle();
    const contato = (dc as unknown as { contato: { nome: string; cargo: string | null; sexo: string | null; idade: number | null; escolaridade: string | null } | null } | null)?.contato ?? null;
    respostasIniciais = preencherCabecalho(versao.definicao, {
      propriedade: visita.propriedade,
      contato,
      tecnicoNome: perfil.nome || perfil.email || "",
      hoje: hojeBr(),
    });
  }

  return (
    <Ficha
      visitaId={id}
      versaoId={versaoId}
      titulo={`${versao.questionario?.nome ?? "Questionário"} · versão ${versao.numero}`}
      definicao={versao.definicao}
      fichaInicial={ficha ? { id: ficha.id, status: ficha.status } : null}
      respostasIniciais={respostasIniciais}
      bloqueada={visita.status === "concluida" && perfil.papel !== "admin"}
    />
  );
}
