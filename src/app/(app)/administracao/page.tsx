import Link from "next/link";
import { redirect } from "next/navigation";
import { getPerfilAtual } from "@/lib/perfil";

export default async function PaginaAdministracao() {
  const perfil = await getPerfilAtual();
  if (perfil?.papel !== "admin") redirect("/");

  return (
    <>
      <h1 className="text-3xl font-bold">Administração</h1>
      <p className="mt-2 text-lg text-ink-soft">
        Ajustes da plataforma, disponíveis só para administradores.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link
          href="/questionarios"
          className="rounded-2xl border border-line border-t-4 border-t-scot-ouro bg-white p-6 hover:border-brand-600 hover:border-t-scot-ouro"
        >
          <h2 className="text-xl font-semibold">Questionários</h2>
          <p className="mt-2 text-lg text-ink-soft">
            Criar, editar e publicar os questionários.
          </p>
        </Link>

        <Link
          href="/usuarios"
          className="rounded-2xl border border-line border-t-4 border-t-scot-ouro bg-white p-6 hover:border-brand-600 hover:border-t-scot-ouro"
        >
          <h2 className="text-xl font-semibold">Usuários</h2>
          <p className="mt-2 text-lg text-ink-soft">Nomes, iniciais e acessos.</p>
        </Link>

        <Link
          href="/administracao/importar-base"
          className="rounded-2xl border border-line border-t-4 border-t-scot-ouro bg-white p-6 hover:border-brand-600 hover:border-t-scot-ouro"
        >
          <h2 className="text-xl font-semibold">Importar base histórica</h2>
          <p className="mt-2 text-lg text-ink-soft">
            Trazer a planilha de propriedades das expedições anteriores, com prévia antes de gravar.
          </p>
        </Link>

        <Link
          href="/administracao/visitas-a-confirmar"
          className="rounded-2xl border border-line border-t-4 border-t-scot-ouro bg-white p-6 hover:border-brand-600 hover:border-t-scot-ouro"
        >
          <h2 className="text-xl font-semibold">Visitas a confirmar</h2>
          <p className="mt-2 text-lg text-ink-soft">
            Dizer de qual expedição foi cada visita que a planilha não especificou.
          </p>
        </Link>
      </div>
    </>
  );
}
