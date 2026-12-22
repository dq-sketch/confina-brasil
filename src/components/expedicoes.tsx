import Image from "next/image";
import Link from "next/link";
import type { MarcaExpedicao } from "@/lib/expedicoes";

// Peças de apresentação das expedições (sem consulta ao banco).
// A cor vem de data-expedicao + classes exp-*; a logo fica sempre sobre fundo branco.

// Dimensões reais dos arquivos em public/marcas, só para o navegador reservar o espaço.
const LARGURA_LOGO = 900;
const ALTURA_LOGO = 300;

function Logo({ marca, altura }: { marca: MarcaExpedicao; altura: string }) {
  // Expedição sem registro no código: sem logo (o nome já aparece no título ao lado).
  if (!marca.logo) return null;
  return (
    <Image
      src={marca.logo}
      alt={`Logo ${marca.rotulo}`}
      width={LARGURA_LOGO}
      height={ALTURA_LOGO}
      unoptimized
      className={`${altura} w-auto max-w-full object-contain object-left`}
    />
  );
}

export function CartaoExpedicao({
  marca,
  resumo,
  href,
}: {
  marca: MarcaExpedicao;
  resumo: string;
  href?: string; // padrão: a página da expedição; o campo aponta para a coleta
}) {
  return (
    <div data-expedicao={marca.slug}>
      <Link
        href={href ?? `/expedicoes/${marca.slug}`}
        className="flex h-full flex-col gap-4 rounded-2xl border border-line border-t-8 border-t-exp-forte bg-white p-6 hover:border-brand-600 hover:border-t-exp-forte"
      >
        {marca.logo && (
          <div className="flex min-h-16 items-center">
            <Logo marca={marca} altura="h-16" />
          </div>
        )}
        <div>
          <h2 className="text-xl font-semibold">{marca.rotulo}</h2>
          <p className="mt-2 text-lg text-ink-soft">{resumo}</p>
        </div>
      </Link>
    </div>
  );
}

export function FaixaExpedicao({
  marca,
  edicaoAtual,
}: {
  marca: MarcaExpedicao;
  edicaoAtual: number | null;
}) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line border-l-[10px] border-l-exp-forte bg-white p-6">
      <div className="flex flex-col gap-3">
        <Logo marca={marca} altura="h-14" />
        <h1 className="text-3xl font-bold text-exp-forte">{marca.rotulo}</h1>
      </div>
      {edicaoAtual !== null && (
        <span className="rounded-full bg-exp-forte px-4 py-2 text-base font-semibold text-white">
          Edição {edicaoAtual}
        </span>
      )}
    </section>
  );
}

export function AtalhoEmBreve({ titulo }: { titulo: string }) {
  return (
    <div
      aria-disabled="true"
      className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-dashed border-line bg-white px-5 py-3"
    >
      <span className="text-lg font-medium text-ink-soft">{titulo}</span>
      <span className="rounded-full bg-brand-100 px-3 py-1 text-sm font-semibold text-brand-800">
        Em breve
      </span>
    </div>
  );
}
