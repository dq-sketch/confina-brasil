// Remove acentos e passa para minúsculas — usado em buscas e em nomes de arquivo.
export function semAcento(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

// Iniciais do técnico: primeira letra do primeiro nome + primeira letra do último sobrenome.
// "Daniel Quintana" -> "dq". Com nome único, usa as duas primeiras letras: "Maria" -> "ma".
export function iniciaisDoNome(nome: string): string {
  const palavras = semAcento(nome)
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  if (palavras.length === 0) return "";
  if (palavras.length === 1) return palavras[0].slice(0, 2);
  return palavras[0][0] + palavras[palavras.length - 1][0];
}

// Normaliza o que o administrador digitou: só letras minúsculas, até 4.
export function normalizarIniciais(valor: string): string {
  return semAcento(valor).replace(/[^a-z]/g, "").slice(0, 4);
}

// "Fazenda Boa Vista" -> "FazendaBoaVista" (sem acentos, espaços ou símbolos).
export function nomeParaArquivo(nome: string): string {
  const limpo = nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join("");
  return limpo || "SemNome";
}
