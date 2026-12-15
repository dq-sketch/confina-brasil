import assert from "node:assert/strict";
import { MODELO_CONFINA_2026 as Q } from "../src/lib/questionario/modelo-confina-2026.ts";
import { todasAsPerguntas } from "../src/lib/questionario/logica.ts";
import type { Opcao, Questionario } from "../src/lib/questionario/tipos.ts";
import {
  ROTULO_TIPO,
  TIPOS_CRIAVEIS,
  adicionarPergunta,
  adicionarSecao,
  alterarPergunta,
  alterarSecao,
  criarOpcao,
  conferirParaPublicar,
  criarPergunta,
  dependentesDe,
  idsGlobais,
  moverItem,
  novoId,
  questionarioVazio,
  remover,
  renumerar,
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

// ---------- dependências e remoção ----------
// Questionário pequeno, reaproveitado por outros testes: uma regra aponta para
// sub-pergunta de bloco (c1) e outra para uma alternativa (c2), ambas de outra seção.
const SINTETICO: Questionario = {
  secoes: [
    {
      id: "A",
      titulo: "A",
      perguntas: [
        { id: "a1", enunciado: "A1", tipo: "escolhaUnica", opcoes: [{ id: "o1", rotulo: "Sim" }, { id: "o2", rotulo: "Não" }] },
        { id: "bl", enunciado: "Bloco", tipo: "bloco", subperguntas: [{ id: "b1", enunciado: "B1", tipo: "texto" }] },
      ],
    },
    {
      id: "B",
      titulo: "B",
      perguntas: [
        { id: "c1", enunciado: "C1", tipo: "texto", exibirSe: { pergunta: "b1", op: "preenchida" } },
        { id: "c2", enunciado: "C2", tipo: "texto", exibirSe: { pergunta: "a1", op: "igual", valor: "o1" } },
      ],
    },
  ],
};
const achar = (q: Questionario, id: string) => todasAsPerguntas(q).find((p) => p.id === id);
const antesDeRemover = structuredClone(Q);

assert.deepEqual(dependentesDe(Q, { tipo: "pergunta", id: "q4_10" }).map((d) => d.id), ["q4_10_1", "q4_10_2", "q4_10_3"]);
assert.deepEqual(dependentesDe(Q, { tipo: "pergunta", id: "q4_14" }).map((d) => d.id), ["q4_15"]);
assert.deepEqual(dependentesDe(Q, { tipo: "pergunta", id: "q2_8_1" }), []);
assert.ok(dependentesDe(Q, { tipo: "pergunta", id: "q4_14" })[0].enunciado.length > 0, "dependente traz o enunciado para o aviso");

assert.deepEqual(dependentesDe(Q, { tipo: "opcao", perguntaId: "q2_8", opcaoId: "o2" }).map((d) => d.id), ["q2_8_1"]);
assert.deepEqual(dependentesDe(Q, { tipo: "opcao", perguntaId: "q2_8", opcaoId: "o1" }), []);

{
  const r = remover(Q, { tipo: "pergunta", id: "q4_10" });
  assert.equal(achar(r, "q4_10"), undefined, "pergunta removida");
  for (const id of ["q4_10_1", "q4_10_2", "q4_10_3"]) {
    assert.ok(achar(r, id), `${id} continua existindo`);
    assert.equal(achar(r, id)!.exibirSe, undefined, `${id} perdeu a regra`);
  }
  assert.equal(todasAsPerguntas(r).length, todasAsPerguntas(Q).length - 1);
  assert.ok(achar(r, "q4_15")!.exibirSe, "regras de outras perguntas ficam");
}

{
  const r = remover(Q, { tipo: "opcao", perguntaId: "q2_8", opcaoId: "o2" });
  const p = achar(r, "q2_8")!;
  assert.ok(p.tipo === "escolhaUnica" && p.opcoes.map((o) => o.id).join() === "o1");
  assert.equal(achar(r, "q2_8_1")!.exibirSe, undefined, "regra que usava a alternativa foi removida");
  assert.ok(achar(r, "q4_15")!.exibirSe, "outras regras ficam");
}

{
  const sem2 = achar(remover(Q, { tipo: "opcao", perguntaId: "q4_14", opcaoId: "o2" }), "q4_14")!;
  assert.ok(sem2.tipo === "multiplaEscolha" && sem2.opcoes.map((o) => o.id).join() === "o1,o3,o4", "as demais alternativas mantêm o código e a ordem");
  const r = remover(Q, { tipo: "opcao", perguntaId: "q4_14", opcaoId: "o2" });
  assert.ok(achar(r, "q4_15")!.exibirSe, "regra de q4_15 usa o3, que não foi removida");
  const r3 = remover(Q, { tipo: "opcao", perguntaId: "q4_14", opcaoId: "o3" });
  assert.equal(achar(r3, "q4_15")!.exibirSe, undefined, "regra de q4_15 usava o3");
}

// regras que vêm de outra seção e que apontam para sub-pergunta de bloco
{
  assert.deepEqual(dependentesDe(SINTETICO, { tipo: "secao", id: "A" }).map((d) => d.id), ["c1", "c2"]);
  assert.deepEqual(dependentesDe(SINTETICO, { tipo: "pergunta", id: "bl" }).map((d) => d.id), ["c1"], "sub-pergunta do bloco removido conta");
  assert.deepEqual(dependentesDe(SINTETICO, { tipo: "pergunta", id: "b1" }).map((d) => d.id), ["c1"]);

  const r = remover(SINTETICO, { tipo: "secao", id: "A" });
  assert.deepEqual(r.secoes.map((s) => s.id), ["B"]);
  assert.equal(achar(r, "c1")!.exibirSe, undefined);
  assert.equal(achar(r, "c2")!.exibirSe, undefined);

  const rb = remover(SINTETICO, { tipo: "pergunta", id: "bl" });
  assert.equal(achar(rb, "b1"), undefined, "sub-pergunta some junto com o bloco");
  assert.equal(achar(rb, "c1")!.exibirSe, undefined);
  assert.ok(achar(rb, "c2")!.exibirSe, "c2 usa a1, que ficou");

  // dependente que está DENTRO da seção removida não entra no aviso
  const add = adicionarPergunta(SINTETICO, "A", "texto");
  const comD = alterarPergunta(add.q, add.id, (p) => ({ ...p, exibirSe: { pergunta: "a1", op: "preenchida" } }));
  assert.deepEqual(dependentesDe(comD, { tipo: "secao", id: "A" }).map((d) => d.id), ["c1", "c2"]);
}

assert.deepEqual(Q, antesDeRemover, "o questionário original nunca é alterado");

// ---------- conferência para publicar ----------
assert.deepEqual(conferirParaPublicar(Q), [], "o Confina 2026 pode ser publicado (ids de alternativa repetidos entre perguntas são normais)");
assert.deepEqual(conferirParaPublicar(SINTETICO), []);

{
  const vazio = conferirParaPublicar(questionarioVazio());
  assert.equal(vazio.length, 1);
  assert.match(vazio[0].mensagem, /nenhuma pergunta/);

  const base = questionarioVazio();
  const secId = base.secoes[0].id;
  const add = adicionarPergunta(base, secId, "texto");
  const semEnunciado = conferirParaPublicar(add.q);
  assert.equal(semEnunciado.length, 1);
  assert.equal(semEnunciado[0].perguntaId, add.id);
  assert.match(semEnunciado[0].mensagem, /enunciado/);
  const soEspacos = alterarPergunta(add.q, add.id, (p) => ({ ...p, enunciado: "   " }));
  assert.equal(conferirParaPublicar(soEspacos).length, 1, "enunciado só com espaços também vale como vazio");
  const ok = alterarPergunta(add.q, add.id, (p) => ({ ...p, enunciado: "Qual o nome?" }));
  assert.deepEqual(conferirParaPublicar(ok), []);

  // escolha: alternativas sem texto e menos de 2 alternativas
  const esc = adicionarPergunta(base, secId, "escolhaUnica");
  const comEnunciado = alterarPergunta(esc.q, esc.id, (p) => ({ ...p, enunciado: "Escolha?" }));
  const semTexto = conferirParaPublicar(comEnunciado);
  assert.ok(semTexto.length >= 1 && semTexto.every((x) => x.perguntaId === esc.id && /alternativa/.test(x.mensagem)));
  const preenchida = alterarPergunta(comEnunciado, esc.id, (p) =>
    p.tipo === "escolhaUnica" ? { ...p, opcoes: p.opcoes.map((o, i) => ({ ...o, rotulo: i ? "B" : "A" })) } : p,
  );
  assert.deepEqual(conferirParaPublicar(preenchida), []);
  const umaSo = remover(preenchida, { tipo: "opcao", perguntaId: esc.id, opcaoId: (achar(preenchida, esc.id) as { opcoes: Opcao[] }).opcoes[0].id });
  const uma = conferirParaPublicar(umaSo);
  assert.equal(uma.length, 1);
  assert.match(uma[0].mensagem, /pelo menos 2 alternativas/);

  // alternativas com o mesmo id na mesma pergunta
  const repetidas = alterarPergunta(preenchida, esc.id, (p) =>
    p.tipo === "escolhaUnica" ? { ...p, opcoes: p.opcoes.map((o) => ({ ...o, id: "o1" })) } : p,
  );
  assert.ok(conferirParaPublicar(repetidas).some((x) => /mesmo código/.test(x.mensagem)));
}

{
  // seção: título vazio e seção sem perguntas
  const semTitulo = alterarSecao(SINTETICO, "A", (s) => ({ ...s, titulo: "  " }));
  const r1 = conferirParaPublicar(semTitulo);
  assert.equal(r1.length, 1);
  assert.equal(r1[0].secaoId, "A");
  assert.match(r1[0].mensagem, /título/);

  const secaoVazia = adicionarSecao(SINTETICO);
  const r2 = conferirParaPublicar(secaoVazia.q);
  assert.equal(r2.length, 1);
  assert.equal(r2[0].secaoId, secaoVazia.id);
  assert.match(r2[0].mensagem, /não tem perguntas/);
}

{
  // regras
  const regra = (exibirSe: { pergunta: string; op: "igual" | "preenchida"; valor?: string }) =>
    alterarPergunta(SINTETICO, "c1", (p) => ({ ...p, exibirSe }));
  const semAlvo = conferirParaPublicar(regra({ pergunta: "nao_existe", op: "preenchida" }));
  assert.equal(semAlvo.length, 1);
  assert.equal(semAlvo[0].perguntaId, "c1");
  assert.match(semAlvo[0].mensagem, /pergunta que não existe/);

  const semOpcao = conferirParaPublicar(regra({ pergunta: "a1", op: "igual", valor: "o9" }));
  assert.equal(semOpcao.length, 1);
  assert.match(semOpcao[0].mensagem, /alternativa que não existe/);

  assert.deepEqual(conferirParaPublicar(regra({ pergunta: "a1", op: "preenchida" })), [], "regra sem alternativa, apontando para pergunta existente, é válida");
  assert.deepEqual(conferirParaPublicar(regra({ pergunta: "a1", op: "igual", valor: "o2" })), []);
}

{
  // ids repetidos de pergunta/seção
  const dup = alterarPergunta(SINTETICO, "c2", (p) => ({ ...p, id: "c1" }));
  assert.ok(conferirParaPublicar(dup).some((x) => /mesmo código/.test(x.mensagem)));
  const secDup = alterarSecao(SINTETICO, "B", (s) => ({ ...s, id: "A" }));
  assert.ok(conferirParaPublicar(secDup).some((x) => /mesmo código/.test(x.mensagem)));
}

// ---------- renumerar ----------
{
  const r = renumerar(SINTETICO);
  const numeros = todasAsPerguntas(r).map((p) => `${p.id}=${p.numero}`);
  assert.deepEqual(numeros, ["a1=1.1", "bl=1.2", "b1=1.2.1", "c1=2.1", "c2=2.2"]);
  assert.deepEqual(todasAsPerguntas(r).map((p) => p.id), todasAsPerguntas(SINTETICO).map((p) => p.id), "ids intactos");
  assert.equal(achar(SINTETICO, "a1")!.numero, undefined, "original intacto");
}

// ---------- editar só os campos comuns (Task 9) ----------
{
  const comuns = (p: import("../src/lib/questionario/tipos.ts").Pergunta) => ({ ...p, enunciado: "Novo texto", ajuda: "Nova ajuda", numero: "9.9", obrigatoria: true });
  // pergunta de escolha: id, tipo e alternativas continuam iguais
  const antes = achar(Q, "q4_10")!;
  const depois = achar(alterarPergunta(Q, "q4_10", comuns), "q4_10")!;
  assert.equal(depois.enunciado, "Novo texto");
  assert.equal(depois.numero, "9.9");
  assert.equal(depois.obrigatoria, true);
  assert.equal(depois.id, antes.id);
  assert.equal(depois.tipo, antes.tipo);
  assert.deepEqual("opcoes" in depois ? depois.opcoes : null, "opcoes" in antes ? antes.opcoes : undefined);
  assert.deepEqual(achar(alterarPergunta(Q, "q4_10", comuns), "q4_15"), achar(Q, "q4_15"), "outras perguntas não mudam");

  // tabela, escala e campos: a estrutura interna não é tocada
  for (const id of ["q4_21_tabela", "q5_11", "q1_5"]) {
    const a = achar(Q, id)!;
    const d = achar(alterarPergunta(Q, id, comuns), id)!;
    const semComuns = (p: object) => Object.fromEntries(Object.entries(p).filter(([k]) => !["enunciado", "ajuda", "numero", "obrigatoria"].includes(k)));
    assert.deepEqual(semComuns(d), semComuns(a), `${id}: estrutura interna intacta (${a.tipo})`);
  }
}

// remover alternativa de ranking não deixa "quantas posições" maior que o número de alternativas
{
  const ranking: Questionario = {
    secoes: [
      {
        id: "S",
        titulo: "S",
        perguntas: [
          { id: "r", enunciado: "R", tipo: "ranking", posicoes: 3, opcoes: [{ id: "o1", rotulo: "a" }, { id: "o2", rotulo: "b" }, { id: "o3", rotulo: "c" }] },
        ],
      },
    ],
  };
  const get = (q: Questionario) => achar(q, "r") as { posicoes?: number; opcoes: Opcao[] };
  assert.equal(get(remover(ranking, { tipo: "opcao", perguntaId: "r", opcaoId: "o3" })).posicoes, 2);
  const duas = remover(ranking, { tipo: "opcao", perguntaId: "r", opcaoId: "o3" });
  assert.equal(get(remover(duas, { tipo: "opcao", perguntaId: "r", opcaoId: "o2" })).posicoes, 1);
  const folga = alterarPergunta(ranking, "r", (p) => ({ ...p, posicoes: 2 }));
  assert.equal(get(remover(folga, { tipo: "opcao", perguntaId: "r", opcaoId: "o3" })).posicoes, 2, "sem folga a menos, o valor fica");
}

// ---------- rótulos de tipo ----------
for (const p of todasAsPerguntas(Q)) assert.ok(ROTULO_TIPO[p.tipo], `ROTULO_TIPO cobre o tipo ${p.tipo}`);

console.log("ok");
