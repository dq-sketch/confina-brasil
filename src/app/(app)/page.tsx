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
          className="rounded-2xl border border-line border-t-4 border-t-scot-ouro bg-white p-6 hover:border-brand-600 hover:border-t-scot-ouro"
        >
          <h2 className="text-xl font-semibold">Propriedades</h2>
          <p className="mt-2 text-lg text-ink-soft">
            Consultar, cadastrar e corrigir as propriedades visitadas.
          </p>
        </Link>

        <Link
          href="/campo"
          className="rounded-2xl border border-line border-t-4 border-t-scot-ouro bg-white p-6 hover:border-brand-600 hover:border-t-scot-ouro"
        >
          <h2 className="text-xl font-semibold">Coletar visita</h2>
          <p className="mt-2 text-lg text-ink-soft">
            Iniciar uma visita, preencher os questionários e concluir.
          </p>
        </Link>

        <Link
          href="/expedicoes"
          className="rounded-2xl border border-line border-t-4 border-t-scot-ouro bg-white p-6 hover:border-brand-600 hover:border-t-scot-ouro"
        >
          <h2 className="text-xl font-semibold">Expedições</h2>
          <p className="mt-2 text-lg text-ink-soft">
            Confina Brasil, Circuito Cria, Ordenha Brasil e suas edições.
          </p>
        </Link>

        {admin && (
          <Link
            href="/administracao"
            className="rounded-2xl border border-line border-t-4 border-t-scot-ouro bg-white p-6 hover:border-brand-600 hover:border-t-scot-ouro"
          >
            <h2 className="text-xl font-semibold">Administração</h2>
            <p className="mt-2 text-lg text-ink-soft">
              Questionários, usuários e acessos da equipe.
            </p>
          </Link>
        )}
      </div>
    </>
  );
}
