import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPerfilAtual } from "@/lib/perfil";
import { dataBr } from "@/lib/datas";
import { CarregarModelo } from "./carregar-modelo";

type Versao = {
  id: string;
  numero: number;
  publicada: boolean;
  publicada_em: string | null;
  criado_em: string;
};
type Linha = {
  id: string;
  nome: string;
  descricao: string | null;
  versoes: Versao[];
};

export default async function PaginaQuestionarios() {
  const perfil = await getPerfilAtual();
  if (perfil?.papel !== "admin") redirect("/");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("questionarios")
    .select(
      "id, nome, descricao, versoes:questionario_versoes(id, numero, publicada, publicada_em, criado_em)",
    )
    .order("criado_em");

  const questionarios = (data ?? []) as unknown as Linha[];

  return (
    <>
      <h1 className="text-3xl font-bold">Questionários</h1>
      <p className="mt-2 text-lg text-ink-soft">
        Cada questionário tem versões. Uma versão publicada não muda mais, o que
        protege as respostas já coletadas.
      </p>

      {error ? (
        <p
          role="alert"
          className="mt-6 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger"
        >
          Não foi possível carregar os questionários. Confira se o SQL da Etapa 3
          foi executado no Supabase.
        </p>
      ) : questionarios.length === 0 ? (
        <CarregarModelo />
      ) : (
        <ul className="mt-6 flex flex-col gap-4">
          {questionarios.map((q) => (
            <li key={q.id} className="rounded-2xl border border-line bg-white p-5">
              <h2 className="text-xl font-semibold">{q.nome}</h2>
              <ul className="mt-3 flex flex-col gap-2">
                {[...q.versoes]
                  .sort((a, b) => b.numero - a.numero)
                  .map((v) => (
                    <li
                      key={v.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line px-4 py-3"
                    >
                      <span className="text-lg">
                        Versão {v.numero} ·{" "}
                        {v.publicada
                          ? `publicada em ${dataBr(v.publicada_em ?? v.criado_em)}`
                          : "rascunho"}
                      </span>
                      <Link
                        href={`/questionarios/${v.id}/testar`}
                        className="flex min-h-12 items-center rounded-xl bg-brand-700 px-5 text-base font-semibold text-white hover:bg-brand-800"
                      >
                        Abrir para teste
                      </Link>
                    </li>
                  ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
