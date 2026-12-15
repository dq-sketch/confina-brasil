"use client";

import { useState } from "react";
import { CAMPO } from "@/components/campo";
import { ROTULO_TIPO, alterarPergunta, remover, type Remocao } from "@/lib/questionario/edicao";
import type { Pergunta, Questionario } from "@/lib/questionario/tipos";
import { ConfirmarRemocao } from "./confirmar-remocao";
import { OpcoesEditor } from "./opcoes-editor";

const SECUNDARIO =
  "min-h-12 min-w-12 cursor-pointer rounded-xl border border-line bg-white px-5 text-base font-medium hover:border-brand-600 disabled:cursor-not-allowed disabled:opacity-40";
const REMOVER =
  "min-h-12 cursor-pointer rounded-xl border border-danger bg-white px-5 text-base font-medium text-danger hover:bg-danger-soft";
const CAIXA = "flex min-h-14 items-center gap-3 text-lg";

// Uma pergunta na lista da seção: resumo que abre para edição, mais ↑ ↓ e Remover.
export function PerguntaEditor({
  p,
  q,
  primeira,
  ultima,
  aoMudar,
  aoMover,
  aoRemover,
}: {
  p: Pergunta;
  q: Questionario;
  primeira: boolean;
  ultima: boolean;
  aoMudar: (q: Questionario) => void;
  aoMover: (direcao: -1 | 1) => void;
  aoRemover: () => void;
}) {
  const [pedidoOpcao, setPedidoOpcao] = useState<Remocao | null>(null);
  const mudar = (fn: (x: Pergunta) => Pergunta) => aoMudar(alterarPergunta(q, p.id, fn));

  const comOpcoes =
    p.tipo === "escolhaUnica" || p.tipo === "multiplaEscolha" || p.tipo === "ranking" ? p : null;
  const temUnidade =
    p.tipo === "numero" || p.tipo === "percentual" || p.tipo === "moeda" || p.tipo === "ano";
  const estruturaInterna =
    p.tipo === "tabela" || p.tipo === "escala" || p.tipo === "campos" || p.tipo === "bloco";

  return (
    <li className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-line px-4 py-1">
      <details className="min-w-0 flex-1">
        <summary className="flex min-h-14 cursor-pointer flex-wrap items-center gap-x-2 py-2 text-lg">
          {p.numero && <span className="text-brand-700">{p.numero}.</span>}
          <span>{p.enunciado || "(sem enunciado)"}</span>
          <span className="text-base text-ink-soft">
            · {ROTULO_TIPO[p.tipo]}
            {p.obrigatoria ? " · obrigatória" : ""}
          </span>
        </summary>

        <div className="flex flex-col gap-4 border-t border-line py-4">
          <label className="flex flex-col gap-2 text-lg font-medium">
            Enunciado
            <textarea
              rows={2}
              value={p.enunciado}
              onChange={(e) => mudar((x) => ({ ...x, enunciado: e.target.value }))}
              className={`${CAMPO} py-3`}
            />
          </label>

          <label className="flex flex-col gap-2 text-lg font-medium">
            Ajuda para o técnico (opcional)
            <input
              value={p.ajuda ?? ""}
              onChange={(e) => mudar((x) => ({ ...x, ajuda: e.target.value || undefined }))}
              className={CAMPO}
            />
          </label>

          <label className="flex flex-col gap-2 text-lg font-medium">
            Número exibido (opcional)
            <input
              value={p.numero ?? ""}
              onChange={(e) => mudar((x) => ({ ...x, numero: e.target.value || undefined }))}
              className={`${CAMPO} sm:max-w-40`}
            />
          </label>

          {p.tipo !== "bloco" && (
            <label className={CAIXA}>
              <input
                type="checkbox"
                checked={p.obrigatoria ?? false}
                onChange={(e) => mudar((x) => ({ ...x, obrigatoria: e.target.checked || undefined }))}
                className="size-6 accent-brand-700"
              />
              Resposta obrigatória
            </label>
          )}

          {temUnidade && (
            <label className="flex flex-col gap-2 text-lg font-medium">
              Unidade (opcional, ex.: cabeças, ha, R$)
              <input
                value={p.unidade ?? ""}
                onChange={(e) =>
                  mudar((x) =>
                    x.tipo === "numero" || x.tipo === "percentual" || x.tipo === "moeda" || x.tipo === "ano"
                      ? { ...x, unidade: e.target.value || undefined }
                      : x,
                  )
                }
                className={`${CAMPO} sm:max-w-60`}
              />
            </label>
          )}

          {comOpcoes && (
            <OpcoesEditor
              opcoes={comOpcoes.opcoes}
              tipo={comOpcoes.tipo}
              aoMudar={(opcoes) => mudar((x) => ("opcoes" in x ? { ...x, opcoes } : x))}
              aoPedirRemocao={(opcaoId) => setPedidoOpcao({ tipo: "opcao", perguntaId: p.id, opcaoId })}
            />
          )}

          {p.tipo === "ranking" && (
            <>
              <label className="flex flex-col gap-2 text-lg font-medium">
                Quantas posições o entrevistado ordena (vazio = todas)
                <input
                  type="number"
                  min={1}
                  max={p.opcoes.length}
                  value={p.posicoes ?? ""}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    mudar((x) =>
                      x.tipo === "ranking"
                        ? { ...x, posicoes: Number.isNaN(n) ? undefined : Math.min(Math.max(n, 1), x.opcoes.length) }
                        : x,
                    );
                  }}
                  className={`${CAMPO} sm:max-w-40`}
                />
              </label>
              <label className={CAIXA}>
                <input
                  type="checkbox"
                  checked={p.comPercentual ?? false}
                  onChange={(e) =>
                    mudar((x) => (x.tipo === "ranking" ? { ...x, comPercentual: e.target.checked || undefined } : x))
                  }
                  className="size-6 accent-brand-700"
                />
                Pedir um percentual em cada posição
              </label>
            </>
          )}

          {estruturaInterna && (
            <p className="rounded-xl bg-brand-50 px-4 py-3 text-base text-ink-soft">
              A estrutura interna deste tipo poderá ser editada na próxima etapa. Aqui você já
              pode mudar o texto, a ajuda e se é obrigatória, mover e remover.
            </p>
          )}

          <p className="text-base text-ink-soft">
            Tipo: {ROTULO_TIPO[p.tipo]}. O tipo não pode ser alterado; para outro tipo, remova e
            crie uma nova pergunta.
          </p>
        </div>
      </details>

      <div className="flex flex-wrap gap-2 py-1.5">
        <button type="button" aria-label="Subir pergunta" disabled={primeira} onClick={() => aoMover(-1)} className={SECUNDARIO}>
          ↑
        </button>
        <button type="button" aria-label="Descer pergunta" disabled={ultima} onClick={() => aoMover(1)} className={SECUNDARIO}>
          ↓
        </button>
        <button type="button" onClick={aoRemover} className={REMOVER}>
          Remover
        </button>
      </div>

      <ConfirmarRemocao
        q={q}
        remocao={pedidoOpcao}
        titulo="Remover esta alternativa?"
        explicacao="A alternativa será removida do rascunho. As respostas já coletadas em versões publicadas não são afetadas."
        textoConfirmar="Remover alternativa"
        aoConfirmar={(r) => {
          setPedidoOpcao(null);
          aoMudar(remover(q, r));
        }}
        aoCancelar={() => setPedidoOpcao(null)}
      />
    </li>
  );
}
