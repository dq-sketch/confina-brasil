import assert from "node:assert/strict";
import { contraste } from "../src/lib/cores.ts";
import {
  EXPEDICOES_COM_MARCA,
  marcaDaExpedicao,
  slugDeNome,
  textoEdicoes,
} from "../src/lib/expedicoes.ts";

// ---- contraste (fórmula WCAG) ----
assert.equal(Math.round(contraste("#000000", "#ffffff") * 10) / 10, 21);
assert.equal(contraste("#ffffff", "#ffffff"), 1);
assert.equal(contraste("#10110e", "#ffffff"), contraste("#ffffff", "#10110e")); // simétrico
assert.ok(contraste("#efb663", "#ffffff") < 2.5, "ouro sobre branco é fraco (por isso nunca é texto)");

// ---- slug (vira parte da URL) ----
assert.equal(slugDeNome("Confina Brasil"), "confina-brasil");
assert.equal(slugDeNome("Circuito Cria "), "circuito-cria");
assert.equal(slugDeNome("Ordenha Brasil"), "ordenha-brasil");
assert.equal(slugDeNome("Expedição Teste"), "expedicao-teste");
assert.equal(slugDeNome("  CIRCUITO   Cria!! "), "circuito-cria");

// ---- registro de marcas ----
assert.deepEqual([...EXPEDICOES_COM_MARCA], ["confina-brasil", "circuito-cria", "ordenha-brasil"]);
assert.deepEqual(marcaDaExpedicao("Confina Brasil"), {
  slug: "confina-brasil",
  rotulo: "Confina Brasil",
  logo: "/marcas/confina-horizontal.png",
});
assert.equal(marcaDaExpedicao("Circuito Cria").logo, "/marcas/cria-completa.png");
assert.equal(marcaDaExpedicao("Ordenha Brasil").logo, "/marcas/ordenha-horizontal.png");
// Expedição nova no banco, sem registro no código: não quebra; visual neutro, sem logo.
assert.deepEqual(marcaDaExpedicao("  Nova Expedição "), {
  slug: "nova-expedicao",
  rotulo: "Nova Expedição",
  logo: null,
});

// ---- resumo das edições ----
assert.equal(textoEdicoes([]), "Nenhuma edição ainda");
assert.equal(textoEdicoes([2026]), "1 edição · 2026");
assert.equal(textoEdicoes([2026, 2020, 2024, 2021, 2022, 2023, 2025]), "7 edições · desde 2020");
