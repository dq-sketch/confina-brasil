"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { resolverVisita } from "@/lib/importacao/repositorio";
import { createClient } from "@/lib/supabase/client";

export type VisitaPendente = {
  id: string;
  ano: number;
  modalidade: string;
  codigo: number;
  nome: string;
  local: string;
};

type Escolha = "confina" | "circuito_cria" | "ambas";

const BOTAO =
  "min-h-14 cursor-pointer rounded-xl border border-line bg-white px-5 text-lg font-semibold hover:border-brand-600 disabled:cursor-not-allowed disabled:opacity-60";

export function ListaVisitas({ visitas }: { visitas: VisitaPendente[] }) {
  const router = useRouter();
  const [ocupada, setOcupada] = useState<string | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});

  async function escolher(id: string, escolha: Escolha) {
    setOcupada(id);
    setErros((e) => ({ ...e, [id]: "" }));
    try {
      await resolverVisita(createClient(), id, escolha);
      router.refresh();
    } catch (e) {
      setErros((atual) => ({
        ...atual,
        [id]: e instanceof Error && e.message ? e.message : "Não foi possível salvar. Tente de novo.",
      }));
    } finally {
      setOcupada(null);
    }
  }

  return (
    <>
      <p className="mt-6 text-lg">
        <strong>{visitas.length}</strong> {visitas.length === 1 ? "visita pendente" : "visitas pendentes"}.
      </p>
      <ul className="mt-4 flex flex-col gap-4">
        {visitas.map((v) => (
          <li key={v.id} className="rounded-2xl border border-line bg-white p-5">
            <h2 className="text-xl font-semibold">
              {v.codigo} · {v.nome}
            </h2>
            <p className="mt-1 text-lg text-ink-soft">
              {v.local ? `${v.local} · ` : ""}
              {v.ano} · {v.modalidade === "remoto" ? "remoto" : "presencial"}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" className={BOTAO} disabled={ocupada !== null} onClick={() => escolher(v.id, "confina")}>
                Confina Brasil
              </button>
              <button type="button" className={BOTAO} disabled={ocupada !== null} onClick={() => escolher(v.id, "circuito_cria")}>
                Circuito Cria
              </button>
              <button type="button" className={BOTAO} disabled={ocupada !== null} onClick={() => escolher(v.id, "ambas")}>
                Ambas
              </button>
            </div>
            {erros[v.id] && (
              <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
                {erros[v.id]}
              </p>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
