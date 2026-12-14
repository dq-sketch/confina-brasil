import assert from "node:assert/strict";
import { MODELO_CONFINA_2026 as Q } from "../src/lib/questionario/modelo-confina-2026.ts";
import { todasAsPerguntas, validar, validarTudo, visivel, perguntasVisiveis, somaDaLinha, estaVazia } from "../src/lib/questionario/logica.ts";
const todas = todasAsPerguntas(Q);
const ids = todas.map(p=>p.id);
const dup = ids.filter((x,i)=>ids.indexOf(x)!==i);
assert.deepEqual(dup, [], "ids duplicados: "+dup);
// numeradas de nível superior
const topo = Q.secoes.flatMap(s=>s.perguntas).filter(p=>p.numero);
console.log("perguntas numeradas (nível superior):", topo.length, "| total incluindo sub-perguntas e cabeçalho:", todas.length);
assert.equal(topo.length, 85);
// opções com ids únicos, condições apontam para perguntas/opções existentes
for (const p of todas) {
  if ("opcoes" in p) { const o=p.opcoes.map(x=>x.id); assert.equal(new Set(o).size,o.length,p.id);
    if (p.tipo==="ranking" && p.posicoes) assert.ok(p.posicoes<=o.length,p.id); }
  if (p.exibirSe) { const alvo = todas.find(x=>x.id===p.exibirSe!.pergunta); assert.ok(alvo, "condição aponta para "+p.exibirSe.pergunta);
    assert.ok("opcoes" in alvo! && alvo.opcoes.some(o=>o.id===p.exibirSe!.valor), "opção da condição "+p.id); }
  if (p.tipo==="tabela") for (const c of p.colunas) if (c.tipo==="soma") for (const d of c.somaDe!) assert.ok(p.colunas.some(x=>x.id===d));
}
// condição: 2.8.1 só aparece se "Acompanho"
const p281 = todas.find(p=>p.id==="q2_8_1")!;
assert.equal(visivel(p281,{}), false);
assert.equal(visivel(p281,{q2_8:{op:"o2"}}), true);
assert.equal(visivel(p281,{q2_8:{op:"o1"}}), false);
// soma 100%
const p25 = todas.find(p=>p.id==="q2_5")!;
assert.match(validar(p25,{inteiros:"60",castrados:"30",novilhas:"5",vacas:"0"})!, /soma deve ser 100/);
assert.equal(validar(p25,{inteiros:"60",castrados:"30",novilhas:"5",vacas:"5"}), null);
assert.equal(validar(p25,{}), null);
// obrigatórias
const erros = validarTudo(Q,{});
assert.deepEqual(erros.map(e=>e.id).sort(), ["id_data","id_entrevistador","id_nome"]);
// soma automática
const t61 = todas.find(p=>p.id==="q6_1")!;
if (t61.tipo==="tabela") assert.equal(somaDaLinha(t61.colunas[2],"l1",{cel:{"l1|m":"3","l1|f":"2,5"}}),5.5);
// bloco 1.11 oculto junto ao pai
assert.ok(perguntasVisiveis(Q.secoes[2].perguntas,{}).every(p=>p.id!=="q2_8_1"));
assert.ok(estaVazia({op:""}) && !estaVazia({ops:["o1"]}));
console.log("ok");
