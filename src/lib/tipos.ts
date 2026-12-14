export type Papel = "admin" | "tecnico";

export type Perfil = {
  id: string;
  email: string | null;
  nome: string;
  papel: Papel;
  ativo: boolean;
  iniciais: string | null;
};

export type Propriedade = {
  id: string;
  codigo: number;
  nome: string;
  responsavel: string | null;
  telefone: string | null;
  celular: string | null;
  email: string | null;
  cidade: string | null;
  uf: string | null;
  latitude: number | null;
  longitude: number | null;
  observacoes: string | null;
  criado_por: string;
  criado_em: string;
  atualizado_em: string;
};

// Campos que o técnico preenche ao cadastrar ou corrigir uma propriedade.
export type PropriedadeEditavel = Pick<
  Propriedade,
  | "nome"
  | "responsavel"
  | "telefone"
  | "celular"
  | "email"
  | "cidade"
  | "uf"
  | "latitude"
  | "longitude"
  | "observacoes"
>;
