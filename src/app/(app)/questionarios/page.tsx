import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPerfilAtual } from "@/lib/perfil";
import { dataBr } from "@/lib/datas";
import { marcaDaExpedicao } from "@/lib/expedicoes";
import { CarregarModelo } from "./carregar-modelo";
import { NovoQuestionario } from "./novo-questionario";
import { AcoesVersao } from "./acoes-versao";
import { AcoesQuestionario } from "./acoes-questionario";
import { UsoNoCampo } from "./uso-no-campo";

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
  expedicao_id: string | null;
  em_campo: boolean;
  versoes: Versao[];
};

function SeloExpedicao({ nome }: { nome?: string }) {
  if (!nome) {
    return (
      <span className="inline-block rounded-full border border-line px-3 py-1 text-sm font-semibold text-ink-soft">
        Sem expedição
      </span>
    );
  }
  const marca = marcaDaExpedicao(nome);
  return (
    <span data-expedicao={marca.slug} className="inline-block">
      <span className="inline-block rounded-full border border-exp-forte bg-exp-suave px-3 py-1 text-sm font-semibold text-ink">
        {marca.rotulo}
      </span>
    </span>
  );
}

export default async function PaginaQuestionarios() {
  const perfil = await getPerfilAtual();
  if (perfil?.papel !== "admin") redirect("/");

  const supabase = await createClient();
  const { data: dadosExpedicoes, error: erroExpedicoes } = await supabase
    .from("expedicoes")
    .select("id, nome")
    .eq("ativa", true)
    .order("ordem");
  const expedicoes = (dadosExpedicoes ?? []) as { id: string; nome: string }[];
  const nomeDaExpedicao = new Map(expedicoes.map((e) => [e.id, e.nome]));

  const { data, error: erroQuestionarios } = await supabase
    .from("questionarios")
    .select(
      "id, nome, descricao, expedicao_id, em_campo, versoes:questionario_versoes(id, numero, publicada, publicada_em, criado_em)",
    )
    .order("criado_em");

  const error = erroExpedicoes ?? erroQuestionarios;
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
          Não foi possível carregar os questionários. Confira se os SQL das Etapas 3 e 1
          (0003 a 0007) foram executados no Supabase.
        </p>
      ) : (
        <>
          <NovoQuestionario
            existentes={questionarios.map((q) => ({ id: q.id, nome: q.nome }))}
            expedicoes={expedicoes}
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
                    <SeloExpedicao nome={q.expedicao_id ? nomeDaExpedicao.get(q.expedicao_id) : undefined} />
                    <h2 className="mt-2 text-xl font-semibold">{q.nome}</h2>
                    {q.descricao && (
                      <p className="mt-1 text-base text-ink-soft">{q.descricao}</p>
                    )}
                    <AcoesQuestionario
                      id={q.id}
                      nome={q.nome}
                      descricao={q.descricao}
                      temPublicada={publicadas.length > 0}
                    />
                    <UsoNoCampo
                      questionarioId={q.id}
                      emCampo={q.em_campo}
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
