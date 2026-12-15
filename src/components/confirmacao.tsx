"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

// Janela de confirmação ("Excluir?", "Publicar?"). Quem usa controla `aberta`.
// Esc e "Cancelar" chamam `aoCancelar`. O foco começa em "Cancelar", a opção segura.
export function Confirmacao({
  aberta,
  titulo,
  children,
  textoConfirmar,
  perigo = false,
  aoConfirmar,
  aoCancelar,
}: {
  aberta: boolean;
  titulo: string;
  children?: ReactNode;
  textoConfirmar: string;
  perigo?: boolean;
  aoConfirmar: () => void;
  aoCancelar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    const janela = ref.current;
    if (!janela) return;
    if (aberta && !janela.open) janela.showModal();
    if (!aberta && janela.open) janela.close();
  }, [aberta]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={idTitulo}
      onCancel={(e) => {
        e.preventDefault();
        aoCancelar();
      }}
      className="m-auto w-full max-w-lg rounded-2xl border border-line bg-white p-6 text-ink backdrop:bg-ink/50"
    >
      <h2 id={idTitulo} className="text-xl font-semibold">
        {titulo}
      </h2>
      {children && <div className="mt-3 text-lg text-ink-soft">{children}</div>}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={aoCancelar}
          className="min-h-14 cursor-pointer rounded-xl border border-line bg-white px-6 text-lg font-medium hover:border-brand-600"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={aoConfirmar}
          className={
            perigo
              ? "min-h-14 cursor-pointer rounded-xl border border-danger bg-white px-8 text-lg font-semibold text-danger hover:bg-danger-soft"
              : "min-h-14 cursor-pointer rounded-xl bg-brand-700 px-8 text-lg font-semibold text-white hover:bg-brand-800"
          }
        >
          {textoConfirmar}
        </button>
      </div>
    </dialog>
  );
}
