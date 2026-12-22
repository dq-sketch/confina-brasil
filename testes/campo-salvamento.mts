import assert from "node:assert/strict";
import { criarSalvador, type EstadoSalvamento } from "../src/lib/campo/salvamento.ts";
import type { Respostas } from "../src/lib/questionario/tipos.ts";

// Agendador falso: guarda a função e só roda quando o teste mandar.
function ambiente(salvar: (r: Respostas) => Promise<void>) {
  const fila: { id: number; fn: () => void }[] = [];
  let proximo = 1;
  const estados: EstadoSalvamento[] = [];
  const s = criarSalvador({
    salvar,
    espera: 1500,
    aoMudar: (e) => estados.push(e),
    agendar: (fn) => { const id = proximo++; fila.push({ id, fn }); return id; },
    cancelar: (id) => { const i = fila.findIndex((x) => x.id === id); if (i >= 0) fila.splice(i, 1); },
  });
  const disparar = async () => { const f = fila.shift(); f?.fn(); await new Promise((r) => setTimeout(r, 0)); };
  return { s, fila, estados, disparar };
}

// ---- várias mudanças seguidas viram um envio só, com o último valor ----
{
  const enviados: Respostas[] = [];
  const a = ambiente(async (r) => { enviados.push(r); });
  a.s.agendar({ a: 1 });
  a.s.agendar({ a: 2 });
  a.s.agendar({ a: 3 });
  assert.equal(a.fila.length, 1);
  assert.equal(a.s.estado(), "pendente");
  await a.disparar();
  assert.deepEqual(enviados, [{ a: 3 }]);
  assert.equal(a.s.estado(), "salvo");
}

// ---- falha: "falhou", salvarAgora devolve false, valor continua pendente; depois sucesso ----
{
  let falhar = true;
  const enviados: Respostas[] = [];
  const a = ambiente(async (r) => { if (falhar) throw new Error("sem sinal"); enviados.push(r); });
  a.s.agendar({ x: "oi" });
  assert.equal(await a.s.salvarAgora(), false);
  assert.equal(a.s.estado(), "falhou");
  assert.deepEqual(enviados, []);
  falhar = false;
  assert.equal(await a.s.salvarAgora(), true);
  assert.equal(a.s.estado(), "salvo");
  assert.deepEqual(enviados, [{ x: "oi" }]); // o valor não se perdeu
}

// ---- falha e depois nova digitação: a tentativa seguinte leva o valor mais novo ----
{
  let falhar = true;
  const enviados: Respostas[] = [];
  const a = ambiente(async (r) => { if (falhar) throw new Error("sem sinal"); enviados.push(r); });
  a.s.agendar({ v: 1 });
  await a.s.salvarAgora();
  assert.equal(a.s.estado(), "falhou");
  a.s.agendar({ v: 2 });
  assert.equal(a.s.estado(), "pendente");
  falhar = false;
  await a.disparar();
  assert.deepEqual(enviados, [{ v: 2 }]);
  assert.equal(a.s.estado(), "salvo");
}

// ---- mudança durante um envio em curso gera novo envio com o valor mais novo ----
{
  const enviados: Respostas[] = [];
  let liberar: () => void = () => {};
  let primeiro = true;
  const a = ambiente(async (r) => {
    enviados.push(r);
    if (primeiro) { primeiro = false; await new Promise<void>((ok) => (liberar = ok)); }
  });
  a.s.agendar({ n: 1 });
  const p = a.s.salvarAgora();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(a.s.estado(), "salvando");
  a.s.agendar({ n: 2 }); // digitou durante o envio
  assert.equal(a.s.estado(), "salvando");
  liberar();
  assert.equal(await p, true);
  assert.deepEqual(enviados, [{ n: 1 }, { n: 2 }]);
  assert.equal(a.s.estado(), "salvo");
}

// ---- sem pendência: não chama salvar ----
{
  let chamadas = 0;
  const a = ambiente(async () => { chamadas++; });
  assert.equal(await a.s.salvarAgora(), true);
  assert.equal(chamadas, 0);
}
console.log("ok");
