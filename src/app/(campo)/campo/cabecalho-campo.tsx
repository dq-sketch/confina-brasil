"use client";

import Image from "next/image";
import Link from "next/link";
import { podeSair } from "@/lib/campo/saida";

// Cabeçalho do campo. Os links e o Sair perguntam antes de sair se a ficha tem respostas ainda não salvas.
export function CabecalhoCampo({ sair }: { sair: () => Promise<void> }) {
  const perguntar = (e: React.SyntheticEvent) => {
    if (!podeSair((m) => window.confirm(m))) e.preventDefault();
  };
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line bg-white px-6 py-2">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Link href="/campo" onClick={perguntar} className="flex min-h-12 items-center gap-3">
          <Image src="/marcas/scot-simbolo.png" alt="" width={297} height={454} unoptimized className="h-10 w-auto" />
          <span className="text-xl font-bold text-ink">Campo</span>
        </Link>
        <Link
          href="/"
          onClick={perguntar}
          className="flex min-h-12 items-center px-3 text-base font-medium text-ink-soft hover:text-ink"
        >
          Voltar ao sistema
        </Link>
      </div>
      <form action={sair} onSubmit={perguntar}>
        <button
          type="submit"
          className="min-h-12 cursor-pointer rounded-xl border border-line bg-white px-5 text-base font-medium hover:border-brand-600"
        >
          Sair
        </button>
      </form>
    </header>
  );
}
