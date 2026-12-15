import assert from "node:assert/strict";
import { MODELO_CONFINA_2026 as Q } from "../src/lib/questionario/modelo-confina-2026.ts";
import { todasAsPerguntas } from "../src/lib/questionario/logica.ts";
import type { Opcao } from "../src/lib/questionario/tipos.ts";
import {
  ROTULO_TIPO,
  TIPOS_CRIAVEIS,
  adicionarPergunta,
  adicionarSecao,
  alterarPergunta,
  alterarSecao,
  criarOpcao,
  criarPergunta,
  idsGlobais,
  moverItem,
  novoId,
  questionarioVazio,
} from "../src/lib/questionario/edicao.ts";

// ---------- ids ----------
{
  const seq = ["aaaa", "bbbb"];
  assert.equal(novoId("p", new Set(["p_aaaa"]), () => seq.shift()!), "p_bbbb", "novoId repete até achar um id livre");
  assert.match(novoId("o", new Set()), /^o_[0-9a-f]{8}$/);
  assert.match(novoId("s", new Set()), /^s_[0-9a-f]{8}$/);
}

{
  const ids = idsGlobais(Q);
  assert.ok(ids.has("parte2"), "seção entra nos ids globais");
  assert.ok(ids.has("q2_6_qtd"), "sub-pergunta de bloco entra nos ids globais");
  assert.ok(!ids.has("o1"), "ids de alternativas não entram nos ids globais");
}

// ---------- mover ----------
{
  const lista = [1, 2, 3];
  assert.deepEqual(moverItem(lista, 1, -1), [2, 1, 3]);
  assert.deepEqual(moverItem(lista, 0, -1), [1, 2, 3]);
  assert.deepEqual(moverItem(lista, 2, 1), [1, 2, 3]);
  assert.deepEqual(lista, [1, 2, 3], "a lista original não muda");
}

// reordenar alternativas mantém os códigos de cada uma
{
  const p = todasAsPerguntas(Q).find((x) => x.id === "q4_14")!;
  assert.ok(p.tipo === "multiplaEscolha");
  const antes = new Map(p.opcoes.map((o) => [o.id, o.rotulo]));
  const movidas = moverItem(p.opcoes, 2, -1);
  assert.deepEqual(movidas.map((o) => o.id), ["o1", "o3", "o2", "o4"]);
  for (const o of movidas) assert.equal(antes.get(o.id), o.rotulo, `alternativa ${o.id} manteve o texto`);
}

// ---------- criar ----------
{
  const usados = idsGlobais(Q);
  const esc = criarPergunta("escolhaUnica", usados);
  assert.equal(esc.tipo, "escolhaUnica");
  assert.equal(esc.enunciado, "");
  assert.match(esc.id, /^p_[0-9a-f]{8}$/);
  assert.ok(!usados.has(esc.id));
  assert.ok(esc.tipo === "escolhaUnica" && esc.opcoes.length === 2);
  assert.ok(esc.tipo === "escolhaUnica" && new Set(esc.opcoes.map((o) => o.id)).size === 2, "ids distintos");
  assert.ok(esc.tipo === "escolhaUnica" && esc.opcoes.every((o) => o.rotulo === ""));

  const num = criarPergunta("numero", usados);
  assert.equal(num.tipo, "numero");
  assert.ok(!("opcoes" in num));
}

{
  const p = { opcoes: [] as Opcao[] };
  for (let i = 0; i < 200; i++) p.opcoes.push(criarOpcao(p));
  assert.equal(new Set(p.opcoes.map((o) => o.id)).size, 200, "ids de alternativas sempre únicos na pergunta");
  assert.ok(p.opcoes.every((o) => /^o_[0-9a-f]{8}$/.test(o.id) && o.rotulo === ""));
}

{
  assert.equal(TIPOS_CRIAVEIS.length, 14);
  const usados = new Set<string>();
  for (const { tipo, rotulo } of TIPOS_CRIAVEIS) {
    assert.ok(rotulo.length > 0);
    assert.equal(criarPergunta(tipo, usados).tipo, tipo);
  }
}

// adicionar pergunta no fim da seção, sem mexer nas demais
{
  const antes = todasAsPerguntas(Q).map((p) => p.id);
  const idsAntes = idsGlobais(Q);
  const r = adicionarPergunta(Q, "parte2", "texto");
  const sec = r.q.secoes.find((s) => s.id === "parte2")!;
  assert.equal(sec.perguntas.at(-1)!.id, r.id, "nova pergunta fica por último na seção");
  assert.ok(!idsAntes.has(r.id), "id novo não existia");
  assert.deepEqual(todasAsPerguntas(r.q).map((p) => p.id).filter((id) => id !== r.id), antes, "as demais continuam iguais e na mesma ordem");
  assert.equal(todasAsPerguntas(Q).length, antes.length, "o questionário original não mudou");
}

// adicionar seção; questionário vazio
{
  const r = adicionarSecao(Q);
  assert.equal(r.q.secoes.length, Q.secoes.length + 1);
  const nova = r.q.secoes.at(-1)!;
  assert.equal(nova.id, r.id);
  assert.match(nova.id, /^s_[0-9a-f]{8}$/);
  assert.deepEqual(nova.perguntas, []);
  assert.equal(Q.secoes.length, 9, "original intacto");

  const v = questionarioVazio();
  assert.equal(v.secoes.length, 1);
  assert.equal(v.secoes[0].perguntas.length, 0);
  assert.match(v.secoes[0].id, /^s_[0-9a-f]{8}$/);
}

// ---------- alterar ----------
{
  const r = alterarPergunta(Q, "q2_6_qtd", (p) => ({ ...p, enunciado: "X" }));
  assert.equal(todasAsPerguntas(r).find((p) => p.id === "q2_6_qtd")!.enunciado, "X", "acha sub-pergunta dentro de bloco");
  assert.notEqual(todasAsPerguntas(Q).find((p) => p.id === "q2_6_qtd")!.enunciado, "X", "original intacto");

  const s = alterarSecao(Q, "parte2", (sec) => ({ ...sec, titulo: "Novo título" }));
  assert.equal(s.secoes.find((x) => x.id === "parte2")!.titulo, "Novo título");
  assert.deepEqual(s.secoes.map((x) => x.id), Q.secoes.map((x) => x.id));
}

// ---------- rótulos de tipo ----------
for (const p of todasAsPerguntas(Q)) assert.ok(ROTULO_TIPO[p.tipo], `ROTULO_TIPO cobre o tipo ${p.tipo}`);

console.log("ok");
