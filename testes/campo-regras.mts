import assert from "node:assert/strict";
import {
  edicaoDoCampo,
  itensDaVisita,
  podeConcluirVisita,
  situacaoNaEdicao,
  type Ficha,
  type QuestionarioDoCampo,
  type VisitaDaFazenda,
} from "../src/lib/campo/regras.ts";

// Dados INVENTADOS.

// ---- edição de campo: maior ano entre as ativas ----
assert.deepEqual(edicaoDoCampo([{ id: "a", ano: 2024, ativa: true }, { id: "b", ano: 2026, ativa: true }, { id: "c", ano: 2025, ativa: true }]), { id: "b", ano: 2026, ativa: true });
assert.equal(edicaoDoCampo([{ id: "a", ano: 2024, ativa: true }, { id: "b", ano: 2026, ativa: false }])?.id, "a");
assert.equal(edicaoDoCampo([{ id: "b", ano: 2026, ativa: false }]), null);
assert.equal(edicaoDoCampo([]), null);

// ---- itens da visita ----
const q = (id: string, em_campo: boolean, versoes: [string, number, boolean][]): QuestionarioDoCampo => ({
  id, nome: `Q ${id}`, em_campo, versoes: versoes.map(([vid, numero, publicada]) => ({ id: vid, numero, publicada })),
});
const ficha = (id: string, versao_id: string, status: Ficha["status"]): Ficha => ({ id, versao_id, status, respostas: {} });
{
  const itens = itensDaVisita(
    [
      q("A", true, [["A1", 1, true], ["A2", 2, true], ["A3", 3, false]]),
      q("B", true, [["B1", 1, false]]), // sem publicada e sem ficha: some
      q("C", false, [["C1", 1, true]]), // não é de campo: some
      q("D", true, [["D1", 1, true]]),
    ],
    [],
  );
  assert.deepEqual(itens.map((i) => [i.questionarioId, i.versaoId, i.status]), [["A", "A2", "nao_iniciada"], ["D", "D1", "nao_iniciada"]]);
}
{
  // a ficha fixa a versão, mesmo que outra tenha sido publicada depois
  const itens = itensDaVisita(
    [q("A", true, [["A1", 1, true], ["A2", 2, true]]), q("D", true, [["D1", 1, true]])],
    [ficha("f1", "A1", "em_andamento"), ficha("f2", "D1", "concluida")],
  );
  assert.deepEqual(itens.map((i) => [i.versaoId, i.status, i.ficha?.id]), [["A1", "em_andamento", "f1"], ["D1", "concluida", "f2"]]);
}
{
  // ficha de questionário que deixou de ser "em campo" ainda aparece (o trabalho já feito não some)
  const itens = itensDaVisita([q("C", false, [["C1", 1, true]])], [ficha("f9", "C1", "em_andamento")]);
  assert.equal(itens.length, 1);
}

// ---- concluir visita ----
assert.equal(podeConcluirVisita([]), false);
assert.equal(podeConcluirVisita(itensDaVisita([q("A", true, [["A1", 1, true]])], [ficha("f", "A1", "em_andamento")])), false);
assert.equal(podeConcluirVisita(itensDaVisita([q("A", true, [["A1", 1, true]])], [ficha("f", "A1", "concluida")])), true);
assert.equal(
  podeConcluirVisita(itensDaVisita([q("A", true, [["A1", 1, true]]), q("B", true, [["B1", 1, true]])], [ficha("f", "A1", "concluida")])),
  false,
);

// ---- situação da fazenda na edição ----
const v = (o: Partial<VisitaDaFazenda> & { id: string }): VisitaDaFazenda => ({
  edicao_id: "E26", origem: "campo", status: "em_andamento", tecnico_id: null, tecnico_nome: null, ...o,
});
assert.deepEqual(situacaoNaEdicao([], "E26", "eu"), { acao: "nova" });
assert.deepEqual(situacaoNaEdicao([v({ id: "v1", tecnico_id: "eu" })], "E26", "eu"), { acao: "continuar", visitaId: "v1" });
assert.deepEqual(situacaoNaEdicao([v({ id: "v2", origem: "historica", status: "concluida" })], "E26", "eu"), { acao: "retomar", visitaId: "v2" });
assert.deepEqual(situacaoNaEdicao([v({ id: "v3", origem: "historica", tecnico_id: "eu" })], "E26", "eu"), { acao: "continuar", visitaId: "v3" });
assert.deepEqual(situacaoNaEdicao([v({ id: "v4", tecnico_id: "outro", tecnico_nome: "Fulana" })], "E26", "eu"), { acao: "ocupada", por: "Fulana" });
assert.deepEqual(situacaoNaEdicao([v({ id: "v5", tecnico_id: "outro" })], "E26", "eu"), { acao: "ocupada", por: null });
assert.deepEqual(situacaoNaEdicao([v({ id: "v6", status: "concluida", tecnico_id: "outro" })], "E26", "eu"), { acao: "concluida", visitaId: "v6" });
assert.deepEqual(situacaoNaEdicao([v({ id: "v7", origem: "historica", status: "concluida", tecnico_id: "eu" })], "E26", "eu"), { acao: "concluida", visitaId: "v7" });
// visita "a confirmar" e de outra edição não interferem
assert.deepEqual(situacaoNaEdicao([v({ id: "v8", edicao_id: null, origem: "historica", status: "concluida" }), v({ id: "v9", edicao_id: "E25", origem: "historica", status: "concluida" })], "E26", "eu"), { acao: "nova" });
// histórica sem técnico tem prioridade sobre "nova" mesmo havendo outras visitas de outras edições
assert.deepEqual(situacaoNaEdicao([v({ id: "v10", edicao_id: "E25", origem: "historica", status: "concluida" }), v({ id: "v11", origem: "historica", status: "concluida" })], "E26", "eu"), { acao: "retomar", visitaId: "v11" });
console.log("ok");
