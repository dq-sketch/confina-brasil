import Link from "next/link";
import { getPerfilAtual } from "@/lib/perfil";

export default async function Inicio() {
  const perfil = await getPerfilAtual();
  const nome = perfil?.nome || perfil?.email || "usuário";
  const admin = perfil?.papel === "admin";

  return (
    <>
      <h1 className="text-3xl font-bold">Olá, {nome}</h1>
      <p className="mt-2 text-lg text-ink-soft">
        {perfil
          ? `Perfil: ${admin ? "Administrador" : "Técnico"}`
          : "Perfil ainda não configurado no banco."}
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link
          href="/propriedades"
          className="rounded-2xl border border-line bg-white p-6 hover:border-brand-600"
        >
          <h2 className="text-xl font-semibold">Propriedades</h2>
          <p className="mt-2 text-lg text-ink-soft">
            Consultar, cadastrar e corrigir as propriedades visitadas.
          </p>
        </Link>

        {admin && (
          <Link
            href="/questionarios"
            className="rounded-2xl border border-line bg-white p-6 hover:border-brand-600"
          >
            <h2 className="text-xl font-semibold">Questionários</h2>
            <p className="mt-2 text-lg text-ink-soft">
              Ver e testar os questionários aplicados nas visitas.
            </p>
          </Link>
        )}

        {admin && (
          <Link
            href="/usuarios"
            className="rounded-2xl border border-line bg-white p-6 hover:border-brand-600"
          >
            <h2 className="text-xl font-semibold">Usuários</h2>
            <p className="mt-2 text-lg text-ink-soft">
              Gerenciar nomes, iniciais, perfis e acessos da equipe.
            </p>
          </Link>
        )}
      </div>
    </>
  );
}
