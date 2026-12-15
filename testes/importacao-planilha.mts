import assert from "node:assert/strict";
import { COLUNAS_OBRIGATORIAS, lerMatriz } from "../src/lib/importacao/planilha.ts";

// Matrizes INVENTADAS: nenhum dado real da planilha entra no repositório.
const cab = [...COLUNAS_OBRIGATORIAS];
assert.equal(cab.length, 30); // 7 anos + 23 colunas de dados

// Monta uma linha a partir de um objeto (colunas não citadas ficam vazias).
function linha(valores: Record<string, unknown>, cabecalho: string[] = cab) {
  return cabecalho.map((c) => (valores[c] ?? null) as never);
}

// ---- caso feliz ----
{
  const r = lerMatriz([
    cab as never,
    linha({ ID: 5, "Nome Completo": "Pessoa A", Propriedade: "Fazenda A", 2021: "X" }),
    linha({ ID: 6, "Nome Completo": "Pessoa B", Propriedade: "Fazenda B" }),
    linha({}), // linha vazia no fim
    linha({}),
  ]);
  assert.deepEqual(r.erros, []);
  assert.equal(r.linhas.length, 2);
  assert.equal(r.linhas[0].codigo, 5);
  assert.equal(r.linhas[0].linhaPlanilha, 2);
  assert.equal(r.linhas[1].linhaPlanilha, 3);
  assert.equal(r.linhas[0].celulas["Nome Completo"], "Pessoa A");
  assert.equal(r.linhas[0].celulas["2021"], "X"); // coluna de ano vira chave de texto
  assert.equal(r.linhas[0].celulas["UF"], null);
}

// ---- colunas extras são ignoradas; ordem não importa ----
{
  const cabEmbaralhado = [...cab].reverse().concat(["Coluna extra"]);
  const r = lerMatriz([cabEmbaralhado as never, linha({ ID: 1, Cidade: "Cidade X", "Coluna extra": "?" }, cabEmbaralhado)]);
  assert.deepEqual(r.erros, []);
  assert.equal(r.linhas[0].celulas["Cidade"], "Cidade X");
  assert.equal("Coluna extra" in r.linhas[0].celulas, false);
}

// ---- cabeçalho com coluna faltando: recusa e cita a coluna ----
{
  const semUf = cab.filter((c) => c !== "UF");
  const r = lerMatriz([semUf as never, linha({ ID: 1 }, semUf)]);
  assert.equal(r.linhas.length, 0);
  assert.equal(r.erros.length, 1);
  assert.match(r.erros[0], /UF/);
}

// ---- nome de coluna repetido ----
{
  const dupla = [...cab, "Cidade"];
  const r = lerMatriz([dupla as never, linha({ ID: 1 }, dupla)]);
  assert.equal(r.linhas.length, 0);
  assert.ok(r.erros.some((e) => /Cidade/.test(e) && /repet/i.test(e)));
}

// ---- cabeçalho de ano como número (2020) ou como texto ("2020") ----
{
  const cabTexto = cab.map((c) => (/^\d{4}$/.test(c) ? Number(c) : c));
  const r = lerMatriz([cabTexto as never, linha({ ID: 1, 2024: "Remoto" })]);
  assert.deepEqual(r.erros, []);
  assert.equal(r.linhas[0].celulas["2024"], "Remoto");
}

// ---- IDs ----
{
  const r = lerMatriz([
    cab as never,
    linha({ ID: 5 }), // linha 2
    linha({ ID: 5 }), // linha 3: repetido
    linha({ ID: "12a" }), // linha 4
    linha({ ID: 0 }), // linha 5
    linha({ ID: 3.5 }), // linha 6
    linha({ ID: "7" }), // texto numérico: aceito
    linha({ ID: -2 }), // linha 8
  ]);
  assert.ok(r.erros.some((e) => /repetido/i.test(e) && /2/.test(e) && /3/.test(e)), "ID repetido cita as linhas");
  for (const n of [4, 5, 6, 8]) assert.ok(r.erros.some((e) => e.includes(`Linha ${n}`)), `erro na linha ${n}`);
  assert.ok(r.linhas.some((l) => l.codigo === 7 && l.linhaPlanilha === 7));
  assert.equal(r.linhas.some((l) => l.linhaPlanilha === 4), false);
}

// ---- hiperlink do Excel e texto formatado ----
{
  const r = lerMatriz([
    cab as never,
    linha({
      ID: 1,
      Localização: { text: "mapa", hyperlink: "https://exemplo.com/x" },
      Observação: { richText: [{ text: "um " }, { text: "dois" }] },
      Bairro: { formula: "A1", result: "Centro" },
    }),
  ]);
  assert.equal(r.linhas[0].celulas["Localização"], "https://exemplo.com/x");
  assert.equal(r.linhas[0].celulas["Observação"], "um dois");
  assert.equal(r.linhas[0].celulas["Bairro"], "Centro");
}

// ---- e-mail digitado no Excel vira hiperlink "mailto:": vale o texto visível; só a Localização usa o link ----
{
  const r = lerMatriz([
    cab as never,
    linha({
      ID: 1,
      "Endereço eletrônico (e-mail)": { text: "fulano@exemplo.com", hyperlink: "mailto:fulano@exemplo.com" },
      "Telefone celular": { text: "(11) 90000-0001", hyperlink: "tel:11900000001" },
      Localização: { text: "Ver no mapa", hyperlink: "https://exemplo.com/mapa" },
    }),
  ]);
  assert.equal(r.linhas[0].celulas["Endereço eletrônico (e-mail)"], "fulano@exemplo.com");
  assert.equal(r.linhas[0].celulas["Telefone celular"], "(11) 90000-0001");
  assert.equal(r.linhas[0].celulas["Localização"], "https://exemplo.com/mapa");
}

// ---- planilha sem cabeçalho/sem linhas ----
assert.equal(lerMatriz([]).erros.length, 1);

// ---- linha com dados mas sem ID: não pode sumir em silêncio ----
{
  const r = lerMatriz([cab as never, linha({ "Nome Completo": "Pessoa sem ID", Propriedade: "Fazenda" }), linha({ ID: 9 })]);
  assert.ok(r.erros.some((e) => e.includes("Linha 2") && /sem ID/i.test(e)));
  assert.deepEqual(r.linhas.map((l) => l.codigo), [9]);
}
