import Image from "next/image";
import Link from "next/link";
import { sair } from "@/app/actions";
import { getPerfilAtual } from "@/lib/perfil";

// Layout da área de campo: cabeçalho enxuto (sem o menu administrativo) e conteúdo estreito para tablet.
export default async function LayoutCampo({ children }: { children: React.ReactNode }) {
  const perfil = await getPerfilAtual();

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line bg-white px-6 py-2">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/campo" className="flex min-h-12 items-center gap-3">
            <Image
              src="/marcas/scot-simbolo.png"
              alt=""
              width={297}
              height={454}
              unoptimized
              className="h-10 w-auto"
            />
            <span className="text-xl font-bold text-ink">Campo</span>
          </Link>
          <Link
            href="/"
            className="flex min-h-12 items-center px-3 text-base font-medium text-ink-soft hover:text-ink"
          >
            Voltar ao sistema
          </Link>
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

      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-8">
        {perfil && !perfil.ativo ? (
          <section className="rounded-2xl border border-line bg-white p-6">
            <h1 className="text-2xl font-bold">Usuário desativado</h1>
            <p className="mt-2 text-lg text-ink-soft">
              Seu acesso foi desativado. Fale com o administrador da plataforma.
            </p>
          </section>
        ) : (
          children
        )}
      </main>
    </div>
  );
}
