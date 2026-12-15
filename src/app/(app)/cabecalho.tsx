import Image from "next/image";
import Link from "next/link";
import { sair } from "../actions";
import { Menu, type ItemMenu } from "./menu";

// Cabeçalho da área autenticada: marca da Scot, menu e Sair. Sem consulta ao banco.
export function Cabecalho({
  itens,
  mostrarMenu,
}: {
  itens: ItemMenu[];
  mostrarMenu: boolean;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line bg-white px-6 py-2">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Link href="/" className="flex min-h-12 items-center gap-3">
          <Image
            src="/marcas/scot-simbolo.png"
            alt=""
            width={297}
            height={454}
            unoptimized
            className="h-10 w-auto"
          />
          <span className="text-xl font-bold text-ink">Scot Expedições</span>
        </Link>
        {mostrarMenu && <Menu itens={itens} />}
      </div>
      <form action={sair}>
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
