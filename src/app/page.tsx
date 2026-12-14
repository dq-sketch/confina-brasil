import { createClient } from "@/lib/supabase/server";
import { sair } from "./actions";

export default async function Inicio() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;

  // O perfil só existe depois que o banco recebe o SQL inicial (supabase/migrations).
  const { data: perfil } = await supabase
    .from("perfis")
    .select("nome, papel")
    .eq("id", userId ?? "")
    .maybeSingle();

  const email = claims?.claims.email as string | undefined;
  const nome = perfil?.nome || email || "usuário";
  const papel = perfil?.papel === "admin" ? "Administrador" : "Técnico";

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between bg-brand-700 px-6 py-4 text-white">
        <h1 className="text-xl font-bold">Confina Brasil</h1>
        <form action={sair}>
          <button
            type="submit"
            className="min-h-12 cursor-pointer rounded-xl border border-white/40 px-5 text-base font-medium hover:bg-brand-800"
          >
            Sair
          </button>
        </form>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
        <h2 className="text-3xl font-bold">Olá, {nome}</h2>
        <p className="mt-2 text-lg text-ink-soft">
          {perfil ? `Perfil: ${papel}` : "Perfil ainda não configurado no banco."}
        </p>

        <section className="mt-8 rounded-2xl border border-line bg-white p-6">
          <h3 className="text-xl font-semibold">Fundação funcionando</h3>
          <p className="mt-2 text-lg text-ink-soft">
            Login, sessão e conexão com o banco estão ativos. Propriedades e
            questionários serão adicionados nas próximas etapas.
          </p>
        </section>
      </main>
    </div>
  );
}
