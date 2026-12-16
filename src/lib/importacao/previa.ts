// Prévia da importação (nada é gravado): contagens, bloqueios e avisos. Funções puras.
import type { LinhaImportacao } from "./montar.ts";

// O que o banco diz sobre códigos que já existem em `propriedades`.
export type SituacaoCodigo = { codigo: number; nome: string; veio_da_importacao: boolean };

export type Previa = {
  total: number;
  aCriar: number;
  jaExistem: number;
  conflitos: { codigo: number; nome: string }[];
  visitas: { expedicao: string; ano: number; quantidade: number }[];
  aConfirmar: { codigo: number; nome: string; ano: number }[];
  contatosNovos: number;
  contatosReaproveitados: number;
  avisos: { codigo: number; texto: string }[];
  erros: string[];
  podeImportar: boolean;
};

const A_CONFIRMAR = "A confirmar";

export function analisar(
  linhas: LinhaImportacao[],
  existentes: SituacaoCodigo[],
  errosDeLeitura: string[],
): Previa {
  const codigosDoArquivo = new Set(linhas.map((l) => l.codigo));
  const doArquivo = existentes.filter((e) => codigosDoArquivo.has(e.codigo));
  const conflitos = doArquivo.filter((e) => !e.veio_da_importacao).map(({ codigo, nome }) => ({ codigo, nome }));
  const ocupados = new Set(doArquivo.map((e) => e.codigo));
  const jaExistem = doArquivo.filter((e) => e.veio_da_importacao).length;
  const aCriar = linhas.filter((l) => !ocupados.has(l.codigo));

  // Visitas e "a confirmar": só das propriedades que serão criadas.
  const contagem = new Map<string, { expedicao: string; ano: number; quantidade: number }>();
  const aConfirmar: Previa["aConfirmar"] = [];
  for (const l of aCriar) {
    for (const v of l.visitas) {
      const expedicao = v.expedicao ?? A_CONFIRMAR;
      const chave = `${expedicao}|${v.ano}`;
      const atual = contagem.get(chave) ?? { expedicao, ano: v.ano, quantidade: 0 };
      atual.quantidade += 1;
      contagem.set(chave, atual);
      if (v.expedicao === null) aConfirmar.push({ codigo: l.codigo, nome: l.propriedade.nome, ano: v.ano });
    }
  }
  const visitas = [...contagem.values()].sort((a, b) => {
    if ((a.expedicao === A_CONFIRMAR) !== (b.expedicao === A_CONFIRMAR)) return a.expedicao === A_CONFIRMAR ? 1 : -1;
    return a.expedicao.localeCompare(b.expedicao) || a.ano - b.ano;
  });

  // Contatos: mesma pessoa = mesmo nome E algum celular ou e-mail normalizado igual.
  const vistos = new Map<string, Set<string>>(); // chave do nome -> meios já vistos
  let contatosNovos = 0;
  let contatosReaproveitados = 0;
  for (const l of aCriar) {
    if (!l.contato) continue;
    const meios = l.meios.filter((m) => m.tipo !== "fixo").map((m) => `${m.tipo}:${m.valor_normalizado}`);
    const anteriores = vistos.get(l.contato.chave);
    if (anteriores && meios.some((m) => anteriores.has(m))) contatosReaproveitados += 1;
    else contatosNovos += 1;
    const conjunto = anteriores ?? new Set<string>();
    meios.forEach((m) => conjunto.add(m));
    vistos.set(l.contato.chave, conjunto);
  }

  const avisos = linhas.flatMap((l) => l.avisos.map((texto) => ({ codigo: l.codigo, texto })));

  return {
    total: linhas.length,
    aCriar: aCriar.length,
    jaExistem,
    conflitos,
    visitas,
    aConfirmar,
    contatosNovos,
    contatosReaproveitados,
    avisos,
    erros: errosDeLeitura,
    podeImportar: errosDeLeitura.length === 0 && conflitos.length === 0 && aCriar.length > 0,
  };
}

export function emLotes<T>(itens: T[], tamanho: number): T[][] {
  const lotes: T[][] = [];
  for (let i = 0; i < itens.length; i += tamanho) lotes.push(itens.slice(i, i + tamanho));
  return lotes;
}
