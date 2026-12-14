import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getPerfilAtual } from "@/lib/perfil";
import { ListaPropriedades, type LinhaPropriedade } from "./lista";

export default async function PaginaPropriedades() {
  const supabase = await createClient();
  const perfil = await getPerfilAtual();

  const { data, error } = await supabase
    .from("propriedades")
    .select("*, criador:perfis!criado_por(nome)")
    .order("codigo", { ascending: false });

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Propriedades</h1>
        <Link
          href="/propriedades/nova"
          className="flex min-h-14 items-center rounded-xl bg-brand-700 px-6 text-lg font-semibold text-white hover:bg-brand-800"
        >
          Nova propriedade
        </Link>
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-6 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger"
        >
          Não foi possível carregar as propriedades. Verifique a conexão e
          recarregue a página.
        </p>
      ) : (
        <ListaPropriedades
          propriedades={(data ?? []) as unknown as LinhaPropriedade[]}
          admin={perfil?.papel === "admin"}
        />
      )}
    </>
  );
}
