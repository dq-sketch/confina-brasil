import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPerfilAtual } from "@/lib/perfil";
import { dataBr } from "@/lib/datas";
import { CarregarModelo } from "./carregar-modelo";
import { NovoQuestionario } from "./novo-questionario";
import { AcoesVersao } from "./acoes-versao";
import { AcoesQuestionario } from "./acoes-questionario";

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
        Cada questionário tem versões. Uma versão publicada não muda mais e não pode ser
        excluída, o que protege as respostas já coletadas. Para mudar algo, crie uma nova
        versão (rascunho), edite e publique.
      </p>

      {error ? (
        <p
          role="alert"
          className="mt-6 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger"
        >
          Não foi possível carregar os questionários. Confira se o SQL da Etapa 3
          foi executado no Supabase.
        </p>
      ) : (
        <>
          <NovoQuestionario
            existentes={questionarios.map((q) => ({ id: q.id, nome: q.nome }))}
          />

          {questionarios.length === 0 ? (
            <CarregarModelo />
          ) : (
            <ul className="mt-6 flex flex-col gap-4">
              {questionarios.map((q) => {
                const haRascunho = q.versoes.some((v) => !v.publicada);
                const publicadas = q.versoes.filter((v) => v.publicada);
                const ultimaPublicada = Math.max(0, ...publicadas.map((v) => v.numero));
                return (
                  <li key={q.id} className="rounded-2xl border border-line bg-white p-5">
                    <h2 className="text-xl font-semibold">{q.nome}</h2>
                    {q.descricao && (
                      <p className="mt-1 text-base text-ink-soft">{q.descricao}</p>
                    )}
                    <AcoesQuestionario
                      id={q.id}
                      nome={q.nome}
                      descricao={q.descricao}
                      temPublicada={publicadas.length > 0}
                    />
                    <ul className="mt-4 flex flex-col gap-2">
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
                            <AcoesVersao
                              versaoId={v.id}
                              questionarioId={q.id}
                              publicada={v.publicada}
                              haRascunho={haRascunho}
                              ehUltimaPublicada={v.publicada && v.numero === ultimaPublicada}
                            />
                          </li>
                        ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </>
  );
}
