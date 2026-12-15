import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPerfilAtual } from "@/lib/perfil";
import type { Questionario } from "@/lib/questionario/tipos";
import { Editor } from "./editor";

export default async function EditarVersao({
  params,
}: PageProps<"/questionarios/[versaoId]/editar">) {
  const perfil = await getPerfilAtual();
  if (perfil?.papel !== "admin") redirect("/");

  const { versaoId } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("questionario_versoes")
    .select("numero, definicao, publicada, questionario:questionarios(nome)")
    .eq("id", versaoId)
    .maybeSingle();

  if (!data) notFound();
  // Versão publicada não pode ser editada: a tela de teste é a leitura dela.
  if (data.publicada) redirect(`/questionarios/${versaoId}/testar`);

  const questionario = data.questionario as unknown as { nome: string } | null;

  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">
        {questionario?.nome}{" "}
        <span className="text-brand-700">· versão {data.numero} (rascunho)</span>
      </h1>
      <Editor versaoId={versaoId} inicial={data.definicao as Questionario} />
    </>
  );
}
