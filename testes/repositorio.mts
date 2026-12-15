import assert from "node:assert/strict";
import {
  ErroEdicao,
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
await assert.rejects(criarQuestionario(semBanco, { nome: "   " }), erroNome);
await assert.rejects(duplicarQuestionario(semBanco, "origem", ""), erroNome);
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
