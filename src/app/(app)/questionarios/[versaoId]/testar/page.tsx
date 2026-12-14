import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPerfilAtual } from "@/lib/perfil";
import type { Questionario } from "@/lib/questionario/tipos";
import { Preenchimento } from "@/components/questionario/preenchimento";

export default async function TestarQuestionario({
  params,
}: PageProps<"/questionarios/[versaoId]/testar">) {
  const perfil = await getPerfilAtual();
  if (perfil?.papel !== "admin") redirect("/");

  const { versaoId } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("questionario_versoes")
    .select("numero, definicao, questionario:questionarios(nome)")
    .eq("id", versaoId)
    .maybeSingle();

  if (!data) notFound();
  const questionario = data.questionario as unknown as { nome: string } | null;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-base text-ink-soft">Modo de teste — nada é gravado</p>
          <h1 className="text-2xl font-bold">
            {questionario?.nome} · versão {data.numero}
          </h1>
        </div>
        <Link
          href="/questionarios"
          className="flex min-h-12 items-center rounded-xl border border-line bg-white px-5 text-base font-medium hover:border-brand-600"
        >
          Voltar
        </Link>
      </div>
      <Preenchimento definicao={data.definicao as Questionario} />
    </>
  );
}
