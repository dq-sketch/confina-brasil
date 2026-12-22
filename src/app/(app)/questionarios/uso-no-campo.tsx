"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { definirEmCampo } from "@/lib/questionario/repositorio";

// Liga ou desliga o questionário para os técnicos no campo. Só faz sentido com uma versão publicada.
export function UsoNoCampo({
  questionarioId,
  emCampo,
  temPublicada,
}: {
  questionarioId: string;
  emCampo: boolean;
  temPublicada: boolean;
}) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function alternar() {
    setErro(null);
    setOcupado(true);
    try {
      await definirEmCampo(createClient(), questionarioId, !emCampo);
      router.refresh();
    } catch {
      setErro("Não foi possível alterar o uso no campo. Tente novamente.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={emCampo}
          disabled={ocupado || (!temPublicada && !emCampo)}
          onClick={alternar}
          className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-line bg-white px-4 text-base font-semibold hover:border-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span
            aria-hidden="true"
            className={`relative inline-block h-6 w-11 rounded-full ${emCampo ? "bg-brand-700" : "bg-ink-soft"}`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${emCampo ? "left-5" : "left-0.5"}`}
            />
          </span>
          Usar no campo
        </button>
        <span className="text-base text-ink-soft">
          {!temPublicada && !emCampo
            ? "Publique uma versão primeiro."
            : emCampo
              ? "Os técnicos veem este questionário na coleta."
              : "Desligado: os técnicos não veem este questionário."}
        </span>
      </div>
      {erro && (
        <p role="alert" className="mt-3 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
          {erro}
        </p>
      )}
    </div>
  );
}
