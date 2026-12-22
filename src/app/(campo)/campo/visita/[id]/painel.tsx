"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Confirmacao } from "@/components/confirmacao";
import { dataBrDeDia } from "@/lib/datas";
import { createClient } from "@/lib/supabase/client";
import { concluirVisita } from "@/lib/campo/repositorio";
import type { StatusFicha } from "@/lib/campo/regras";

type Item = { questionarioId: string; nome: string; versaoId: string; status: StatusFicha };

const ROTULO: Record<StatusFicha, string> = {
  nao_iniciada: "Não iniciado",
  em_andamento: "Em andamento",
  concluida: "Concluído",
};
const ACAO: Record<StatusFicha, string> = { nao_iniciada: "Preencher", em_andamento: "Continuar", concluida: "Rever" };

export function Painel({
  visitaId,
  tecnicoId,
  concluida,
  fazenda,
  edicaoNome,
  data,
  modalidade,
  itens,
}: {
  visitaId: string;
  tecnicoId: string;
  concluida: boolean;
  fazenda: { codigo: number; nome: string; cidade: string | null; uf: string | null } | null;
  edicaoNome: string;
  data: string | null;
  modalidade: "presencial" | "remoto";
  itens: Item[];
}) {
  const router = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const podeConcluir = itens.length > 0 && itens.every((i) => i.status === "concluida");

  async function concluir() {
    setConfirmando(false);
    setErro(null);
    setOcupado(true);
    try {
      await concluirVisita(createClient(), visitaId, tecnicoId);
      router.refresh();
    } catch (e) {
      setErro(e instanceof Error && e.message ? e.message : "Não foi possível concluir a visita. Tente de novo.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <Link href="/campo" className="flex min-h-12 w-fit items-center text-base font-medium text-ink-soft hover:text-ink">
        ← Voltar ao campo
      </Link>
      <h1 className="mt-2 text-3xl font-bold">
        {fazenda ? (
          <>
            <span className="text-brand-700">#{fazenda.codigo}</span> {fazenda.nome}
          </>
        ) : (
          "Visita"
        )}
      </h1>
      <p className="mt-2 text-lg text-ink-soft">
        {edicaoNome} · {modalidade === "remoto" ? "remota" : "presencial"}
        {data ? ` · ${dataBrDeDia(data)}` : ""}
        {fazenda ? ` · ${[fazenda.cidade, fazenda.uf].filter(Boolean).join("/") || "—"}` : ""}
      </p>

      {concluida && (
        <p className="mt-6 rounded-xl border border-line bg-white px-4 py-3 text-lg font-semibold">
          Visita concluída. Só o administrador pode corrigir.
        </p>
      )}

      <section className="mt-6">
        <h2 className="text-xl font-semibold">Questionários</h2>
        {itens.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-line bg-white p-5 text-lg">
            Nenhum questionário está disponível para esta expedição. Peça ao administrador para marcar um como “Usar no campo”.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {itens.map((i) => (
              <li
                key={i.questionarioId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-5"
              >
                <div>
                  <p className="text-lg font-semibold">{i.nome}</p>
                  <p className="text-base text-ink-soft">{ROTULO[i.status]}</p>
                </div>
                <Link
                  href={`/campo/visita/${visitaId}/${i.versaoId}`}
                  className="flex min-h-14 items-center rounded-xl bg-brand-700 px-6 text-lg font-semibold text-white hover:bg-brand-800"
                >
                  {concluida ? "Ver" : ACAO[i.status]}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {!concluida && (
        <section className="mt-8">
          {!podeConcluir && itens.length > 0 && (
            <p className="text-base text-ink-soft">Conclua todos os questionários para poder concluir a visita.</p>
          )}
          {erro && (
            <p role="alert" className="mt-3 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
              {erro}
            </p>
          )}
          <button
            type="button"
            disabled={!podeConcluir || ocupado}
            onClick={() => setConfirmando(true)}
            className="mt-3 min-h-14 cursor-pointer rounded-xl bg-brand-700 px-6 text-lg font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {ocupado ? "Concluindo..." : "Concluir visita"}
          </button>
        </section>
      )}

      <Confirmacao
        aberta={confirmando}
        titulo="Concluir a visita?"
        textoConfirmar="Concluir visita"
        aoConfirmar={concluir}
        aoCancelar={() => setConfirmando(false)}
      >
        Depois de concluir a visita, só o administrador poderá corrigir as respostas.
      </Confirmacao>
    </>
  );
}
