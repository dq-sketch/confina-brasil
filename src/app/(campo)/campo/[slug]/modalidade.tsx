"use client";

export type Modalidade = "presencial" | "remoto";

// Duas opções grandes para o tablet: visita presencial ou remota.
export function EscolhaModalidade({ valor, aoMudar }: { valor: Modalidade; aoMudar: (m: Modalidade) => void }) {
  return (
    <div role="radiogroup" aria-label="Modalidade da visita" className="flex flex-wrap gap-3">
      {(["presencial", "remoto"] as const).map((m) => (
        <button
          key={m}
          type="button"
          role="radio"
          aria-checked={valor === m}
          onClick={() => aoMudar(m)}
          className={`min-h-14 cursor-pointer rounded-xl border px-6 text-lg font-semibold ${
            valor === m ? "border-brand-700 bg-brand-700 text-white" : "border-line bg-white hover:border-brand-600"
          }`}
        >
          {m === "presencial" ? "Presencial" : "Remota"}
        </button>
      ))}
    </div>
  );
}
