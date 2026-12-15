"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { itemAtivo } from "@/lib/menu";

export type ItemMenu = { href: string; texto: string; tambem?: string[] };

export function Menu({ itens }: { itens: ItemMenu[] }) {
  const caminho = usePathname();

  return (
    <nav aria-label="Principal" className="flex flex-wrap gap-x-2">
      {itens.map(({ href, texto, tambem }) => {
        const ativo = itemAtivo(caminho, href, tambem);
        return (
          <Link
            key={href}
            href={href}
            aria-current={ativo ? "page" : undefined}
            className={`flex min-h-12 items-center border-b-4 px-4 text-base ${
              ativo
                ? "border-scot-ouro font-bold text-ink"
                : "border-transparent font-medium text-ink-soft hover:border-line hover:text-ink"
            }`}
          >
            {texto}
          </Link>
        );
      })}
    </nav>
  );
}
