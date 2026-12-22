import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPerfilAtual } from "@/lib/perfil";
import type { Propriedade } from "@/lib/tipos";
import { dataBrDeDia } from "@/lib/datas";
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

  const { data: dadosVisitas, error: erroVisitas } = await supabase
    .from("visitas")
    .select(
      "id, ano, modalidade, status, origem, data_visita, edicao:edicoes(nome), tecnico:perfis!tecnico_id(nome), fichas:respostas_visita(id)",
    )
    .eq("propriedade_id", id)
    .order("ano", { ascending: false });
  const visitas = (dadosVisitas ?? []) as unknown as {
    id: string;
    ano: number;
    modalidade: "presencial" | "remoto";
    status: "em_andamento" | "concluida";
    origem: "historica" | "campo";
    data_visita: string | null;
    edicao: { nome: string } | null;
    tecnico: { nome: string } | null;
    fichas: { id: string }[];
  }[];

  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">
        <span className="text-brand-700">#{propriedade.codigo}</span>{" "}
        {propriedade.nome}
      </h1>
      <FormularioPropriedade propriedade={propriedade} podeEditar={podeEditar} />

      <section className="mt-8 rounded-2xl border border-line bg-white p-5">
        <h2 className="text-xl font-semibold">Visitas</h2>
        {erroVisitas ? (
          <p role="alert" className="mt-3 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
            Não foi possível carregar as visitas desta fazenda.
          </p>
        ) : visitas.length === 0 ? (
          <p className="mt-2 text-lg text-ink-soft">Nenhuma visita registrada.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {visitas.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-line px-4 py-3">
                <span className="min-w-40 text-lg font-semibold">{v.edicao?.nome ?? `Expedição a confirmar · ${v.ano}`}</span>
                <span className="text-base text-ink-soft">
                  {v.modalidade === "remoto" ? "Remota" : "Presencial"} ·{" "}
                  {v.status === "concluida" ? "Concluída" : "Em andamento"}
                  {v.data_visita ? ` · ${dataBrDeDia(v.data_visita)}` : ""}
                  {v.tecnico?.nome ? ` · ${v.tecnico.nome}` : ""}
                </span>
                {v.fichas.length > 0 && (
                  <span className="rounded-full border border-line bg-surface px-3 py-1 text-sm font-semibold">
                    respondida na plataforma
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
