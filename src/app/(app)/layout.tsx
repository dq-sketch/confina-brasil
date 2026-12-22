import { getPerfilAtual } from "@/lib/perfil";
import { Cabecalho } from "./cabecalho";
import type { ItemMenu } from "./menu";

export default async function LayoutAutenticado({
  children,
}: {
  children: React.ReactNode;
}) {
  const perfil = await getPerfilAtual();

  const itens: ItemMenu[] = [
    { href: "/", texto: "Início" },
    { href: "/propriedades", texto: "Propriedades" },
    { href: "/expedicoes", texto: "Expedições" },
    { href: "/campo", texto: "Coletar" },
    ...(perfil?.papel === "admin"
      ? [
          {
            href: "/administracao",
            texto: "Administração",
            tambem: ["/questionarios", "/usuarios"],
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-1 flex-col">
      <Cabecalho itens={itens} mostrarMenu={!!perfil?.ativo} />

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
