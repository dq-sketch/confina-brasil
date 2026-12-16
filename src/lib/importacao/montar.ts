// Transforma uma linha da planilha histórica no que o banco recebe: propriedade, contato, meios de contato,
// visitas históricas e avisos. Função pura: sem banco, sem arquivo.
import { atividadesDe, chaveNome, limpar, meiosDe, numeroOuNulo, type MeioContato } from "./normalizar.ts";
import type { LinhaBruta } from "./planilha.ts";

export type EdicaoConhecida = { expedicao: string; ano: number };

// `expedicao: null` = "a confirmar" (a planilha não diz qual das duas expedições foi).
export type VisitaHistorica = {
  ano: number;
  expedicao: string | null;
  modalidade: "presencial" | "remoto";
};

export type LinhaImportacao = {
  linha_planilha: number;
  codigo: number;
  propriedade: {
    nome: string;
    endereco: string | null;
    complemento: string | null;
    bairro: string | null;
    cep: string | null;
    cidade: string | null;
    uf: string | null;
    link_localizacao: string | null;
    telefone_fazenda: string | null;
    observacoes: string | null;
    // Campos antigos do cadastro (telas atuais): vêm do contato principal.
    responsavel: string | null;
    telefone: string | null;
    celular: string | null;
    email: string | null;
    atividades: string[];
    atividades_original: string | null;
    capacidade_estatica: number | null;
    capacidade_estatica_original: string | null;
    numero_matrizes: number | null;
    numero_matrizes_original: string | null;
  };
  contato: {
    nome: string;
    chave: string;
    cargo: string | null;
    sexo: "M" | "F" | null;
    idade: number | null;
    idade_ano: number | null;
    escolaridade: string | null;
  } | null;
  meios: MeioContato[];
  visitas: VisitaHistorica[];
  avisos: string[];
  bruto: Record<string, string | number | null>;
};

const ANO_DA_PLANILHA = 2025; // arquivo "250930_…": a idade foi informada nesse ano
const ANOS = [2020, 2021, 2022, 2023, 2024, 2025, 2026];
const CONFINA = "Confina Brasil";
const CIRCUITO_CRIA = "Circuito Cria";
const EXPEDICOES_DA_LINHA: Record<string, string | null> = {
  "Confina Brasil": CONFINA,
  "Circuito Cria": CIRCUITO_CRIA,
  "Ordenha Brasil": "Ordenha Brasil",
  "CB & CC": null, // visitada pelas duas: de 2024 em diante, a confirmar
};

// Texto como veio (aparado), guardando também o que não é número ("Não informada", "TIP"); "-" e vazio viram null.
function textoOriginal(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const texto = String(v).replace(/\s+/g, " ").trim();
  return texto === "" || ["-", "–", "´-"].includes(texto) ? null : texto;
}

function visitasDaLinha(
  celulas: LinhaBruta["celulas"],
  edicoes: EdicaoConhecida[],
  avisos: string[],
): VisitaHistorica[] {
  const expedicaoDaLinha = limpar(celulas["Expedição"]);
  const visitas: VisitaHistorica[] = [];
  const temEdicao = (expedicao: string, ano: number) => edicoes.some((e) => e.expedicao === expedicao && e.ano === ano);

  function adicionar(ano: number, expedicao: string | null, modalidade: VisitaHistorica["modalidade"]) {
    if (expedicao !== null && !temEdicao(expedicao, ano)) {
      avisos.push(`Ano ${ano}: "${expedicao}" não tem edição cadastrada nesse ano; a marca não virou visita.`);
      return;
    }
    visitas.push({ ano, expedicao, modalidade });
  }

  for (const ano of ANOS) {
    const marca = textoOriginal(celulas[String(ano)]);
    if (marca === null) continue;
    const m = marca.toLowerCase();

    if (m === "cc") {
      adicionar(ano, CIRCUITO_CRIA, "presencial");
    } else if (m === "cb & cc") {
      adicionar(ano, CONFINA, "presencial");
      adicionar(ano, CIRCUITO_CRIA, "presencial");
    } else if (m === "x" || m === "remoto") {
      const modalidade = m === "x" ? "presencial" : "remoto";
      if (ano < 2024) {
        if (expedicaoDaLinha !== CONFINA) {
          avisos.push(
            `Ano ${ano}: antes de 2024 só existia a Confina Brasil; a visita foi registrada como Confina Brasil (a linha diz "${expedicaoDaLinha ?? "sem expedição"}").`,
          );
        }
        adicionar(ano, CONFINA, modalidade);
      } else if (expedicaoDaLinha !== null && expedicaoDaLinha in EXPEDICOES_DA_LINHA) {
        adicionar(ano, EXPEDICOES_DA_LINHA[expedicaoDaLinha], modalidade);
      } else {
        avisos.push(`Ano ${ano}: a expedição da linha ("${expedicaoDaLinha ?? "vazia"}") não é conhecida; visita marcada como "a confirmar".`);
        adicionar(ano, null, modalidade);
      }
    } else {
      avisos.push(`Ano ${ano}: marca "${marca}" não reconhecida; não virou visita.`);
    }
  }
  return visitas;
}

export function montarLinha(bruta: LinhaBruta, edicoes: EdicaoConhecida[]): LinhaImportacao {
  const c = bruta.celulas;
  const avisos: string[] = [];

  // ---- propriedade ----
  let nome = limpar(c["Propriedade"]);
  if (nome === null) {
    nome = `(sem nome — ID ${bruta.codigo})`;
    avisos.push("Propriedade sem nome; usado um nome provisório.");
  }

  let uf: string | null = null;
  const ufTexto = limpar(c["UF"]);
  if (ufTexto !== null) {
    if (/^[A-Za-z]{2}$/.test(ufTexto)) uf = ufTexto.toUpperCase();
    else avisos.push(`UF "${ufTexto}" não é uma sigla de 2 letras; ficou vazia.`);
  }

  const atividades = atividadesDe(c["Atividades"]);
  if (atividades.naoReconhecidas.length > 0) {
    avisos.push(`Atividades não reconhecidas: ${atividades.naoReconhecidas.join(", ")} (o texto original foi guardado).`);
  }

  // ---- contato e meios ----
  const meios = [
    ...meiosDe("celular", c["Telefone celular"]),
    ...meiosDe("fixo", c["Telefone fixo"]),
    ...meiosDe("email", c["Endereço eletrônico (e-mail)"]),
  ];
  const primeiro = (tipo: MeioContato["tipo"]) => meios.find((m) => m.tipo === tipo)?.valor ?? null;

  let contato: LinhaImportacao["contato"] = null;
  const nomePessoa = limpar(c["Nome Completo"]);
  if (nomePessoa === null) {
    avisos.push("Sem nome de pessoa; nenhum contato foi criado.");
  } else {
    const sexoTexto = limpar(c["Sexo"])?.toUpperCase() ?? null;
    const idadeNumero = numeroOuNulo(c["Idade"]);
    const idade = idadeNumero !== null && Number.isInteger(idadeNumero) && idadeNumero >= 0 && idadeNumero <= 130 ? idadeNumero : null;
    contato = {
      nome: nomePessoa,
      chave: chaveNome(nomePessoa),
      cargo: limpar(c["Cargo"]),
      sexo: sexoTexto === "M" || sexoTexto === "F" ? sexoTexto : null,
      idade,
      idade_ano: idade === null ? null : ANO_DA_PLANILHA,
      escolaridade: limpar(c["Escolaridade"]),
    };
  }

  return {
    linha_planilha: bruta.linhaPlanilha,
    codigo: bruta.codigo,
    propriedade: {
      nome,
      endereco: limpar(c["Endereço da fazenda"]),
      complemento: limpar(c["Complemento"]),
      bairro: limpar(c["Bairro"]),
      cep: limpar(c["CEP"]),
      cidade: limpar(c["Cidade"]),
      uf,
      link_localizacao: limpar(c["Localização"]),
      telefone_fazenda: limpar(c["Contato da fazenda"]),
      observacoes: limpar(c["Observação"]),
      responsavel: contato?.nome ?? null,
      telefone: primeiro("fixo"),
      celular: primeiro("celular"),
      email: primeiro("email"),
      atividades: atividades.lista,
      atividades_original: textoOriginal(c["Atividades"]),
      capacidade_estatica: numeroOuNulo(c["Capacidade estática"]),
      capacidade_estatica_original: textoOriginal(c["Capacidade estática"]),
      numero_matrizes: numeroOuNulo(c["Nº de matrizes"]),
      numero_matrizes_original: textoOriginal(c["Nº de matrizes"]),
    },
    contato,
    meios,
    visitas: visitasDaLinha(c, edicoes, avisos),
    avisos,
    bruto: { ...c },
  };
}
