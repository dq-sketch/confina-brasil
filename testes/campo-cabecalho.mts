import assert from "node:assert/strict";
import { MODELO_CONFINA_2026 } from "../src/lib/questionario/modelo-confina-2026.ts";
import { preencherCabecalho, type FonteDoCabecalho } from "../src/lib/campo/cabecalho.ts";
import type { Pergunta, Questionario } from "../src/lib/questionario/tipos.ts";

// Dados INVENTADOS.
const fonte = (o: Partial<FonteDoCabecalho> = {}): FonteDoCabecalho => ({
  propriedade: { nome: "Fazenda Exemplo", cidade: "Cidade X", uf: "SP", telefone: "(11) 3000-0000", celular: "(11) 90000-0001", email: "fazenda@exemplo.com", responsavel: "Responsavel Antigo" },
  contato: { nome: "Contato Principal", cargo: "Gerente", sexo: "F", idade: 41, escolaridade: "Ensino médio" },
  tecnicoNome: "Tecnica Exemplo",
  hoje: "2026-12-16",
  ...o,
});

const todas = (q: Questionario): Pergunta[] => q.secoes.flatMap((s) => s.perguntas);
const op = (id: string, rotulo: string) => {
  const p = todas(MODELO_CONFINA_2026).find((x) => x.id === id);
  if (!p || p.tipo !== "escolhaUnica") throw new Error("pergunta de escolha não encontrada: " + id);
  return p.opcoes.find((o) => o.rotulo === rotulo)!.id;
};

// ---- preenche pelos ids conhecidos, no formato que a tela usa ----
{
  const r = preencherCabecalho(MODELO_CONFINA_2026, fonte());
  assert.equal(r.id_data, "2026-12-16");
  assert.equal(r.id_entrevistador, "Tecnica Exemplo");
  assert.equal(r.id_nome, "Contato Principal");
  assert.equal(r.id_idade, "41");
  assert.equal(r.id_cargo, "Gerente");
  assert.equal(r.id_confinamento, "Fazenda Exemplo");
  assert.equal(r.id_telefone, "(11) 3000-0000");
  assert.equal(r.id_celular, "(11) 90000-0001");
  assert.equal(r.id_email, "fazenda@exemplo.com");
  assert.equal(r.id_cidade, "Cidade X");
  assert.equal(r.id_uf, "SP");
  assert.deepEqual(r.id_sexo, { op: op("id_sexo", "F") });
  assert.deepEqual(r.id_escolaridade, { op: op("id_escolaridade", "Ensino médio") });
  assert.equal(r.id_periodo, undefined); // não é do cadastro: fica para o técnico
}
// ---- rótulo desconhecido nunca é inventado ----
{
  const r = preencherCabecalho(MODELO_CONFINA_2026, fonte({ contato: { nome: "X", cargo: null, sexo: "outro", idade: null, escolaridade: "Mestrado em X" } }));
  assert.equal(r.id_escolaridade, undefined);
  assert.equal(r.id_sexo, undefined);
  assert.equal(r.id_idade, undefined);
  assert.equal(r.id_cargo, undefined);
}
// ---- escolaridade com acento/caixa diferente ainda casa ----
{
  const r = preencherCabecalho(MODELO_CONFINA_2026, fonte({ contato: { nome: "X", cargo: null, sexo: null, idade: null, escolaridade: "ensino MEDIO" } }));
  assert.deepEqual(r.id_escolaridade, { op: op("id_escolaridade", "Ensino médio") });
}
// ---- sem contato: usa o responsável antigo; celular cai no da fazenda ----
{
  const r = preencherCabecalho(MODELO_CONFINA_2026, fonte({ contato: null }));
  assert.equal(r.id_nome, "Responsavel Antigo");
  assert.equal(r.id_celular, "(11) 90000-0001");
  assert.equal(r.id_sexo, undefined);
}
// ---- valores vazios do cadastro não viram resposta ----
{
  const f = fonte();
  f.propriedade = { ...f.propriedade, telefone: null, email: "", cidade: null };
  const r = preencherCabecalho(MODELO_CONFINA_2026, f);
  assert.equal(r.id_telefone, undefined);
  assert.equal(r.id_email, undefined);
  assert.equal(r.id_cidade, undefined);
}
// ---- questionário sem esses ids, ou só com alguns ----
assert.deepEqual(preencherCabecalho({ secoes: [{ id: "s", titulo: "S", perguntas: [{ id: "p1", enunciado: "X", tipo: "texto" }] }] }, fonte()), {});
{
  const q: Questionario = { secoes: [{ id: "s", titulo: "S", perguntas: [{ id: "id_nome", enunciado: "Nome", tipo: "texto" }] }] };
  assert.deepEqual(preencherCabecalho(q, fonte()), { id_nome: "Contato Principal" });
}
console.log("ok");
