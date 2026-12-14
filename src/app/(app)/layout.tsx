import { getPerfilAtual } from "@/lib/perfil";
import { sair } from "../actions";
import { Menu } from "./menu";

export default async function LayoutAutenticado({
  children,
}: {
  children: React.ReactNode;
}) {
  const perfil = await getPerfilAtual();

  const itens = [
    { href: "/", texto: "Início" },
    { href: "/propriedades", texto: "Propriedades" },
    ...(perfil?.papel === "admin"
      ? [
          { href: "/questionarios", texto: "Questionários" },
          { href: "/usuarios", texto: "Usuários" },
        ]
      : []),
  ];

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex flex-wrap items-center justify-between gap-4 bg-brand-700 px-6 py-4 text-white">
        <div className="flex flex-wrap items-center gap-6">
          <span className="text-xl font-bold">Confina Brasil</span>
          {perfil?.ativo && <Menu itens={itens} />}
        </div>
        <form action={sair}>
          <button
            type="submit"
            className="min-h-12 cursor-pointer rounded-xl border border-white/40 px-5 text-base font-medium hover:bg-brand-800"
          >
            Sair
          </button>
        </form>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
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
