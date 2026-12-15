"use client";

import { Confirmacao } from "@/components/confirmacao";
import { dependentesDe, type Remocao } from "@/lib/questionario/edicao";
import type { Questionario } from "@/lib/questionario/tipos";

// Confirmação de remoção de seção, pergunta ou alternativa. Se alguma pergunta usa o
// que vai sair em uma regra "mostrar só se...", lista quais são e explica o efeito.
export function ConfirmarRemocao({
  q,
  remocao,
  titulo,
  explicacao,
  textoConfirmar,
  aoConfirmar,
  aoCancelar,
}: {
  q: Questionario;
  remocao: Remocao | null;
  titulo: string;
  explicacao: string;
  textoConfirmar: string;
  aoConfirmar: (r: Remocao) => void;
  aoCancelar: () => void;
}) {
  const dependentes = remocao ? dependentesDe(q, remocao) : [];

  return (
    <Confirmacao
      aberta={remocao !== null}
      titulo={titulo}
      textoConfirmar={textoConfirmar}
      perigo
      aoConfirmar={() => remocao && aoConfirmar(remocao)}
      aoCancelar={aoCancelar}
    >
      <p>{explicacao}</p>
      {dependentes.length > 0 && (
        <div className="mt-3">
          <p className="font-medium text-ink">
            Atenção: estas perguntas usam isto em uma regra &ldquo;mostrar só se...&rdquo;:
          </p>
          <ul className="mt-2 list-disc pl-6">
            {dependentes.map((d) => (
              <li key={d.id}>
                {d.numero ? `${d.numero}. ` : ""}
                {d.enunciado || "(sem enunciado)"}
              </li>
            ))}
          </ul>
          <p className="mt-2">
            Se continuar, a regra delas será removida e elas passarão a aparecer sempre.
          </p>
        </div>
      )}
    </Confirmacao>
  );
}
