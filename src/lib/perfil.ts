import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Perfil } from "@/lib/tipos";

// Perfil de quem está logado. "cache" evita repetir a consulta na mesma página.
export const getPerfilAtual = cache(async (): Promise<Perfil | null> => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return null;

  const { data } = await supabase
    .from("perfis")
    .select("id, email, nome, papel, ativo, iniciais")
    .eq("id", userId)
    .maybeSingle();

  return (data as Perfil | null) ?? null;
});
