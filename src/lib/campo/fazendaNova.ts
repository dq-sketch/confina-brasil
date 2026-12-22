// Validação do cadastro rápido de fazenda nova no campo e aviso de possível duplicata.
import { semAcento } from "../texto.ts";

export type DadosFazendaNova = {
  nome: string;
  cidade: string;
  uf: string;
  contatoNome: string;
  contatoCelular: string;
};

export type ResultadoFazendaNova =
  | { ok: true; dados: DadosFazendaNova }
  | { ok: false; erros: Partial<Record<keyof DadosFazendaNova, string>> };

export function validarFazendaNova(d: DadosFazendaNova): ResultadoFazendaNova {
  const dados: DadosFazendaNova = {
    nome: d.nome.trim(),
    cidade: d.cidade.trim(),
    uf: d.uf.trim().toUpperCase(),
    contatoNome: d.contatoNome.trim(),
    contatoCelular: d.contatoCelular.trim(),
  };
  const erros: Partial<Record<keyof DadosFazendaNova, string>> = {};
  if (!dados.nome) erros.nome = "Informe o nome da fazenda.";
  if (!dados.contatoNome) erros.contatoNome = "Informe o nome do contato.";
  if (dados.uf && !/^[A-Z]{2}$/.test(dados.uf)) erros.uf = "A UF deve ter 2 letras (ex.: SP).";
  if (dados.contatoCelular) {
    const digitos = dados.contatoCelular.replace(/\D/g, "");
    if (!/^[0-9()+. -]+$/.test(dados.contatoCelular) || digitos.length < 8) {
      erros.contatoCelular = "Celular inválido. Use só números, ex.: (11) 90000-0000.";
    }
  }
  return Object.keys(erros).length > 0 ? { ok: false, erros } : { ok: true, dados };
}

function chave(nome: string): string {
  return semAcento(nome).replace(/\s+/g, " ").trim().toLowerCase();
}

// Fazendas já cadastradas com o mesmo nome (sem acento, caixa ou espaços duplicados).
export function possiveisDuplicadas<T extends { nome: string }>(nome: string, existentes: T[]): T[] {
  const k = chave(nome);
  if (!k) return [];
  return existentes.filter((e) => chave(e.nome) === k);
}

// Fazendas já carregadas + as cadastradas nesta sessão (a lista da página só é lida uma vez).
export function juntarFazendas<T extends { id: string }>(base: T[], extras: T[]): T[] {
  const ids = new Set(base.map((f) => f.id));
  return [...base, ...extras.filter((f) => !ids.has(f.id))];
}
