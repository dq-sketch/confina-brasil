import { sair } from "@/app/actions";
import { getPerfilAtual } from "@/lib/perfil";
import { CabecalhoCampo } from "./cabecalho-campo";

// Layout da área de campo: cabeçalho enxuto (sem o menu administrativo) e conteúdo estreito para tablet.
export default async function LayoutCampo({ children }: { children: React.ReactNode }) {
  const perfil = await getPerfilAtual();

  return (
    <div className="flex flex-1 flex-col">
      <CabecalhoCampo sair={sair} />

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
