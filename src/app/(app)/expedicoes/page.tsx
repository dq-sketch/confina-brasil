import { createClient } from "@/lib/supabase/server";
import { marcaComSlug, slugsDasExpedicoes, textoEdicoes } from "@/lib/expedicoes";
import { CartaoExpedicao } from "@/components/expedicoes";

type Linha = { id: string; nome: string; edicoes: { ano: number }[] };

export default async function PaginaExpedicoes() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("expedicoes")
    .select("id, nome, ordem, ativa, edicoes(ano)")
    .eq("ativa", true)
    .order("ordem");

  const expedicoes = (data ?? []) as Linha[];
  const slugs = slugsDasExpedicoes(expedicoes);

  return (
    <>
      <h1 className="text-3xl font-bold">Expedições</h1>
      <p className="mt-2 text-lg text-ink-soft">
        Cada expedição tem suas edições (os anos), questionários e visitas.
      </p>

      {error ? (
        <p
          role="alert"
          className="mt-6 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger"
        >
          Não foi possível carregar as expedições. Confira se o SQL da Etapa 1
          (0005) foi executado no Supabase.
        </p>
      ) : expedicoes.length === 0 ? (
        <p className="mt-6 text-lg text-ink-soft">Nenhuma expedição cadastrada.</p>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {expedicoes.map((e) => (
            <CartaoExpedicao
              key={e.id}
              marca={marcaComSlug(e.nome, slugs.get(e.id) ?? "")}
              resumo={textoEdicoes(e.edicoes.map((x) => x.ano))}
            />
          ))}
        </div>
      )}
    </>
  );
}
