// Modelo de um questionário. Fica guardado no banco como JSON, por isso pode ser
// editado na área administrativa sem mexer no código.

export type Opcao = {
  id: string;
  rotulo: string;
  excludente?: boolean; // marcar esta desmarca as outras (ex.: "Nenhum")
  pedeTexto?: boolean; // abre um campo de texto (ex.: "Outro: ____")
  rotuloTexto?: string;
};

export type TipoCampo =
  | "texto"
  | "numero"
  | "percentual"
  | "moeda"
  | "ano"
  | "telefone"
  | "email";

export type Campo = {
  id: string;
  rotulo: string;
  tipo: TipoCampo;
  unidade?: string;
};

export type TipoColuna =
  | "numero"
  | "percentual"
  | "moeda"
  | "texto"
  | "marcar"
  | "escolha"
  | "soma";

export type Coluna = {
  id: string;
  rotulo: string;
  tipo: TipoColuna;
  grupo?: string; // título que agrupa várias colunas (ex.: "Machos")
  unidade?: string;
  opcoes?: string[]; // para tipo "escolha"
  somaDe?: string[]; // para tipo "soma": ids das colunas somadas
};

export type Linha = { id: string; rotulo: string };

export type Condicao = {
  pergunta: string; // id da pergunta que decide
  op: "igual" | "diferente" | "contem" | "preenchida" | "vazia";
  valor?: string; // id da opção
};

type Base = {
  id: string;
  numero?: string;
  enunciado: string;
  ajuda?: string;
  obrigatoria?: boolean;
  exibirSe?: Condicao;
};

export type Pergunta = Base &
  (
    | { tipo: "texto" | "textoLongo" | "data" | "telefone" | "email" | "uf" | "simNao" }
    | { tipo: "numero" | "percentual" | "moeda" | "ano"; unidade?: string }
    | { tipo: "escolhaUnica" | "multiplaEscolha"; opcoes: Opcao[] }
    | {
        tipo: "ranking";
        opcoes: Opcao[];
        posicoes?: number; // quantas posições o entrevistado deve ordenar
        comPercentual?: boolean;
      }
    | { tipo: "campos"; campos: Campo[]; somaDeve?: number }
    | {
        tipo: "tabela";
        linhas: Linha[];
        colunas: Coluna[];
        linhasLivres?: number; // linhas em que o técnico digita o nome
        rotuloLinhaLivre?: string;
        excludente?: string; // ex.: "Não realizo."
      }
    | {
        tipo: "escala";
        afirmacoes: Linha[];
        min: number;
        max: number;
        rotuloMin?: string;
        rotuloMax?: string;
      }
    | { tipo: "bloco"; subperguntas: Pergunta[] }
  );

export type TipoPergunta = Pergunta["tipo"];

export type Secao = {
  id: string;
  titulo: string;
  descricao?: string;
  perguntas: Pergunta[];
};

export type Questionario = { secoes: Secao[] };

// ---- Formato das respostas (um objeto: id da pergunta -> resposta) ----
export type RespostaUnica = { op: string; texto?: string };
export type RespostaMultipla = { ops: string[]; textos?: Record<string, string> };
export type RespostaRanking = {
  pos: Record<string, number>;
  pct?: Record<string, string>;
  textos?: Record<string, string>;
};
export type RespostaTabela = {
  cel: Record<string, string | boolean>; // chave: "linha|coluna"
  rotulos?: Record<string, string>; // nomes digitados nas linhas livres
  excl?: boolean;
};
export type Respostas = Record<string, unknown>;
