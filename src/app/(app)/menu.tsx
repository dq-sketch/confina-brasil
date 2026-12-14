"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; texto: string };

export function Menu({ itens }: { itens: Item[] }) {
  const caminho = usePathname();

  return (
    <nav aria-label="Principal" className="flex flex-wrap gap-2">
      {itens.map(({ href, texto }) => {
        const ativo = href === "/" ? caminho === "/" : caminho.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={ativo ? "page" : undefined}
            className={`flex min-h-12 items-center rounded-xl px-5 text-base font-medium ${
              ativo ? "bg-white text-brand-700" : "text-white hover:bg-brand-800"
            }`}
          >
            {texto}
          </Link>
        );
      })}
    </nav>
  );
}
