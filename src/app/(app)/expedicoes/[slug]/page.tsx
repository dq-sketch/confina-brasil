import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPerfilAtual } from "@/lib/perfil";
import { marcaComSlug, slugsDasExpedicoes } from "@/lib/expedicoes";
import { AtalhoEmBreve, FaixaExpedicao } from "@/components/expedicoes";

type Edicao = { ano: number; nome: string; ativa: boolean };
type Questionario = { id: string; nome: string };

const ATALHOS = ["Propriedades", "Visitas", "Coletar", "Dados", "Análises"];

export default async function PaginaExpedicao({
  params,
}: PageProps<"/expedicoes/[slug]">) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: todas, error: erroExpedicoes } = await supabase
    .from("expedicoes")
    .select("id, nome")
    .eq("ativa", true);

  const aviso = (
    <p
      role="alert"
      className="mt-6 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger"
    >
      Não foi possível carregar a expedição. Confira se o SQL da Etapa 1 (0005)
      foi executado no Supabase.
    </p>
  );
  if (erroExpedicoes) return aviso;

  // Mesma regra de endereços da lista (inclui expedições com nomes parecidos).
  const slugs = slugsDasExpedicoes(todas ?? []);
  const expedicao = (todas ?? []).find((e) => slugs.get(e.id) === slug);
  if (!expedicao) notFound();

  const marca = marcaComSlug(expedicao.nome, slug);
  const perfil = await getPerfilAtual();
  const admin = perfil?.papel === "admin";

  const [edicoesResp, questionariosResp] = await Promise.all([
    supabase
      .from("edicoes")
      .select("id, ano, nome, ativa")
      .eq("expedicao_id", expedicao.id)
      .order("ano", { ascending: false }),
    supabase
      .from("questionarios")
      .select("id, nome")
      .eq("expedicao_id", expedicao.id)
      .order("nome"),
  ]);
  if (edicoesResp.error || questionariosResp.error) return aviso;

  const edicoes = (edicoesResp.data ?? []) as (Edicao & { id: string })[];
  const questionarios = (questionariosResp.data ?? []) as Questionario[];

  let visitas = 0;
  if (edicoes.length > 0) {
    const { count, error } = await supabase
      .from("visitas")
      .select("id", { count: "exact", head: true })
      .in(
        "edicao_id",
        edicoes.map((e) => e.id),
      );
    if (error) return aviso;
    visitas = count ?? 0;
  }

  const edicaoAtual = edicoes.find((e) => e.ativa)?.ano ?? null;

  return (
    <div data-expedicao={marca.slug} className="flex flex-col gap-6">
      <FaixaExpedicao marca={marca} edicaoAtual={edicaoAtual} />

      <section className="rounded-2xl border border-line bg-white p-6">
        <h2 className="text-xl font-semibold">Edições</h2>
        {edicoes.length === 0 ? (
          <p className="mt-2 text-lg text-ink-soft">Nenhuma edição ainda.</p>
        ) : (
          <ul className="mt-4 flex flex-wrap gap-3">
            {edicoes.map((e) => (
              <li
                key={e.id}
                className="rounded-full bg-exp-suave px-4 py-2 text-base font-semibold text-exp-forte"
              >
                {e.ano}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-lg text-ink-soft">
          Visitas registradas: <strong className="text-ink">{visitas}</strong>
        </p>
      </section>

      <section className="rounded-2xl border border-line bg-white p-6">
        <h2 className="text-xl font-semibold">Questionários</h2>
        {questionarios.length === 0 ? (
          <p className="mt-2 text-lg text-ink-soft">
            Nenhum questionário ligado a esta expedição ainda.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {questionarios.map((q) => (
              <li key={q.id} className="text-lg">
                {q.nome}
              </li>
            ))}
          </ul>
        )}
        {admin && (
          <Link
            href="/questionarios"
            className="mt-4 flex min-h-14 w-fit items-center rounded-xl border border-line bg-white px-6 text-lg font-semibold hover:border-brand-600"
          >
            Gerenciar questionários
          </Link>
        )}
      </section>

      <section>
        <h2 className="text-xl font-semibold">Em construção</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {ATALHOS.map((t) =>
            t === "Coletar" ? (
              <Link
                key={t}
                href="/campo"
                className="flex min-h-14 items-center rounded-xl border border-line bg-white px-5 py-3 text-lg font-semibold hover:border-brand-600"
              >
                Coletar
              </Link>
            ) : (
              <AtalhoEmBreve key={t} titulo={t} />
            ),
          )}
        </div>
      </section>
    </div>
  );
}
