// Identidade de cada expedição: o nome vem do banco; cor e logo vêm daqui (por "slug").
// Expedição nova, ainda sem registro neste arquivo, usa o visual neutro da Scot e não tem logo.

export type MarcaExpedicao = {
  slug: string;
  rotulo: string;
  logo: string | null;
};

const MARCAS: Record<string, { rotulo: string; logo: string }> = {
  "confina-brasil": { rotulo: "Confina Brasil", logo: "/marcas/confina-horizontal.png" },
  "circuito-cria": { rotulo: "Circuito Cria", logo: "/marcas/cria-completa.png" },
  "ordenha-brasil": { rotulo: "Ordenha Brasil", logo: "/marcas/ordenha-horizontal.png" },
};

// Os slugs que têm cor própria no globals.css ([data-expedicao="…"]).
export const EXPEDICOES_COM_MARCA: readonly string[] = Object.keys(MARCAS);

// "Circuito Cria " -> "circuito-cria"; sem acentos, só letras, números e hífens.
export function slugDeNome(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function marcaDaExpedicao(nome: string): MarcaExpedicao {
  const slug = slugDeNome(nome);
  const marca = MARCAS[slug];
  if (marca) return { slug, rotulo: marca.rotulo, logo: marca.logo };
  return { slug, rotulo: nome.trim(), logo: null };
}

// Resumo das edições de uma expedição: "7 edições · desde 2020".
export function textoEdicoes(anos: number[]): string {
  if (anos.length === 0) return "Nenhuma edição ainda";
  const desde = Math.min(...anos);
  if (anos.length === 1) return `1 edição · ${desde}`;
  return `${anos.length} edições · desde ${desde}`;
}
