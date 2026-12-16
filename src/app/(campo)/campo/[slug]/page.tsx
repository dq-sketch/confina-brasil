import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getPerfilAtual } from "@/lib/perfil";
import { createClient } from "@/lib/supabase/server";
import { buscarExpedicoesDoCampo, buscarFazendas } from "@/lib/campo/repositorio";
import { marcaComSlug, slugsDasExpedicoes } from "@/lib/expedicoes";
import { Escolher } from "./escolher";

export default async function EscolherFazenda({ params }: PageProps<"/campo/[slug]">) {
  const { slug } = await params;
  const perfil = await getPerfilAtual();
  if (!perfil) redirect("/login");

  const supabase = await createClient();
  let expedicoes: Awaited<ReturnType<typeof buscarExpedicoesDoCampo>>;
  try {
    expedicoes = await buscarExpedicoesDoCampo(supabase);
  } catch {
    return (
      <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
        Não foi possível carregar a coleta. Verifique a conexão e recarregue a página.
      </p>
    );
  }
  const slugs = slugsDasExpedicoes(expedicoes);
  const expedicao = expedicoes.find((e) => slugs.get(e.id) === slug);
  if (!expedicao) notFound();

  let fazendas: Awaited<ReturnType<typeof buscarFazendas>> = [];
  let falhou = false;
  try {
    fazendas = await buscarFazendas(supabase);
  } catch {
    falhou = true;
  }
  const marca = marcaComSlug(expedicao.nome, slug);

  return (
    <div data-expedicao={marca.slug}>
      <Link href="/campo" className="flex min-h-12 w-fit items-center text-base font-medium text-ink-soft hover:text-ink">
        ← Voltar
      </Link>
      <h1 className="mt-2 text-3xl font-bold">{marca.rotulo}</h1>
      <p className="mt-2 text-lg text-ink-soft">
        Edição {expedicao.ano}. Escolha a fazenda da visita ou cadastre uma fazenda nova.
      </p>
      {falhou ? (
        <p role="alert" className="mt-6 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
          Não foi possível carregar as fazendas. Verifique a conexão e recarregue a página.
        </p>
      ) : (
        <Escolher
          expedicaoNome={marca.rotulo}
          edicaoId={expedicao.edicaoId}
          ano={expedicao.ano}
          tecnicoId={perfil.id}
          fazendas={fazendas}
        />
      )}
    </div>
  );
}
