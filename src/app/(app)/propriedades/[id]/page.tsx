import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPerfilAtual } from "@/lib/perfil";
import type { Propriedade } from "@/lib/tipos";
import { FormularioPropriedade } from "../formulario";

export default async function PaginaPropriedade({
  params,
}: PageProps<"/propriedades/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const perfil = await getPerfilAtual();

  const { data } = await supabase
    .from("propriedades")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!data) notFound();
  const propriedade = data as Propriedade;
  const podeEditar =
    perfil?.papel === "admin" || propriedade.criado_por === perfil?.id;

  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">
        <span className="text-brand-700">#{propriedade.codigo}</span>{" "}
        {propriedade.nome}
      </h1>
      <FormularioPropriedade propriedade={propriedade} podeEditar={podeEditar} />
    </>
  );
}
