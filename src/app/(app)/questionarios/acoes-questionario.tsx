"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CAMPO } from "@/components/campo";
import { Confirmacao } from "@/components/confirmacao";
import {
  excluirQuestionario,
  mensagemDeErro,
  renomearQuestionario,
} from "@/lib/questionario/repositorio";

// Renomear e excluir um questionário. Só pode excluir quem nunca teve versão publicada.
export function AcoesQuestionario({
  id,
  nome,
  descricao,
  temPublicada,
}: {
  id: string;
  nome: string;
  descricao: string | null;
  temPublicada: boolean;
}) {
  const router = useRouter();
  const [editando, setEditando] = useState(false);
  const [novoNome, setNovoNome] = useState(nome);
  const [novaDescricao, setNovaDescricao] = useState(descricao ?? "");
  const [confirmando, setConfirmando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function renomear(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setOcupado(true);
    try {
      await renomearQuestionario(createClient(), id, { nome: novoNome, descricao: novaDescricao });
      setEditando(false);
      router.refresh();
    } catch (e) {
      setErro(mensagemDeErro(e, "Não foi possível renomear. Tente novamente."));
    } finally {
      setOcupado(false);
    }
  }

  async function excluir() {
    setConfirmando(false);
    setErro(null);
    setOcupado(true);
    try {
      await excluirQuestionario(createClient(), id);
      router.refresh();
    } catch (e) {
      setErro(mensagemDeErro(e, "Não foi possível excluir o questionário. Tente novamente."));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="mt-3">
      {editando ? (
        <form onSubmit={renomear} className="flex flex-col gap-3">
          <label className="flex flex-col gap-2 text-lg font-medium">
            Nome
            <input value={novoNome} onChange={(e) => setNovoNome(e.target.value)} className={CAMPO} />
          </label>
          <label className="flex flex-col gap-2 text-lg font-medium">
            Descrição (opcional)
            <input value={novaDescricao} onChange={(e) => setNovaDescricao(e.target.value)} className={CAMPO} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={ocupado}
              className="min-h-12 cursor-pointer rounded-xl bg-brand-700 px-5 text-base font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {ocupado ? "Salvando..." : "Salvar nome"}
            </button>
            <button
              type="button"
              onClick={() => setEditando(false)}
              className="min-h-12 cursor-pointer rounded-xl border border-line bg-white px-5 text-base font-medium hover:border-brand-600"
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setEditando(true)}
            className="min-h-12 cursor-pointer rounded-xl border border-line bg-white px-5 text-base font-medium hover:border-brand-600"
          >
            Renomear
          </button>
          {!temPublicada && (
            <button
              type="button"
              onClick={() => setConfirmando(true)}
              disabled={ocupado}
              className="min-h-12 cursor-pointer rounded-xl border border-danger bg-white px-5 text-base font-medium text-danger hover:bg-danger-soft disabled:cursor-not-allowed disabled:opacity-60"
            >
              Excluir questionário
            </button>
          )}
        </div>
      )}
      {erro && (
        <p role="alert" className="mt-3 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
          {erro}
        </p>
      )}
      <Confirmacao
        aberta={confirmando}
        titulo="Excluir este questionário?"
        textoConfirmar="Excluir questionário"
        perigo
        aoConfirmar={excluir}
        aoCancelar={() => setConfirmando(false)}
      >
        O questionário e todos os seus rascunhos serão apagados. Isso não pode ser desfeito.
      </Confirmacao>
    </div>
  );
}
