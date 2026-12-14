"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { iniciaisDoNome, normalizarIniciais } from "@/lib/texto";
import type { Papel, Perfil } from "@/lib/tipos";

const CAMPO =
  "min-h-14 rounded-xl border border-line bg-white px-4 text-lg font-normal focus:border-brand-600 focus:outline-2 focus:outline-brand-600 disabled:bg-surface disabled:text-ink-soft";

export function LinhaUsuario({
  usuario,
  ehVoce,
}: {
  usuario: Perfil;
  ehVoce: boolean;
}) {
  const router = useRouter();
  const [nome, setNome] = useState(usuario.nome);
  const [iniciais, setIniciais] = useState(usuario.iniciais ?? "");
  const [papel, setPapel] = useState<Papel>(usuario.papel);
  const [ativo, setAtivo] = useState(usuario.ativo);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  async function salvar() {
    setErro(null);
    setAviso(null);
    setSalvando(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("perfis")
        .update({
          nome: nome.trim(),
          iniciais: iniciais === "" ? null : iniciais,
          papel,
          ativo,
        })
        .eq("id", usuario.id);
      if (error) throw error;
      setAviso("Salvo.");
      router.refresh();
    } catch {
      setErro("Não foi possível salvar. Verifique a conexão e tente novamente.");
    } finally {
      setSalvando(false);
    }
  }

  const sugestao = iniciaisDoNome(nome);

  return (
    <li className="rounded-2xl border border-line bg-white p-5">
      <p className="text-base text-ink-soft">
        {usuario.email}
        {ehVoce && " · você"}
      </p>

      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex flex-col gap-2 text-lg font-medium sm:col-span-2">
          Nome
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className={CAMPO}
          />
        </label>

        <label className="flex flex-col gap-2 text-lg font-medium">
          Iniciais
          <input
            value={iniciais}
            maxLength={4}
            placeholder={sugestao || "ex.: dq"}
            onChange={(e) => setIniciais(normalizarIniciais(e.target.value))}
            className={CAMPO}
          />
        </label>

        <label className="flex flex-col gap-2 text-lg font-medium">
          Perfil
          <select
            value={papel}
            disabled={ehVoce}
            onChange={(e) => setPapel(e.target.value as Papel)}
            className={CAMPO}
          >
            <option value="tecnico">Técnico</option>
            <option value="admin">Administrador</option>
          </select>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <label className="flex min-h-14 items-center gap-3 text-lg">
          <input
            type="checkbox"
            checked={ativo}
            disabled={ehVoce}
            onChange={(e) => setAtivo(e.target.checked)}
            className="size-6 accent-brand-700"
          />
          Acesso ativo
        </label>

        <button
          type="button"
          onClick={salvar}
          disabled={salvando}
          className="min-h-14 cursor-pointer rounded-xl bg-brand-700 px-8 text-lg font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {salvando ? "Salvando..." : "Salvar"}
        </button>

        {erro && (
          <p role="alert" className="text-base text-danger">
            {erro}
          </p>
        )}
        {aviso && (
          <p role="status" className="text-base text-brand-800">
            {aviso}
          </p>
        )}
      </div>

      {ehVoce && (
        <p className="mt-3 text-base text-ink-soft">
          Você não pode alterar o próprio perfil nem desativar o próprio acesso.
        </p>
      )}
    </li>
  );
}
