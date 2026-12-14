import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPerfilAtual } from "@/lib/perfil";
import type { Perfil } from "@/lib/tipos";
import { LinhaUsuario } from "./linha-usuario";

export default async function PaginaUsuarios() {
  const perfil = await getPerfilAtual();
  if (perfil?.papel !== "admin") redirect("/");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("perfis")
    .select("id, email, nome, papel, ativo, iniciais")
    .order("nome");

  const usuarios = (data ?? []) as Perfil[];

  return (
    <>
      <h1 className="text-3xl font-bold">Usuários</h1>
      <p className="mt-2 text-lg text-ink-soft">
        As iniciais entram no nome dos arquivos Excel (ex.: 261214_Fazenda_CB26_
        <strong>dq</strong>.xlsx). Se ficarem em branco, o sistema usa a primeira
        letra do nome e do último sobrenome.
      </p>

      {error ? (
        <p
          role="alert"
          className="mt-6 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger"
        >
          Não foi possível carregar os usuários. Recarregue a página.
        </p>
      ) : (
        <ul className="mt-6 flex flex-col gap-4">
          {usuarios.map((u) => (
            <LinhaUsuario key={u.id} usuario={u} ehVoce={u.id === perfil.id} />
          ))}
        </ul>
      )}

      <section className="mt-10 rounded-2xl border border-line bg-white p-6">
        <h2 className="text-xl font-semibold">Como criar um novo usuário</h2>
        <ol className="mt-3 list-decimal space-y-1 pl-6 text-lg text-ink-soft">
          <li>
            No painel do Supabase, abra <strong>Authentication → Users</strong>.
          </li>
          <li>
            Clique em <strong>Add user → Create new user</strong>, informe e-mail
            e senha e marque <strong>Auto Confirm User</strong>.
          </li>
          <li>
            Volte aqui e recarregue a página: o novo usuário aparece na lista
            como Técnico, e você ajusta o nome e as iniciais.
          </li>
        </ol>
      </section>
    </>
  );
}
