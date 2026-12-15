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

// Dois nomes podem gerar o mesmo endereço ("Confina Brasil" e "confina-brasil"), e nomes sem letras
// latinas geram endereço vazio. A primeira mantém o endereço limpo; as demais ganham um sufixo do id.
export function slugsDasExpedicoes(
  expedicoes: { id: string; nome: string }[],
): Map<string, string> {
  const usados = new Set<string>();
  const resultado = new Map<string, string>();
  for (const { id, nome } of expedicoes) {
    const base = slugDeNome(nome);
    let slug = base;
    if (slug === "" || usados.has(slug)) {
      slug = `${base || "expedicao"}-${id.replace(/[^a-z0-9]/gi, "").slice(0, 6).toLowerCase()}`;
    }
    usados.add(slug);
    resultado.set(id, slug);
  }
  return resultado;
}

// Marca da expedição com o endereço já resolvido. Se o endereço não é o do nome, a expedição
// é uma repetida: visual neutro e sem a logo da outra.
export function marcaComSlug(nome: string, slug: string): MarcaExpedicao {
  const marca = marcaDaExpedicao(nome);
  if (marca.slug === slug) return marca;
  return { slug, rotulo: nome.trim(), logo: null };
}
