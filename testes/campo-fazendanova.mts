import assert from "node:assert/strict";
import { juntarFazendas, possiveisDuplicadas, validarFazendaNova } from "../src/lib/campo/fazendaNova.ts";

const base = { nome: "Fazenda Boa", cidade: "Cidade X", uf: "sp", contatoNome: "Fulano", contatoCelular: "(11) 90000-0001" };

// ---- caso feliz: trim e UF em maiúsculas ----
{
  const r = validarFazendaNova({ ...base, nome: "  Fazenda Boa  ", uf: " sp " });
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.dados.nome, "Fazenda Boa");
    assert.equal(r.dados.uf, "SP");
  }
}
// ---- UF e celular podem ficar vazios ----
assert.ok(validarFazendaNova({ ...base, uf: "", contatoCelular: "" }).ok);

// ---- erros por campo ----
{
  const r = validarFazendaNova({ nome: "   ", cidade: "", uf: "SPX", contatoNome: " ", contatoCelular: "abc" });
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.ok(r.erros.nome);
    assert.ok(r.erros.uf);
    assert.ok(r.erros.contatoNome);
    assert.ok(r.erros.contatoCelular);
    assert.equal(r.erros.cidade, undefined);
  }
}
// celular curto demais e com letras misturadas
assert.equal(validarFazendaNova({ ...base, contatoCelular: "123" }).ok, false);
assert.equal(validarFazendaNova({ ...base, contatoCelular: "11 9000a0001" }).ok, false);
assert.ok(validarFazendaNova({ ...base, contatoCelular: "+55 (11) 90000-0001" }).ok);

// ---- possíveis duplicadas ----
const existentes = [
  { id: "1", codigo: 10, nome: "Fazenda  Boa Vista", cidade: "X" },
  { id: "2", codigo: 11, nome: "FAZENDA BOA", cidade: null },
  { id: "3", codigo: 12, nome: "Sítio Alegre", cidade: "Y" },
  { id: "4", codigo: 13, nome: "Fazenda Boas", cidade: "Z" },
];
assert.deepEqual(possiveisDuplicadas("fazenda boa", existentes).map((e) => e.id), ["2"]);
assert.deepEqual(possiveisDuplicadas("  Sitio   ALEGRE ", existentes).map((e) => e.id), ["3"]);
assert.deepEqual(possiveisDuplicadas("Fazenda Inexistente", existentes), []);
assert.deepEqual(possiveisDuplicadas("   ", existentes), []);
// ---- fazendas cadastradas nesta sessão entram na lista (sem repetir) ----
{
  const base = [{ id: "1", nome: "A" }, { id: "2", nome: "B" }];
  assert.deepEqual(juntarFazendas(base, [{ id: "3", nome: "C" }, { id: "2", nome: "B de novo" }]).map((f) => f.id), ["1", "2", "3"]);
  assert.deepEqual(juntarFazendas(base, []), base);
}
console.log("ok");
