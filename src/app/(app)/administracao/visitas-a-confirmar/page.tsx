import { redirect } from "next/navigation";
import { getPerfilAtual } from "@/lib/perfil";
import { createClient } from "@/lib/supabase/server";
import { ListaVisitas, type VisitaPendente } from "./lista";

type Linha = {
  id: string;
  ano: number;
  modalidade: string;
  propriedade: { codigo: number; nome: string; cidade: string | null; uf: string | null } | null;
};

export default async function PaginaVisitasAConfirmar() {
  const perfil = await getPerfilAtual();
  if (perfil?.papel !== "admin") redirect("/");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("visitas")
    .select("id, ano, modalidade, propriedade:propriedades(codigo, nome, cidade, uf)")
    .eq("expedicao_a_confirmar", true)
    .is("edicao_id", null);

  const visitas: VisitaPendente[] = ((data ?? []) as unknown as Linha[])
    .filter((v) => v.propriedade)
    .map((v) => ({
      id: v.id,
      ano: v.ano,
      modalidade: v.modalidade,
      codigo: v.propriedade!.codigo,
      nome: v.propriedade!.nome,
      local: [v.propriedade!.cidade, v.propriedade!.uf].filter(Boolean).join("/"),
    }))
    .sort((a, b) => a.codigo - b.codigo || a.ano - b.ano);

  return (
    <>
      <h1 className="text-3xl font-bold">Visitas a confirmar</h1>
      <p className="mt-2 text-lg text-ink-soft">
        Estas fazendas foram visitadas pelas duas expedições; diga de qual foi cada visita. Se foi das duas,
        escolha “Ambas”.
      </p>

      {error ? (
        <p role="alert" className="mt-6 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
          Não foi possível carregar as visitas. Confira se o SQL 0006 foi executado no Supabase.
        </p>
      ) : visitas.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-line bg-white p-5 text-lg">Nada a confirmar.</p>
      ) : (
        <ListaVisitas visitas={visitas} />
      )}
    </>
  );
}
