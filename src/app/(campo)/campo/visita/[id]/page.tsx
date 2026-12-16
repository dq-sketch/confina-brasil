import { notFound, redirect } from "next/navigation";
import { getPerfilAtual } from "@/lib/perfil";
import { createClient } from "@/lib/supabase/server";
import { buscarFichas, buscarQuestionariosDaVisita } from "@/lib/campo/repositorio";
import { itensDaVisita } from "@/lib/campo/regras";
import { Painel } from "./painel";

type VisitaCompleta = {
  id: string;
  status: "em_andamento" | "concluida";
  data_visita: string | null;
  ano: number;
  modalidade: "presencial" | "remoto";
  tecnico_id: string | null;
  propriedade: { codigo: number; nome: string; cidade: string | null; uf: string | null } | null;
  edicao: { nome: string; expedicao_id: string } | null;
};

export default async function PaginaDaVisita({ params }: PageProps<"/campo/visita/[id]">) {
  const { id } = await params;
  const perfil = await getPerfilAtual();
  if (!perfil) redirect("/login");

  const supabase = await createClient();
  const { data } = await supabase
    .from("visitas")
    .select(
      "id, status, data_visita, ano, modalidade, tecnico_id, propriedade:propriedades(codigo, nome, cidade, uf), edicao:edicoes(nome, expedicao_id)",
    )
    .eq("id", id)
    .maybeSingle();
  const visita = data as unknown as VisitaCompleta | null;
  // Só o dono (ou o administrador) abre a visita.
  if (!visita || (visita.tecnico_id !== perfil.id && perfil.papel !== "admin")) notFound();

  let itens: ReturnType<typeof itensDaVisita> = [];
  try {
    const [questionarios, fichas] = await Promise.all([
      visita.edicao ? buscarQuestionariosDaVisita(supabase, visita.edicao.expedicao_id) : Promise.resolve([]),
      buscarFichas(supabase, id),
    ]);
    itens = itensDaVisita(questionarios, fichas);
  } catch {
    return (
      <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
        Não foi possível carregar a visita. Verifique a conexão e recarregue a página.
      </p>
    );
  }

  return (
    <Painel
      visitaId={visita.id}
      tecnicoId={visita.tecnico_id ?? perfil.id}
      concluida={visita.status === "concluida"}
      fazenda={visita.propriedade}
      edicaoNome={visita.edicao?.nome ?? `Visita de ${visita.ano}`}
      data={visita.data_visita}
      modalidade={visita.modalidade}
      itens={itens.map((i) => ({ questionarioId: i.questionarioId, nome: i.nome, versaoId: i.versaoId, status: i.status }))}
    />
  );
}
