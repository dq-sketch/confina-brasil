"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [entrando, setEntrando] = useState(false);

  async function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setEntrando(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: senha,
      });

      if (error) {
        setErro(
          error.message === "Invalid login credentials"
            ? "E-mail ou senha incorretos."
            : "Não foi possível entrar. Tente novamente.",
        );
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setErro("Sem conexão com a internet. O primeiro acesso precisa de internet.");
    } finally {
      setEntrando(false);
    }
  }

  return (
    <form onSubmit={entrar} className="mt-8 flex flex-col gap-5">
      <label className="flex flex-col gap-2 text-lg font-medium">
        E-mail
        <input
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-h-14 rounded-xl border border-line px-4 text-lg font-normal focus:border-brand-600 focus:outline-2 focus:outline-brand-600"
        />
      </label>

      <label className="flex flex-col gap-2 text-lg font-medium">
        Senha
        <input
          type="password"
          autoComplete="current-password"
          required
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          className="min-h-14 rounded-xl border border-line px-4 text-lg font-normal focus:border-brand-600 focus:outline-2 focus:outline-brand-600"
        />
      </label>

      {erro && (
        <p
          role="alert"
          className="rounded-xl bg-danger-soft px-4 py-3 text-base text-danger"
        >
          {erro}
        </p>
      )}

      <button
        type="submit"
        disabled={entrando}
        className="min-h-14 cursor-pointer rounded-xl bg-brand-700 text-lg font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {entrando ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
