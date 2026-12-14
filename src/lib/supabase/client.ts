import { createBrowserClient } from "@supabase/ssr";

// Cliente usado nas telas (navegador / tablet).
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
