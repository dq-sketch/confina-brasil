import assert from "node:assert/strict";
import {
  atividadesDe,
  chaveNome,
  limpar,
  meiosDe,
  numeroOuNulo,
} from "../src/lib/importacao/normalizar.ts";

// Dados INVENTADOS: nenhum dado real da planilha entra no repositório.

// ---- limpar ----
assert.equal(limpar(null), null);
assert.equal(limpar(undefined), null);
assert.equal(limpar(""), null);
assert.equal(limpar("   "), null);
assert.equal(limpar("-"), null);
assert.equal(limpar("–"), null);
assert.equal(limpar("´-"), null);
assert.equal(limpar("Não informada"), null);
assert.equal(limpar("não informado"), null);
assert.equal(limpar("Não respondeu"), null);
assert.equal(limpar("  Ana   Souza "), "Ana Souza");
assert.equal(limpar(7), "7");

// ---- numeroOuNulo ----
assert.equal(numeroOuNulo(12), 12);
assert.equal(numeroOuNulo("6.00"), 6);
assert.equal(numeroOuNulo("6,5"), 6.5);
assert.equal(numeroOuNulo("1.500"), 1500); // ponto de milhar
assert.equal(numeroOuNulo("Não informada"), null);
assert.equal(numeroOuNulo("TIP"), null);
assert.equal(numeroOuNulo(null), null);
assert.equal(numeroOuNulo("-"), null);

// ---- atividadesDe ----
assert.deepEqual(atividadesDe("Recria, Engorda/terminação"), {
  lista: ["Recria", "Engorda/Terminação"],
  naoReconhecidas: [],
});
assert.deepEqual(atividadesDe("Cria, Engorda/Terminação, TIP"), {
  lista: ["Cria", "Engorda/Terminação"],
  naoReconhecidas: ["TIP"],
});
assert.deepEqual(atividadesDe("Cria e Recria").lista, ["Cria", "Recria"]);
assert.deepEqual(atividadesDe("ciclo Completo").lista, ["Ciclo completo"]);
assert.deepEqual(atividadesDe("Estação pré-embarque").lista, ["Estação pré-embarque"]);
assert.deepEqual(atividadesDe("Leite").lista, ["Leite"]);
assert.deepEqual(atividadesDe("Recria, Engorda/Terminação (RIP/TIP)"), {
  lista: ["Recria", "Engorda/Terminação"],
  naoReconhecidas: ["RIP/TIP"],
});
assert.deepEqual(atividadesDe("Recria, Terminação, Engorda/Terminação"), {
  lista: ["Recria", "Engorda/Terminação"],
  naoReconhecidas: ["Terminação"],
});
assert.deepEqual(atividadesDe("Não respondeu"), { lista: [], naoReconhecidas: [] });
assert.deepEqual(atividadesDe("-"), { lista: [], naoReconhecidas: [] });
assert.deepEqual(atividadesDe(null), { lista: [], naoReconhecidas: [] });
assert.deepEqual(atividadesDe("Cria, Cria").lista, ["Cria"]); // sem repetição

// ---- meiosDe ----
{
  const m = meiosDe("celular", "(17) 98108-3209 / (17) 3333-4444");
  assert.equal(m.length, 2);
  assert.deepEqual(m[0], {
    tipo: "celular",
    valor: "(17) 98108-3209",
    valor_normalizado: "17981083209",
    ordem: 1,
  });
  assert.equal(m[1].valor_normalizado, "1733334444");
  assert.equal(m[1].ordem, 2);
}
{
  const m = meiosDe("email", "A@X.com; b@y.com.br");
  assert.deepEqual(
    m.map((x) => [x.valor, x.valor_normalizado, x.ordem]),
    [
      ["A@X.com", "a@x.com", 1],
      ["b@y.com.br", "b@y.com.br", 2],
    ],
  );
}
assert.deepEqual(meiosDe("email", "x@a.com / y@b.com, z@c.com").length, 3);
assert.deepEqual(meiosDe("fixo", "-"), []);
assert.deepEqual(meiosDe("celular", null), []);
assert.deepEqual(meiosDe("celular", "(17) 91111-2222 e (17) 93333-4444").length, 2);

// ---- chaveNome ----
assert.equal(chaveNome(" JOÃO  da Silva "), "joao da silva");
// ---- link "mailto:"/"tel:" que sobrou numa célula não vira parte do valor ----
{
  const e = meiosDe("email", "mailto:fulano@exemplo.com");
  assert.equal(e.length, 1);
  assert.equal(e[0].valor, "fulano@exemplo.com");
  assert.equal(e[0].valor_normalizado, "fulano@exemplo.com");
  assert.equal(meiosDe("celular", "tel:+5511900000001")[0].valor_normalizado, "5511900000001");
}
