import Link from "next/link";
import { getPerfilAtual } from "@/lib/perfil";
import { createClient } from "@/lib/supabase/server";
import { buscarExpedicoesDoCampo } from "@/lib/campo/repositorio";
import { marcaComSlug, slugsDasExpedicoes } from "@/lib/expedicoes";
import { CartaoExpedicao } from "@/components/expedicoes";

type VisitaEmAndamento = {
  id: string;
  ano: number;
  edicao: { nome: string } | null;
  propriedade: { codigo: number; nome: string } | null;
};

export default async function InicioDoCampo() {
  const perfil = await getPerfilAtual();
  const supabase = await createClient();

  let expedicoes: Awaited<ReturnType<typeof buscarExpedicoesDoCampo>> = [];
  let falhou = false;
  try {
    expedicoes = await buscarExpedicoesDoCampo(supabase);
  } catch {
    falhou = true;
  }
  const slugs = slugsDasExpedicoes(expedicoes);

  const { data: dadosVisitas, error: erroVisitas } = perfil
    ? await supabase
        .from("visitas")
        .select("id, ano, edicao:edicoes(nome), propriedade:propriedades(codigo, nome)")
        .eq("tecnico_id", perfil.id)
        .eq("status", "em_andamento")
        .order("atualizado_em", { ascending: false })
    : { data: [], error: null };
  const visitas = (dadosVisitas ?? []) as unknown as VisitaEmAndamento[];

  return (
    <>
      <h1 className="text-3xl font-bold">Coletar visita</h1>
      <p className="mt-2 text-lg text-ink-soft">Escolha a expedição para começar uma visita.</p>

      {falhou || erroVisitas ? (
        <p role="alert" className="mt-6 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
          Não foi possível carregar a coleta. Verifique a conexão e recarregue a página. Se continuar, confira se o SQL
          da Etapa 3 (0007) foi executado no Supabase.
        </p>
      ) : (
        <>
          {expedicoes.length === 0 ? (
            <section className="mt-6 rounded-2xl border border-line bg-white p-6">
              <p className="text-lg">
                Nenhuma expedição está pronta para coleta. Peça ao administrador para marcar um questionário como
                “Usar no campo”.
              </p>
            </section>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {expedicoes.map((e) => {
                const slug = slugs.get(e.id) ?? "";
                return (
                  <CartaoExpedicao
                    key={e.id}
                    marca={marcaComSlug(e.nome, slug)}
                    resumo={`Edição ${e.ano}`}
                    href={`/campo/${slug}`}
                  />
                );
              })}
            </div>
          )}

          {visitas.length > 0 && (
            <section className="mt-10">
              <h2 className="text-xl font-semibold">Minhas visitas em andamento</h2>
              <ul className="mt-4 flex flex-col gap-3">
                {visitas.map((v) => (
                  <li key={v.id}>
                    <Link
                      href={`/campo/visita/${v.id}`}
                      className="flex min-h-14 flex-col justify-center rounded-2xl border border-line bg-white px-5 py-3 hover:border-brand-600"
                    >
                      <span className="text-lg font-semibold">
                        {v.propriedade ? `#${v.propriedade.codigo} ${v.propriedade.nome}` : "Fazenda"}
                      </span>
                      <span className="text-base text-ink-soft">
                        {v.edicao?.nome ?? `Visita de ${v.ano}`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </>
  );
}
