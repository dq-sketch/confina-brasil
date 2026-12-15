import assert from "node:assert/strict";
import type { LinhaImportacao, VisitaHistorica } from "../src/lib/importacao/montar.ts";
import { analisar, emLotes } from "../src/lib/importacao/previa.ts";

// Linhas INVENTADAS: nenhum dado real da planilha entra no repositório.
function linha(
  codigo: number,
  extra: { nome?: string; pessoa?: string | null; celular?: string; email?: string; visitas?: VisitaHistorica[]; avisos?: string[] } = {},
): LinhaImportacao {
  const pessoa = extra.pessoa === undefined ? `Pessoa ${codigo}` : extra.pessoa;
  return {
    linha_planilha: codigo + 1,
    codigo,
    propriedade: { nome: extra.nome ?? `Fazenda ${codigo}` } as LinhaImportacao["propriedade"],
    contato: pessoa === null ? null : { nome: pessoa, chave: pessoa.toLowerCase() } as LinhaImportacao["contato"],
    meios: [
      ...(extra.celular ? [{ tipo: "celular" as const, valor: extra.celular, valor_normalizado: extra.celular.replace(/\D/g, ""), ordem: 1 }] : []),
      ...(extra.email ? [{ tipo: "email" as const, valor: extra.email, valor_normalizado: extra.email.toLowerCase(), ordem: 1 }] : []),
    ],
    visitas: extra.visitas ?? [],
    avisos: extra.avisos ?? [],
    bruto: {},
  };
}

// ---- caso simples ----
{
  const p = analisar([linha(1), linha(2), linha(3)], [], []);
  assert.equal(p.total, 3);
  assert.equal(p.aCriar, 3);
  assert.equal(p.jaExistem, 0);
  assert.deepEqual(p.conflitos, []);
  assert.equal(p.podeImportar, true);
}

// ---- já importadas e conflitos ----
{
  const p = analisar(
    [linha(1), linha(2), linha(3)],
    [
      { codigo: 1, nome: "Fazenda 1", veio_da_importacao: true },
      { codigo: 2, nome: "Cadastro de teste", veio_da_importacao: false },
    ],
    [],
  );
  assert.equal(p.jaExistem, 1);
  assert.equal(p.aCriar, 1);
  assert.deepEqual(p.conflitos, [{ codigo: 2, nome: "Cadastro de teste" }]);
  assert.equal(p.podeImportar, false);
}

// ---- erros de leitura bloqueiam; nada a criar também ----
assert.equal(analisar([linha(1)], [], ["Linha 5: ID inválido"]).podeImportar, false);
assert.deepEqual(analisar([linha(1)], [], ["x"]).erros, ["x"]);
assert.equal(analisar([linha(1)], [{ codigo: 1, nome: "a", veio_da_importacao: true }], []).podeImportar, false);
assert.equal(analisar([], [], []).podeImportar, false);

// ---- visitas por expedição/ano e "a confirmar" (só das linhas que serão criadas) ----
{
  const v = (ano: number, expedicao: string | null): VisitaHistorica => ({ ano, expedicao, modalidade: "presencial" });
  const p = analisar(
    [
      linha(1, { visitas: [v(2021, "Confina Brasil"), v(2025, "Circuito Cria")] }),
      linha(2, { visitas: [v(2021, "Confina Brasil"), v(2024, null)] }),
      linha(3, { nome: "Fazenda já importada", visitas: [v(2021, "Confina Brasil")] }),
    ],
    [{ codigo: 3, nome: "Fazenda já importada", veio_da_importacao: true }],
    [],
  );
  assert.deepEqual(p.visitas, [
    { expedicao: "Circuito Cria", ano: 2025, quantidade: 1 },
    { expedicao: "Confina Brasil", ano: 2021, quantidade: 2 },
    { expedicao: "A confirmar", ano: 2024, quantidade: 1 },
  ]);
  assert.deepEqual(p.aConfirmar, [{ codigo: 2, nome: "Fazenda 2", ano: 2024 }]);
}

// ---- avisos levam o código ----
{
  const p = analisar([linha(1, { avisos: ["a", "b"] }), linha(2)], [], []);
  assert.deepEqual(p.avisos, [
    { codigo: 1, texto: "a" },
    { codigo: 1, texto: "b" },
  ]);
}

// ---- contatos reaproveitados: mesmo nome e mesmo celular (ou e-mail) ----
{
  const mesma = analisar(
    [
      linha(1, { pessoa: "Ana", celular: "(11) 90000-1111" }),
      linha(2, { pessoa: "Ana", celular: "11900001111" }),
      linha(3, { pessoa: "Ana", email: "ana@x.com" }),
      linha(4, { pessoa: "Ana", email: "ANA@x.com" }),
    ],
    [],
    [],
  );
  assert.equal(mesma.contatosReaproveitados, 2); // 2 repete 1; 4 repete 3
  assert.equal(mesma.contatosNovos, 2);

  const diferentes = analisar(
    [linha(1, { pessoa: "Ana", celular: "11900001111" }), linha(2, { pessoa: "Ana", celular: "11922223333" })],
    [],
    [],
  );
  assert.equal(diferentes.contatosReaproveitados, 0);
  assert.equal(diferentes.contatosNovos, 2);

  const semMeios = analisar([linha(1, { pessoa: "Ana" }), linha(2, { pessoa: "Ana" })], [], []);
  assert.equal(semMeios.contatosReaproveitados, 0); // sem telefone/e-mail não dá para ter certeza
  const semPessoa = analisar([linha(1, { pessoa: null })], [], []);
  assert.equal(semPessoa.contatosNovos, 0);
}

// ---- lotes ----
assert.deepEqual(emLotes(Array.from({ length: 120 }, (_, i) => i), 50).map((l) => l.length), [50, 50, 20]);
assert.deepEqual(emLotes([], 50), []);
assert.deepEqual(emLotes([1, 2, 3], 5), [[1, 2, 3]]);
