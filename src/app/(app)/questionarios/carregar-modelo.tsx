"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { MODELO_CONFINA_2026 } from "@/lib/questionario/modelo-confina-2026";

export function CarregarModelo() {
  const router = useRouter();
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function carregar() {
    setErro(null);
    setCarregando(true);
    try {
      const supabase = createClient();
      const { data: exp, error: e0 } = await supabase
        .from("expedicoes")
        .select("id")
        .eq("nome", "Confina Brasil")
        .maybeSingle();
      if (e0) throw e0;
      if (!exp) {
        setErro(
          "A expedição Confina Brasil não foi encontrada. Confira se o SQL da Etapa 1 (0005) foi executado no Supabase.",
        );
        return;
      }

      const { data: q, error: e1 } = await supabase
        .from("questionarios")
        .insert({
          nome: "Confina Brasil 2026 — Questionário de avaliação estratégico (in loco)",
          expedicao_id: exp.id,
        })
        .select("id")
        .single();
      if (e1) throw e1;

      const { error: e2 } = await supabase.from("questionario_versoes").insert({
        questionario_id: q.id,
        numero: 1,
        definicao: MODELO_CONFINA_2026,
        publicada: true,
        publicada_em: new Date().toISOString(),
      });
      if (e2) throw e2;

      router.refresh();
    } catch {
      setErro("Não foi possível carregar o questionário. Tente novamente.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-line bg-white p-6">
      <h2 className="text-xl font-semibold">Nenhum questionário ainda</h2>
      <p className="mt-2 text-lg text-ink-soft">
        Você pode carregar o questionário Confina Brasil 2026 (o do arquivo que
        você enviou) como ponto de partida e testá-lo no tablet.
      </p>
      {erro && (
        <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
          {erro}
        </p>
      )}
      <button
        type="button"
        onClick={carregar}
        disabled={carregando}
        className="mt-4 min-h-14 cursor-pointer rounded-xl bg-brand-700 px-8 text-lg font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {carregando ? "Carregando..." : "Carregar questionário Confina Brasil 2026"}
      </button>
    </section>
  );
}
