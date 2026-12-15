"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CAMPO } from "@/components/campo";
import {
  criarQuestionario,
  duplicarQuestionario,
  mensagemDeErro,
} from "@/lib/questionario/repositorio";

// Cria um questionário em branco, ou uma cópia de outro, e abre o editor no rascunho.
export function NovoQuestionario({
  existentes,
  expedicoes,
}: {
  existentes: { id: string; nome: string }[];
  expedicoes: { id: string; nome: string }[];
}) {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [expedicaoId, setExpedicaoId] = useState(expedicoes[0]?.id ?? "");
  const [copiar, setCopiar] = useState(false);
  const [origemId, setOrigemId] = useState(existentes[0]?.id ?? "");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function criar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setOcupado(true);
    try {
      const supabase = createClient();
      const { versaoId } = copiar
        ? await duplicarQuestionario(supabase, origemId, nome, expedicaoId)
        : await criarQuestionario(supabase, { nome, descricao, expedicaoId });
      router.push(`/questionarios/${versaoId}/editar`);
    } catch (e) {
      setErro(mensagemDeErro(e, "Não foi possível criar o questionário. Verifique a conexão e tente novamente."));
      setOcupado(false);
    }
  }

  return (
    <form onSubmit={criar} className="mt-6 rounded-2xl border border-line bg-white p-5">
      <h2 className="text-xl font-semibold">Novo questionário</h2>

      <div className="mt-4 flex flex-col gap-4">
        <label className="flex flex-col gap-2 text-lg font-medium">
          Nome
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="ex.: Confina Brasil 2026 — Questionário 2"
            className={CAMPO}
          />
        </label>

        <label className="flex flex-col gap-2 text-lg font-medium">
          Expedição
          <select
            value={expedicaoId}
            onChange={(e) => setExpedicaoId(e.target.value)}
            required
            className={CAMPO}
          >
            {expedicoes.map((x) => (
              <option key={x.id} value={x.id}>
                {x.nome}
              </option>
            ))}
          </select>
        </label>

        {!copiar && (
          <label className="flex flex-col gap-2 text-lg font-medium">
            Descrição (opcional)
            <input value={descricao} onChange={(e) => setDescricao(e.target.value)} className={CAMPO} />
          </label>
        )}

        {existentes.length > 0 && (
          <fieldset className="flex flex-col gap-1">
            <legend className="text-lg font-medium">Como começar</legend>
            <label className="flex min-h-14 items-center gap-3 text-lg">
              <input
                type="radio"
                name="comeco"
                checked={!copiar}
                onChange={() => setCopiar(false)}
                className="size-6 accent-brand-700"
              />
              Em branco
            </label>
            <label className="flex min-h-14 items-center gap-3 text-lg">
              <input
                type="radio"
                name="comeco"
                checked={copiar}
                onChange={() => setCopiar(true)}
                className="size-6 accent-brand-700"
              />
              Copiar as perguntas de outro questionário
            </label>
            {copiar && (
              <select
                value={origemId}
                onChange={(e) => setOrigemId(e.target.value)}
                aria-label="Questionário a copiar"
                className={CAMPO}
              >
                {existentes.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.nome}
                  </option>
                ))}
              </select>
            )}
          </fieldset>
        )}

        {erro && (
          <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
            {erro}
          </p>
        )}

        <div>
          <button
            type="submit"
            disabled={ocupado}
            className="min-h-14 cursor-pointer rounded-xl bg-brand-700 px-8 text-lg font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {ocupado ? "Criando..." : "Criar e abrir o editor"}
          </button>
        </div>
      </div>
    </form>
  );
}
