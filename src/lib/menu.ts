// Decide qual item do menu fica aceso para o endereço atual.

function dentroDe(caminho: string, base: string): boolean {
  return caminho === base || caminho.startsWith(`${base}/`);
}

// "/" só acende em "/"; os demais acendem na própria rota e em tudo que está dentro dela
// ("/propriedades" acende "/propriedades/abc", mas não "/propriedades-x").
// `tambem` são outras seções que pertencem a este item (Administração agrupa Questionários e Usuários).
export function itemAtivo(
  caminho: string,
  href: string,
  tambem: readonly string[] = [],
): boolean {
  if (href === "/") return caminho === "/";
  return dentroDe(caminho, href) || tambem.some((base) => dentroDe(caminho, base));
}
