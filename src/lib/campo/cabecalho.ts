// Pré-preenchimento do cabeçalho de identificação do questionário a partir do cadastro da fazenda,
// do contato principal e do técnico. Só vale ao CRIAR a ficha; depois o que o técnico digitou manda.
import { semAcento } from "../texto.ts";
import type { Opcao, Pergunta, Questionario, Respostas } from "../questionario/tipos.ts";

export type FonteDoCabecalho = {
  propriedade: {
    nome: string;
    cidade: string | null;
    uf: string | null;
    telefone: string | null;
    celular: string | null;
    email: string | null;
    responsavel: string | null;
  };
  contato: {
    nome: string;
    cargo: string | null;
    sexo: string | null;
    idade: number | null;
    escolaridade: string | null;
  } | null;
  tecnicoNome: string;
  hoje: string; // AAAA-MM-DD
};

function achar(q: Questionario, id: string): Pergunta | undefined {
  for (const s of q.secoes) {
    for (const p of s.perguntas) {
      if (p.id === id) return p;
      if (p.tipo === "bloco") {
        const dentro = p.subperguntas.find((x) => x.id === id);
        if (dentro) return dentro;
      }
    }
  }
  return undefined;
}

const vazio = (v: string | null | undefined): v is null | undefined | "" => v === null || v === undefined || v.trim() === "";

function opcaoPorRotulo(p: Pergunta, rotulo: string | null | undefined): { op: string } | undefined {
  if (p.tipo !== "escolhaUnica" || vazio(rotulo)) return undefined;
  const alvo = semAcento(rotulo.trim());
  const o = (p.opcoes as Opcao[]).find((x) => semAcento(x.rotulo.trim()) === alvo);
  return o ? { op: o.id } : undefined;
}

export function preencherCabecalho(definicao: Questionario, fonte: FonteDoCabecalho): Respostas {
  const { propriedade: f, contato: c } = fonte;
  const respostas: Respostas = {};
  const texto = (id: string, valor: string | null | undefined) => {
    if (vazio(valor) || !achar(definicao, id)) return;
    respostas[id] = valor.trim();
  };

  texto("id_data", fonte.hoje);
  texto("id_entrevistador", fonte.tecnicoNome);
  texto("id_nome", c?.nome ?? f.responsavel);
  texto("id_idade", c?.idade === null || c?.idade === undefined ? null : String(c.idade));
  texto("id_cargo", c?.cargo);
  texto("id_confinamento", f.nome);
  texto("id_telefone", f.telefone);
  texto("id_celular", f.celular);
  texto("id_email", f.email);
  texto("id_cidade", f.cidade);
  texto("id_uf", f.uf);

  const sexo = achar(definicao, "id_sexo");
  const s = sexo ? opcaoPorRotulo(sexo, c?.sexo) : undefined;
  if (s) respostas.id_sexo = s;
  const esc = achar(definicao, "id_escolaridade");
  const e = esc ? opcaoPorRotulo(esc, c?.escolaridade) : undefined;
  if (e) respostas.id_escolaridade = e;

  return respostas;
}
