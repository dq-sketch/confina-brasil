"use client";

import { useMemo, useState } from "react";
import { Confirmacao } from "@/components/confirmacao";
import type { EstadoSalvamento } from "@/lib/campo/salvamento";
import {
  achatar,
  estaVazia,
  perguntasVisiveis,
  validarTudo,
  visivel,
} from "@/lib/questionario/logica";
import type { Questionario, Respostas } from "@/lib/questionario/tipos";
import { PerguntaView } from "./controles";

// Quem grava as respostas (a área de campo). Sem isso, o questionário roda em modo de teste, só na tela.
export type Gravacao = {
  estado: EstadoSalvamento;
  statusFicha: "em_andamento" | "concluida";
  bloqueada: boolean; // visita concluída: só leitura
  aoMudar: (r: Respostas) => void;
  aoAvancarSecao: () => void;
  aoConcluir: (r: Respostas) => Promise<void>;
  aoReabrir: () => Promise<void>;
};

const TEXTO_ESTADO: Record<EstadoSalvamento, string> = {
  salvo: "Salvo",
  salvando: "Salvando…",
  pendente: "Alterações ainda não salvas",
  falhou: "Não foi possível salvar. Verifique a conexão. Suas respostas continuam na tela.",
};

// Mostra o questionário por seções, em formato próprio para tablet.
// Modo de teste (admin): as respostas ficam só na tela. Modo gravando (campo): o pai guarda as respostas.
export function Preenchimento({
  definicao,
  respostasIniciais,
  gravacao,
}: {
  definicao: Questionario;
  respostasIniciais?: Respostas;
  gravacao?: Gravacao;
}) {
  const [respostas, setRespostas] = useState<Respostas>(respostasIniciais ?? {});
  const [ocupado, setOcupado] = useState(false);
  const [erroAcao, setErroAcao] = useState<string | null>(null);
  const [confirmandoReabrir, setConfirmandoReabrir] = useState(false);
  const somenteLeitura = !!gravacao && (gravacao.bloqueada || gravacao.statusFicha === "concluida");
  const [indice, setIndice] = useState(0);
  const [mostrarErros, setMostrarErros] = useState(false);
  const [concluido, setConcluido] = useState(false);
  const [verJson, setVerJson] = useState(false);

  const secoes = definicao.secoes;
  const secao = secoes[indice];

  function mudar(id: string, valor: unknown) {
    const proximas = { ...respostas, [id]: valor };
    setRespostas(proximas);
    setConcluido(false);
    gravacao?.aoMudar(proximas);
  }

  function trocarSecao(i: number) {
    setIndice(i);
    gravacao?.aoAvancarSecao();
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

  async function concluir() {
    setMostrarErros(true);
    setConcluido(pendencias.length === 0);
    if (pendencias.length > 0) {
      irPara(pendencias[0].id);
      return;
    }
    if (!gravacao) return;
    setErroAcao(null);
    setOcupado(true);
    try {
      await gravacao.aoConcluir(respostas);
    } catch (e) {
      setErroAcao(e instanceof Error && e.message ? e.message : "Não foi possível concluir. Tente de novo.");
    } finally {
      setOcupado(false);
    }
  }

  async function reabrir() {
    setConfirmandoReabrir(false);
    if (!gravacao) return;
    setErroAcao(null);
    setOcupado(true);
    try {
      await gravacao.aoReabrir();
    } catch (e) {
      setErroAcao(e instanceof Error && e.message ? e.message : "Não foi possível reabrir. Tente de novo.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {gravacao && (
        <div className="sticky top-0 z-10 -mx-2 rounded-xl border border-line bg-white px-4 py-2" aria-live="polite">
          {gravacao.estado === "falhou" ? (
            <p role="alert" className="text-base font-semibold text-danger">
              {TEXTO_ESTADO.falhou}
            </p>
          ) : (
            <p className="text-base font-semibold text-ink-soft">{TEXTO_ESTADO[gravacao.estado]}</p>
          )}
        </div>
      )}

      {gravacao?.statusFicha === "concluida" && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-5">
          <p className="text-lg font-semibold">
            {gravacao.bloqueada ? "Visita concluída: o questionário está só para leitura." : "Questionário concluído."}
          </p>
          {!gravacao.bloqueada && (
            <button
              type="button"
              disabled={ocupado}
              onClick={() => setConfirmandoReabrir(true)}
              className="min-h-14 cursor-pointer rounded-xl border border-line bg-white px-6 text-lg font-semibold hover:border-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Reabrir para corrigir
            </button>
          )}
        </section>
      )}

      <nav aria-label="Seções do questionário" className="flex gap-2 overflow-x-auto pb-2">
        {secoes.map((s, i) => {
          const { feitas, total } = progressoDaSecao(i);
          return (
            <button
              key={s.id}
              type="button"
              aria-current={i === indice ? "step" : undefined}
              onClick={() => trocarSecao(i)}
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

      <fieldset disabled={somenteLeitura} className="m-0 min-w-0 border-0 p-0">
        <div className="flex flex-col gap-5">
          {visiveisDaSecao.map((p) => (
            <PerguntaView key={p.id} p={p} respostas={respostas} aoMudar={mudar} erros={erros} />
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
        <button
          type="button"
          disabled={indice === 0}
          onClick={() => {
            trocarSecao(indice - 1);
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
              trocarSecao(indice + 1);
              window.scrollTo({ top: 0 });
            }}
            className="min-h-14 cursor-pointer rounded-xl bg-brand-700 px-8 text-lg font-semibold text-white hover:bg-brand-800"
          >
            Próxima seção
          </button>
        ) : (
          <button
            type="button"
            disabled={ocupado || somenteLeitura}
            onClick={() => void concluir()}
            className="min-h-14 cursor-pointer rounded-xl bg-brand-700 px-8 text-lg font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {gravacao ? (ocupado ? "Concluindo..." : "Concluir questionário") : "Conferir e concluir"}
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

        {erroAcao && (
          <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
            {erroAcao}
          </p>
        )}

        {!gravacao && (
          <button
            type="button"
            onClick={() => setVerJson((v) => !v)}
            className="mt-4 min-h-12 cursor-pointer rounded-xl border border-line px-4 text-base hover:border-brand-600"
          >
            {verJson ? "Esconder respostas (técnico)" : "Ver respostas em formato técnico"}
          </button>
        )}
        {!gravacao && verJson && (
          <pre className="mt-3 max-h-96 overflow-auto rounded-xl bg-surface p-4 text-sm">
            {JSON.stringify(respostas, null, 2)}
          </pre>
        )}
      </section>
      )}

      <Confirmacao
        aberta={confirmandoReabrir}
        titulo="Reabrir o questionário?"
        textoConfirmar="Reabrir"
        aoConfirmar={() => void reabrir()}
        aoCancelar={() => setConfirmandoReabrir(false)}
      >
        O questionário volta a ficar editável. Conclua-o de novo quando terminar a correção.
      </Confirmacao>
    </div>
  );
}
