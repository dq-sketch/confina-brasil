"use client";

import { useState } from "react";
import { CAMPO } from "@/components/campo";
import {
  ROTULO_TIPO,
  TIPOS_CRIAVEIS,
  adicionarPergunta,
  alterarSecao,
  moverItem,
  remover,
  type Remocao,
  type TipoCriavel,
} from "@/lib/questionario/edicao";
import type { Pergunta, Questionario, Secao } from "@/lib/questionario/tipos";
import { ConfirmarRemocao } from "./confirmar-remocao";

const SECUNDARIO =
  "min-h-12 cursor-pointer rounded-xl border border-line bg-white px-5 text-base font-medium hover:border-brand-600 disabled:cursor-not-allowed disabled:opacity-40";
const PRINCIPAL =
  "min-h-12 cursor-pointer rounded-xl bg-brand-700 px-5 text-base font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60";
const REMOVER =
  "min-h-12 cursor-pointer rounded-xl border border-danger bg-white px-5 text-base font-medium text-danger hover:bg-danger-soft";

type Pedido = { remocao: Remocao; titulo: string; explicacao: string; botao: string };

export function SecaoEditor({
  secao,
  indice,
  total,
  q,
  aoMudar,
}: {
  secao: Secao;
  indice: number;
  total: number;
  q: Questionario;
  aoMudar: (q: Questionario) => void;
}) {
  const [tipoNovo, setTipoNovo] = useState<TipoCriavel>("texto");
  const [pedido, setPedido] = useState<Pedido | null>(null);

  const mudarSecao = (fn: (s: Secao) => Secao) => aoMudar(alterarSecao(q, secao.id, fn));
  const moverSecao = (direcao: -1 | 1) => aoMudar({ ...q, secoes: moverItem(q.secoes, indice, direcao) });
  const moverPergunta = (i: number, direcao: -1 | 1) =>
    mudarSecao((s) => ({ ...s, perguntas: moverItem(s.perguntas, i, direcao) }));

  return (
    <section className="rounded-2xl border border-line bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-base text-ink-soft">
          Seção {indice + 1} de {total}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-label="Subir seção" disabled={indice === 0} onClick={() => moverSecao(-1)} className={`${SECUNDARIO} min-w-12`}>
            ↑
          </button>
          <button type="button" aria-label="Descer seção" disabled={indice === total - 1} onClick={() => moverSecao(1)} className={`${SECUNDARIO} min-w-12`}>
            ↓
          </button>
          <button
            type="button"
            onClick={() =>
              setPedido({
                remocao: { tipo: "secao", id: secao.id },
                titulo: "Remover esta seção?",
                explicacao: "A seção e todas as perguntas dentro dela serão removidas do rascunho.",
                botao: "Remover seção",
              })
            }
            className={REMOVER}
          >
            Remover seção
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-4">
        <label className="flex flex-col gap-2 text-lg font-medium">
          Título da seção
          <input
            value={secao.titulo}
            onChange={(e) => mudarSecao((s) => ({ ...s, titulo: e.target.value }))}
            className={CAMPO}
          />
          <span className="text-base font-normal text-ink-soft">
            Dica: o que vem antes de &ldquo; – &rdquo; aparece na aba do tablet.
          </span>
        </label>
        <label className="flex flex-col gap-2 text-lg font-medium">
          Descrição (opcional)
          <textarea
            rows={2}
            value={secao.descricao ?? ""}
            onChange={(e) => mudarSecao((s) => ({ ...s, descricao: e.target.value }))}
            className={`${CAMPO} py-3`}
          />
        </label>
      </div>

      <ul className="mt-5 flex flex-col gap-3">
        {secao.perguntas.map((p, i) => (
          <ResumoPergunta
            key={p.id}
            p={p}
            primeira={i === 0}
            ultima={i === secao.perguntas.length - 1}
            aoMover={(d) => moverPergunta(i, d)}
            aoRemover={() =>
              setPedido({
                remocao: { tipo: "pergunta", id: p.id },
                titulo: "Remover esta pergunta?",
                explicacao: "A pergunta será removida do rascunho.",
                botao: "Remover pergunta",
              })
            }
          />
        ))}
        {secao.perguntas.length === 0 && (
          <li className="text-base text-ink-soft">Esta seção ainda não tem perguntas.</li>
        )}
      </ul>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <select
          value={tipoNovo}
          onChange={(e) => setTipoNovo(e.target.value as TipoCriavel)}
          aria-label="Tipo da nova pergunta"
          className={CAMPO}
        >
          {TIPOS_CRIAVEIS.map((t) => (
            <option key={t.tipo} value={t.tipo}>
              {t.rotulo}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => aoMudar(adicionarPergunta(q, secao.id, tipoNovo).q)} className={PRINCIPAL}>
          Adicionar pergunta
        </button>
      </div>

      <ConfirmarRemocao
        q={q}
        remocao={pedido?.remocao ?? null}
        titulo={pedido?.titulo ?? ""}
        explicacao={pedido?.explicacao ?? ""}
        textoConfirmar={pedido?.botao ?? "Remover"}
        aoConfirmar={(r) => {
          setPedido(null);
          aoMudar(remover(q, r));
        }}
        aoCancelar={() => setPedido(null)}
      />
    </section>
  );
}

// Cartão-resumo de uma pergunta (a edição por dentro entra na próxima tarefa).
function ResumoPergunta({
  p,
  primeira,
  ultima,
  aoMover,
  aoRemover,
}: {
  p: Pergunta;
  primeira: boolean;
  ultima: boolean;
  aoMover: (direcao: -1 | 1) => void;
  aoRemover: () => void;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line px-4 py-3">
      <span className="min-w-0 flex-1 text-lg">
        {p.numero && <span className="mr-2 text-brand-700">{p.numero}.</span>}
        {p.enunciado || "(sem enunciado)"}
        <span className="ml-2 text-base text-ink-soft">· {ROTULO_TIPO[p.tipo]}</span>
      </span>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-label="Subir pergunta" disabled={primeira} onClick={() => aoMover(-1)} className={`${SECUNDARIO} min-w-12`}>
          ↑
        </button>
        <button type="button" aria-label="Descer pergunta" disabled={ultima} onClick={() => aoMover(1)} className={`${SECUNDARIO} min-w-12`}>
          ↓
        </button>
        <button type="button" onClick={aoRemover} className={REMOVER}>
          Remover
        </button>
      </div>
    </li>
  );
}
