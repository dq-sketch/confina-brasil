"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Confirmacao } from "@/components/confirmacao";
import { criarNovaVersao, excluirRascunho, mensagemDeErro } from "@/lib/questionario/repositorio";

const PRINCIPAL =
  "flex min-h-12 items-center rounded-xl bg-brand-700 px-5 text-base font-semibold text-white hover:bg-brand-800";
const SECUNDARIO =
  "flex min-h-12 cursor-pointer items-center rounded-xl border border-line bg-white px-5 text-base font-medium hover:border-brand-600 disabled:cursor-not-allowed disabled:opacity-60";
const REMOVER =
  "flex min-h-12 cursor-pointer items-center rounded-xl border border-danger bg-white px-5 text-base font-medium text-danger hover:bg-danger-soft disabled:cursor-not-allowed disabled:opacity-60";

// Botões de uma versão na lista. Versão publicada nunca tem botão de excluir.
export function AcoesVersao({
  versaoId,
  questionarioId,
  publicada,
  haRascunho,
  ehUltimaPublicada,
}: {
  versaoId: string;
  questionarioId: string;
  publicada: boolean;
  haRascunho: boolean;
  ehUltimaPublicada: boolean;
}) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function novaVersao() {
    setErro(null);
    setOcupado(true);
    try {
      const { versaoId: novaId } = await criarNovaVersao(createClient(), questionarioId);
      router.push(`/questionarios/${novaId}/editar`);
    } catch (e) {
      setErro(mensagemDeErro(e, "Não foi possível criar a nova versão. Tente novamente."));
      setOcupado(false);
    }
  }

  async function excluir() {
    setConfirmando(false);
    setErro(null);
    setOcupado(true);
    try {
      await excluirRascunho(createClient(), versaoId);
      router.refresh();
    } catch (e) {
      setErro(mensagemDeErro(e, "Não foi possível excluir o rascunho. Tente novamente."));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap gap-2">
        {publicada ? (
          <>
            <Link href={`/questionarios/${versaoId}/testar`} className={PRINCIPAL}>
              Ver e testar
            </Link>
            {ehUltimaPublicada && !haRascunho && (
              <button type="button" onClick={novaVersao} disabled={ocupado} className={SECUNDARIO}>
                {ocupado ? "Criando..." : "Criar nova versão"}
              </button>
            )}
          </>
        ) : (
          <>
            <Link href={`/questionarios/${versaoId}/editar`} className={PRINCIPAL}>
              Editar
            </Link>
            <Link
              href={`/questionarios/${versaoId}/testar`}
              className="flex min-h-12 items-center rounded-xl border border-line bg-white px-5 text-base font-medium hover:border-brand-600"
            >
              Testar
            </Link>
            <button type="button" onClick={() => setConfirmando(true)} disabled={ocupado} className={REMOVER}>
              Excluir rascunho
            </button>
          </>
        )}
      </div>
      {erro && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
          {erro}
        </p>
      )}
      <Confirmacao
        aberta={confirmando}
        titulo="Excluir este rascunho?"
        textoConfirmar="Excluir rascunho"
        perigo
        aoConfirmar={excluir}
        aoCancelar={() => setConfirmando(false)}
      >
        As alterações feitas nele serão perdidas. As versões já publicadas não são afetadas.
      </Confirmacao>
    </div>
  );
}
