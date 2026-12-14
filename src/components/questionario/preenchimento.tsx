"use client";

import { useMemo, useState } from "react";
import {
  achatar,
  estaVazia,
  perguntasVisiveis,
  validarTudo,
  visivel,
} from "@/lib/questionario/logica";
import type { Questionario, Respostas } from "@/lib/questionario/tipos";
import { PerguntaView } from "./controles";

// Mostra o questionário por seções, em formato próprio para tablet.
// Nesta etapa as respostas ficam só na tela (modo de teste); a gravação
// no tablet e no servidor entra junto com as visitas.
export function Preenchimento({ definicao }: { definicao: Questionario }) {
  const [respostas, setRespostas] = useState<Respostas>({});
  const [indice, setIndice] = useState(0);
  const [mostrarErros, setMostrarErros] = useState(false);
  const [concluido, setConcluido] = useState(false);
  const [verJson, setVerJson] = useState(false);

  const secoes = definicao.secoes;
  const secao = secoes[indice];

  function mudar(id: string, valor: unknown) {
    setRespostas((atual) => ({ ...atual, [id]: valor }));
    setConcluido(false);
  }

  const pendencias = useMemo(() => validarTudo(definicao, respostas), [definicao, respostas]);
  const erros = useMemo(() => {
    if (!mostrarErros) return {};
    return Object.fromEntries(pendencias.map((e) => [e.id, e.erro]));
  }, [mostrarErros, pendencias]);

  const visiveisDaSecao = secao.perguntas.filter((p) => visivel(p, respostas));

  function progressoDaSecao(i: number) {
    const todas = perguntasVisiveis(secoes[i].perguntas, respostas).filter(
      (p) => p.tipo !== "bloco",
    );
    const feitas = todas.filter((p) => !estaVazia(respostas[p.id])).length;
    return { feitas, total: todas.length };
  }

  function irPara(id: string) {
    const alvo = secoes.findIndex((s) => achatar(s.perguntas).some((p) => p.id === id));
    if (alvo >= 0) setIndice(alvo);
    setTimeout(
      () => document.getElementById(`pergunta-${id}`)?.scrollIntoView({ block: "center" }),
      50,
    );
  }

  function concluir() {
    setMostrarErros(true);
    setConcluido(pendencias.length === 0);
    if (pendencias.length > 0) irPara(pendencias[0].id);
  }

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Seções do questionário" className="flex gap-2 overflow-x-auto pb-2">
        {secoes.map((s, i) => {
          const { feitas, total } = progressoDaSecao(i);
          return (
            <button
              key={s.id}
              type="button"
              aria-current={i === indice ? "step" : undefined}
              onClick={() => setIndice(i)}
              className={`min-h-12 shrink-0 cursor-pointer rounded-xl border px-4 text-base font-medium ${
                i === indice
                  ? "border-brand-700 bg-brand-700 text-white"
                  : "border-line bg-white hover:border-brand-600"
              }`}
            >
              {s.titulo.split(" – ")[0]}
              <span className="ml-2 text-sm opacity-80">
                {feitas}/{total}
              </span>
            </button>
          );
        })}
      </nav>

      <header>
        <p className="text-base text-ink-soft">
          Seção {indice + 1} de {secoes.length}
        </p>
        <h2 className="text-2xl font-bold">{secao.titulo}</h2>
        {secao.descricao && <p className="mt-1 text-lg text-ink-soft">{secao.descricao}</p>}
      </header>

      <div className="flex flex-col gap-5">
        {visiveisDaSecao.map((p) => (
          <PerguntaView key={p.id} p={p} respostas={respostas} aoMudar={mudar} erros={erros} />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
        <button
          type="button"
          disabled={indice === 0}
          onClick={() => {
            setIndice(indice - 1);
            window.scrollTo({ top: 0 });
          }}
          className="min-h-14 cursor-pointer rounded-xl border border-line bg-white px-8 text-lg font-medium hover:border-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Anterior
        </button>

        {indice < secoes.length - 1 ? (
          <button
            type="button"
            onClick={() => {
              setIndice(indice + 1);
              window.scrollTo({ top: 0 });
            }}
            className="min-h-14 cursor-pointer rounded-xl bg-brand-700 px-8 text-lg font-semibold text-white hover:bg-brand-800"
          >
            Próxima seção
          </button>
        ) : (
          <button
            type="button"
            onClick={concluir}
            className="min-h-14 cursor-pointer rounded-xl bg-brand-700 px-8 text-lg font-semibold text-white hover:bg-brand-800"
          >
            Conferir e concluir
          </button>
        )}
      </div>

      {indice === secoes.length - 1 && (
      <section className="rounded-2xl border border-line bg-white p-5">
        <h2 className="text-xl font-semibold">Conferência</h2>
        {pendencias.length === 0 ? (
          <p className="mt-2 text-lg text-brand-700">
            {concluido ? "Tudo certo: nenhuma pendência." : "Nenhuma pendência no momento."}
          </p>
        ) : (
          <>
            <p className="mt-2 text-lg text-ink-soft">
              {pendencias.length} pendência(s). Toque para ir até a pergunta.
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              {pendencias.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setMostrarErros(true);
                      irPara(e.id);
                    }}
                    className="min-h-12 w-full cursor-pointer rounded-xl border border-line px-4 py-2 text-left text-base hover:border-brand-600"
                  >
                    <strong>{e.numero ? `${e.numero}. ` : ""}</strong>
                    {e.enunciado} — <span className="text-danger">{e.erro}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        <button
          type="button"
          onClick={() => setVerJson((v) => !v)}
          className="mt-4 min-h-12 cursor-pointer rounded-xl border border-line px-4 text-base hover:border-brand-600"
        >
          {verJson ? "Esconder respostas (técnico)" : "Ver respostas em formato técnico"}
        </button>
        {verJson && (
          <pre className="mt-3 max-h-96 overflow-auto rounded-xl bg-surface p-4 text-sm">
            {JSON.stringify(respostas, null, 2)}
          </pre>
        )}
      </section>
      )}
    </div>
  );
}
