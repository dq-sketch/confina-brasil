"use client";

import { CAMPO } from "@/components/campo";
import { criarOpcao, moverItem } from "@/lib/questionario/edicao";
import type { Opcao } from "@/lib/questionario/tipos";

const SECUNDARIO =
  "min-h-12 min-w-12 cursor-pointer rounded-xl border border-line bg-white px-4 text-base font-medium hover:border-brand-600 disabled:cursor-not-allowed disabled:opacity-40";
const REMOVER =
  "min-h-12 cursor-pointer rounded-xl border border-danger bg-white px-4 text-base font-medium text-danger hover:bg-danger-soft";
const CAIXA = "flex min-h-14 items-center gap-3 text-lg";

// Lista de alternativas de uma pergunta de escolha ou ranking.
// Reordenar e editar texto nunca mudam o código interno (`id`) de uma alternativa.
export function OpcoesEditor({
  opcoes,
  tipo,
  aoMudar,
  aoPedirRemocao,
}: {
  opcoes: Opcao[];
  tipo: "escolhaUnica" | "multiplaEscolha" | "ranking";
  aoMudar: (opcoes: Opcao[]) => void;
  aoPedirRemocao: (opcaoId: string) => void;
}) {
  const mudar = (i: number, fn: (o: Opcao) => Opcao) =>
    aoMudar(opcoes.map((o, j) => (j === i ? fn(o) : o)));

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-lg font-medium">Alternativas</legend>

      {opcoes.map((o, i) => (
        <div key={o.id} className="flex flex-col gap-2 rounded-xl border border-line p-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={o.rotulo}
              onChange={(e) => mudar(i, (x) => ({ ...x, rotulo: e.target.value }))}
              aria-label={`Texto da alternativa ${i + 1}`}
              placeholder={`Alternativa ${i + 1}`}
              className={`${CAMPO} min-w-0 flex-1`}
            />
            <button type="button" aria-label="Subir alternativa" disabled={i === 0} onClick={() => aoMudar(moverItem(opcoes, i, -1))} className={SECUNDARIO}>
              ↑
            </button>
            <button type="button" aria-label="Descer alternativa" disabled={i === opcoes.length - 1} onClick={() => aoMudar(moverItem(opcoes, i, 1))} className={SECUNDARIO}>
              ↓
            </button>
            <button type="button" onClick={() => aoPedirRemocao(o.id)} className={REMOVER}>
              Remover
            </button>
          </div>

          <div className="flex flex-wrap gap-x-6">
            <label className={CAIXA}>
              <input
                type="checkbox"
                checked={o.pedeTexto ?? false}
                onChange={(e) =>
                  mudar(i, (x) =>
                    e.target.checked
                      ? { ...x, pedeTexto: true, rotuloTexto: x.rotuloTexto ?? "Especifique" }
                      : { ...x, pedeTexto: undefined, rotuloTexto: undefined },
                  )
                }
                className="size-6 accent-brand-700"
              />
              Pede um texto (ex.: &ldquo;Outro: ____&rdquo;)
            </label>
            {tipo === "multiplaEscolha" && (
              <label className={CAIXA}>
                <input
                  type="checkbox"
                  checked={o.excludente ?? false}
                  onChange={(e) => mudar(i, (x) => ({ ...x, excludente: e.target.checked || undefined }))}
                  className="size-6 accent-brand-700"
                />
                Desmarca as outras (ex.: &ldquo;Nenhum&rdquo;)
              </label>
            )}
          </div>

          {o.pedeTexto && (
            <label className="flex flex-col gap-2 text-lg font-medium">
              Nome do campo de texto
              <input
                value={o.rotuloTexto ?? ""}
                onChange={(e) => mudar(i, (x) => ({ ...x, rotuloTexto: e.target.value }))}
                className={CAMPO}
              />
            </label>
          )}
        </div>
      ))}

      <div>
        <button
          type="button"
          onClick={() => aoMudar([...opcoes, criarOpcao({ opcoes })])}
          className="min-h-12 cursor-pointer rounded-xl border border-line bg-white px-5 text-base font-medium hover:border-brand-600"
        >
          Adicionar alternativa
        </button>
      </div>

      <p className="text-base text-ink-soft">
        Mudar o sentido de uma alternativa já usada mistura respostas antigas e novas. Nesse caso,
        remova e crie outra.
      </p>
    </fieldset>
  );
}
