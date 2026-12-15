import Link from "next/link";
import { redirect } from "next/navigation";
import { getPerfilAtual } from "@/lib/perfil";
import { Importador } from "./importador";

export default async function PaginaImportarBase() {
  const perfil = await getPerfilAtual();
  if (perfil?.papel !== "admin") redirect("/");

  return (
    <>
      <h1 className="text-3xl font-bold">Importar base histórica</h1>
      <p className="mt-2 text-lg text-ink-soft">
        Traz para a plataforma a planilha de propriedades das expedições anteriores: propriedades com os
        códigos originais, contatos e as visitas de cada ano. Nada é apagado nem sobrescrito, e repetir a
        importação é seguro: o que já entrou não é duplicado.
      </p>

      <section className="mt-8 rounded-2xl border border-line bg-white p-5">
        <h2 className="text-xl font-semibold">1. Guarde um backup</h2>
        <p className="mt-2 text-lg text-ink-soft">
          Antes de importar, baixe a planilha geral de propriedades (botão na lista de propriedades).
        </p>
        <Link
          href="/propriedades"
          className="mt-4 inline-flex min-h-14 items-center rounded-xl border border-line bg-white px-6 text-lg font-semibold hover:border-brand-600"
        >
          Baixar planilha geral
        </Link>
      </section>

      <section className="mt-6 rounded-2xl border border-line bg-white p-5">
        <h2 className="text-xl font-semibold">2. Escolha a planilha e confira a prévia</h2>
        <Importador />
      </section>
    </>
  );
}
