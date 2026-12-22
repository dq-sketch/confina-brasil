import assert from "node:assert/strict";
import { definirNaoSalvo, podeSair } from "../src/lib/campo/saida.ts";

// Sem alteração pendente: sai direto, sem perguntar.
definirNaoSalvo(false);
assert.equal(podeSair(() => { throw new Error("não devia perguntar"); }), true);

// Com alteração pendente: pergunta; só sai se o técnico confirmar.
definirNaoSalvo(true);
let pergunta = "";
assert.equal(podeSair((m) => { pergunta = m; return true; }), true);
assert.match(pergunta, /não foram salvas/);
assert.equal(podeSair(() => false), false);

// Voltou a ficar salvo: não pergunta mais.
definirNaoSalvo(false);
assert.equal(podeSair(() => { throw new Error("não devia perguntar"); }), true);
console.log("ok");
