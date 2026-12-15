import assert from "node:assert/strict";
import {
  ErroEdicao,
  camposNovoQuestionario,
  criarQuestionario,
  duplicarQuestionario,
  exigirLinhas,
  mensagemDeErro,
  proximoNumero,
  renomearQuestionario,
  versaoDeOrigem,
} from "../src/lib/questionario/repositorio.ts";

// O banco "aceita" mas não grava (RLS filtrou a linha, versão já publicada): 0 linhas, sem erro.
assert.doesNotThrow(() => exigirLinhas([{ id: "x" }], 1, "m"));
for (const dados of [[], null]) {
  assert.throws(
    () => exigirLinhas(dados, 1, "m"),
    (e: unknown) => e instanceof ErroEdicao && e.message === "m",
  );
}

// Nome vazio ou só espaços é recusado ANTES de falar com o banco (o cliente aqui é um objeto vazio).
const semBanco = {} as never;
const erroNome = (e: unknown) => e instanceof ErroEdicao && e.message === "Informe o nome do questionário.";
const erroExpedicao = (e: unknown) =>
  e instanceof ErroEdicao && e.message === "Escolha a expedição do questionário.";
await assert.rejects(criarQuestionario(semBanco, { nome: "   ", expedicaoId: "e1" }), erroNome);
await assert.rejects(duplicarQuestionario(semBanco, "origem", "", "e1"), erroNome);
// Sem expedição também é recusado antes de falar com o banco.
await assert.rejects(criarQuestionario(semBanco, { nome: "Q", expedicaoId: "" }), erroExpedicao);
await assert.rejects(duplicarQuestionario(semBanco, "origem", "Q", "  "), erroExpedicao);

// Campos gravados no questionário novo: nome e expedição aparados, descrição vazia vira null.
assert.deepEqual(camposNovoQuestionario({ nome: "  Q1 ", descricao: " d ", expedicaoId: " e1 " }), {
  nome: "Q1",
  descricao: "d",
  expedicao_id: "e1",
});
assert.deepEqual(camposNovoQuestionario({ nome: "Q1", descricao: "   ", expedicaoId: "e1" }), {
  nome: "Q1",
  descricao: null,
  expedicao_id: "e1",
});
assert.throws(() => camposNovoQuestionario({ nome: "Q1", expedicaoId: "" }), erroExpedicao);
assert.throws(() => camposNovoQuestionario({ nome: "Q1", expedicaoId: "   " }), erroExpedicao);
assert.throws(() => camposNovoQuestionario({ nome: "  ", expedicaoId: "e1" }), erroNome);
await assert.rejects(renomearQuestionario(semBanco, "id", { nome: " \t " }), erroNome);

// Qual versão é copiada: a última publicada; sem publicada, a mais recente.
{
  const v = (numero: number, publicada: boolean) => ({ numero, publicada });
  assert.equal(versaoDeOrigem([v(1, true), v(3, false), v(2, true)])!.numero, 2);
  assert.equal(versaoDeOrigem([v(1, false)])!.numero, 1);
  assert.equal(versaoDeOrigem([v(2, false), v(1, false)])!.numero, 2);
  assert.equal(versaoDeOrigem([]), undefined);
}

// Número da nova versão: maior número + 1.
assert.equal(proximoNumero([]), 1);
assert.equal(proximoNumero([{ numero: 1 }, { numero: 3 }]), 4);

// Mensagem para a tela: a do ErroEdicao; qualquer outro erro vira a mensagem padrão.
assert.equal(mensagemDeErro(new ErroEdicao("clara"), "padrão"), "clara");
assert.equal(mensagemDeErro(new Error("técnico"), "padrão"), "padrão");
assert.equal(mensagemDeErro("texto solto", "padrão"), "padrão");

console.log("ok");
