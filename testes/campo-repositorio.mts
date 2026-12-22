import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buscarExpedicoesDoCampo,
  buscarFazendas,
  buscarFichas,
  buscarQuestionariosDaVisita,
  buscarVisitasDaFazenda,
  cadastrarFazendaNova,
  concluirFicha,
  concluirVisita,
  criarFicha,
  iniciarVisita,
  reabrirFicha,
  retomarVisita,
  salvarFicha,
} from "../src/lib/campo/repositorio.ts";
import { definirEmCampo } from "../src/lib/questionario/repositorio.ts";

// Cliente falso: grava cada consulta (tabela + passos encadeados) e responde pelo que o teste mandar. Dados inventados.
type Passo = { m: string; args: unknown[] };
type Op = { tabela?: string; rpc?: string; args?: unknown; passos: Passo[] };
type Resp = { data?: unknown; error?: { message: string; code?: string } | null };
function falso(responder: (op: Op, n: number) => Resp) {
  const ops: Op[] = [];
  const resolver = (op: Op) => {
    ops.push(op);
    const r = responder(op, ops.length);
    return { data: r.data ?? null, error: r.error ?? null };
  };
  const construtor = (op: Op) => {
    const b: Record<string, unknown> = {};
    for (const m of ["select", "insert", "update", "upsert", "eq", "is", "in", "order", "range", "limit", "maybeSingle"]) {
      b[m] = (...args: unknown[]) => { op.passos.push({ m, args }); return b; };
    }
    b.then = (ok: (v: unknown) => unknown, ko: (e: unknown) => unknown) => Promise.resolve(resolver(op)).then(ok, ko);
    return b;
  };
  const sb = {
    from: (tabela: string) => construtor({ tabela, passos: [] }),
    rpc: async (rpc: string, args: unknown) => resolver({ rpc, args, passos: [] }),
  };
  return { sb: sb as unknown as SupabaseClient, ops };
}
const passo = (op: Op, m: string) => op.passos.find((p) => p.m === m)?.args;

// ---- expedições do campo: edição de maior ano entre as ativas + questionário em campo publicado ----
{
  const { sb } = falso(() => ({
    data: [
      { id: "x1", nome: "Confina Brasil", edicoes: [{ id: "e24", ano: 2024, ativa: true }, { id: "e26", ano: 2026, ativa: true }, { id: "e27", ano: 2027, ativa: false }],
        questionarios: [{ id: "q1", em_campo: true, versoes: [{ id: "v1", publicada: true }] }] },
      { id: "x2", nome: "Circuito Cria", edicoes: [{ id: "c26", ano: 2026, ativa: true }], questionarios: [] },
      { id: "x3", nome: "Ordenha Brasil", edicoes: [{ id: "o26", ano: 2026, ativa: true }], questionarios: [{ id: "q9", em_campo: true, versoes: [{ id: "v9", publicada: false }] }] },
      { id: "x4", nome: "Sem edição", edicoes: [], questionarios: [{ id: "q5", em_campo: true, versoes: [{ id: "v5", publicada: true }] }] },
      { id: "x5", nome: "Não marcado", edicoes: [{ id: "n26", ano: 2026, ativa: true }], questionarios: [{ id: "q6", em_campo: false, versoes: [{ id: "v6", publicada: true }] }] },
    ],
  }));
  assert.deepEqual(await buscarExpedicoesDoCampo(sb), [{ id: "x1", nome: "Confina Brasil", edicaoId: "e26", ano: 2026 }]);
}

// ---- fazendas: pagina de 1000 em 1000 até acabar ----
{
  const { sb, ops } = falso((_op, n) => ({
    data: Array.from({ length: n === 1 ? 1000 : 250 }, (_, i) => ({ id: `${n}-${i}`, codigo: i, nome: "F", cidade: null, uf: null, responsavel: null })),
  }));
  const r = await buscarFazendas(sb);
  assert.equal(r.length, 1250);
  assert.equal(ops.length, 2);
  assert.deepEqual(passo(ops[0], "range"), [0, 999]);
  assert.deepEqual(passo(ops[1], "range"), [1000, 1999]);
}

// ---- visitas da fazenda: nome do técnico vem do perfil (pode vir vazio pela regra de acesso) ----
{
  const { sb, ops } = falso(() => ({
    data: [
      { id: "v1", edicao_id: "e26", origem: "campo", status: "em_andamento", tecnico_id: "t1", tecnico: { nome: "Fulana" } },
      { id: "v2", edicao_id: null, origem: "historica", status: "concluida", tecnico_id: null, tecnico: null },
    ],
  }));
  const r = await buscarVisitasDaFazenda(sb, "p1");
  assert.deepEqual(passo(ops[0], "eq"), ["propriedade_id", "p1"]);
  assert.deepEqual(r.map((v) => [v.id, v.tecnico_nome]), [["v1", "Fulana"], ["v2", null]]);
}

// ---- iniciar visita: id do cliente, ignora duplicado ----
{
  const { sb, ops } = falso(() => ({}));
  await iniciarVisita(sb, { id: "v1", propriedadeId: "p1", edicaoId: "e26", modalidade: "remoto", tecnicoId: "t1" });
  assert.equal(ops[0].tabela, "visitas");
  const [linha, opcoes] = passo(ops[0], "upsert") as [Record<string, unknown>, Record<string, unknown>];
  assert.equal(linha.id, "v1");
  assert.equal(linha.origem, "campo");
  assert.equal(linha.status, "em_andamento");
  assert.equal(linha.tecnico_id, "t1");
  assert.equal(linha.modalidade, "remoto");
  assert.equal(linha.edicao_id, "e26");
  assert.match(String(linha.data_visita), /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(opcoes, { onConflict: "id", ignoreDuplicates: true });
}

// ---- retomar e fazenda nova: rpc com os parâmetros certos ----
{
  const { sb, ops } = falso((op) => (op.rpc === "cadastrar_propriedade_de_campo" ? { data: 762 } : {}));
  await retomarVisita(sb, "v1");
  assert.deepEqual(ops[0], { rpc: "retomar_visita_historica", args: { p_visita: "v1" }, passos: [] });
  const codigo = await cadastrarFazendaNova(sb, { id: "p1", contatoId: "c1", nome: "Fazenda", cidade: "Cidade", uf: "SP", contatoNome: "Fulano", contatoCelular: "(11) 90000-0001" });
  assert.equal(codigo, 762);
  assert.deepEqual(ops[1].args, {
    p_id: "p1", p_contato_id: "c1", p_nome: "Fazenda", p_cidade: "Cidade", p_uf: "SP", p_contato_nome: "Fulano", p_contato_celular: "(11) 90000-0001",
  });
}
{
  const { sb } = falso(() => ({ error: { message: "Informe o nome da fazenda." } }));
  await assert.rejects(() => retomarVisita(sb, "v1"), /Informe o nome/);
  await assert.rejects(() => cadastrarFazendaNova(sb, { id: "p", contatoId: "c", nome: "", cidade: "", uf: "", contatoNome: "", contatoCelular: "" }), /Informe o nome/);
}

// ---- questionários e fichas ----
{
  const { sb, ops } = falso((op) => ({
    data: op.tabela === "questionarios"
      ? [{ id: "q1", nome: "Q", em_campo: true, versoes: [{ id: "v1", numero: 1, publicada: true }] }]
      : [{ id: "f1", versao_id: "v1", status: "em_andamento", respostas: { a: 1 } }],
  }));
  const q = await buscarQuestionariosDaVisita(sb, "x1");
  assert.deepEqual(passo(ops[0], "eq"), ["expedicao_id", "x1"]);
  assert.equal(q[0].versoes[0].id, "v1");
  const f = await buscarFichas(sb, "vis1");
  assert.deepEqual(passo(ops[1], "eq"), ["visita_id", "vis1"]);
  assert.equal(f[0].id, "f1");
}

// ---- criar ficha: id do cliente, ignora duplicado ----
{
  const { sb, ops } = falso(() => ({}));
  assert.equal(await criarFicha(sb, { id: "f1", visitaId: "vis1", versaoId: "v1", respostas: { a: 1 } }), "f1");
  assert.equal(ops[0].tabela, "respostas_visita");
  const [linha, opcoes] = passo(ops[0], "upsert") as [Record<string, unknown>, Record<string, unknown>];
  assert.deepEqual(linha, { id: "f1", visita_id: "vis1", versao_id: "v1", respostas: { a: 1 } });
  assert.deepEqual(opcoes, { onConflict: "id", ignoreDuplicates: true });
}

// ---- ficha que já existe para (visita, versão) com OUTRO id (tela aberta duas vezes): usa a existente ----
{
  const { sb, ops } = falso((op) =>
    op.passos.some((p) => p.m === "upsert")
      ? { error: { message: 'duplicate key value violates unique constraint "respostas_visita_visita_id_versao_id_key"', code: "23505" } }
      : { data: { id: "f-existente" } },
  );
  const id = await criarFicha(sb, { id: "f-novo", visitaId: "vis1", versaoId: "v1", respostas: { a: 1 } });
  assert.equal(id, "f-existente");
  assert.deepEqual(passo(ops[1], "eq"), ["visita_id", "vis1"]);
  assert.ok(ops[1].passos.some((p) => p.m === "eq" && p.args[0] === "versao_id" && p.args[1] === "v1"));
}

// ---- salvar / concluir / reabrir ficha e concluir visita: confere que 1 linha mudou ----
{
  const { sb, ops } = falso(() => ({ data: [{ id: "f1" }] }));
  await salvarFicha(sb, "f1", { a: 2 });
  assert.deepEqual(passo(ops[0], "update"), [{ respostas: { a: 2 } }]);
  assert.deepEqual(passo(ops[0], "eq"), ["id", "f1"]);
  await concluirFicha(sb, "f1");
  assert.deepEqual(passo(ops[1], "update"), [{ status: "concluida" }]);
  await reabrirFicha(sb, "f1");
  assert.deepEqual(passo(ops[2], "update"), [{ status: "em_andamento" }]);
  await concluirVisita(sb, "vis1", "t1");
  assert.equal(ops[3].tabela, "visitas");
  assert.deepEqual(passo(ops[3], "update"), [{ status: "concluida" }]);
}
{
  // a regra de acesso filtrou a linha: 0 linhas, sem erro => tem que lançar
  const { sb } = falso(() => ({ data: [] }));
  const msg = /Não foi possível salvar: a visita não está mais em andamento ou não é sua\./;
  await assert.rejects(() => salvarFicha(sb, "f1", {}), msg);
  await assert.rejects(() => concluirFicha(sb, "f1"), msg);
  await assert.rejects(() => reabrirFicha(sb, "f1"), msg);
  await assert.rejects(() => concluirVisita(sb, "v1", "t1"), msg);
}
{
  // repetir "concluir visita" depois de uma resposta perdida: a visita já está concluída e é do mesmo técnico => sucesso
  const ok = falso((op) => (op.passos.some((p) => p.m === "update") ? { data: [] } : { data: { id: "v1", status: "concluida", tecnico_id: "t1" } }));
  await concluirVisita(ok.sb, "v1", "t1");
  // concluída por outra pessoa, ou ainda em andamento: continua sendo erro
  const outra = falso((op) => (op.passos.some((p) => p.m === "update") ? { data: [] } : { data: { id: "v1", status: "concluida", tecnico_id: "t2" } }));
  await assert.rejects(() => concluirVisita(outra.sb, "v1", "t1"), /Não foi possível salvar/);
  const aberta = falso((op) => (op.passos.some((p) => p.m === "update") ? { data: [] } : { data: { id: "v1", status: "em_andamento", tecnico_id: "t1" } }));
  await assert.rejects(() => concluirVisita(aberta.sb, "v1", "t1"), /Não foi possível salvar/);
}
{
  // falha de rede do navegador vira mensagem em português
  const rede = falso(() => ({ error: { message: "TypeError: Failed to fetch" } }));
  await assert.rejects(() => retomarVisita(rede.sb, "v1"), /Sem conexão com a internet/);
}
{
  // erro de RLS vira mensagem em português; outros erros mantêm a mensagem do banco
  const rls = falso(() => ({ error: { message: 'new row violates row-level security policy for table "respostas_visita"', code: "42501" } }));
  await assert.rejects(() => criarFicha(rls.sb, { id: "f", visitaId: "v", versaoId: "x", respostas: {} }), /Não foi possível salvar: a visita não está mais em andamento ou não é sua\./);
  const outro = falso(() => ({ error: { message: "Só é possível responder uma versão publicada do questionário." } }));
  await assert.rejects(() => criarFicha(outro.sb, { id: "f", visitaId: "v", versaoId: "x", respostas: {} }), /versão publicada/);
}

// ---- admin marca "usar no campo" ----
{
  const { sb, ops } = falso(() => ({ data: [{ id: "q1" }] }));
  await definirEmCampo(sb, "q1", true);
  assert.equal(ops[0].tabela, "questionarios");
  assert.deepEqual(passo(ops[0], "update"), [{ em_campo: true }]);
  assert.deepEqual(passo(ops[0], "eq"), ["id", "q1"]);
  const vazio = falso(() => ({ data: [] }));
  await assert.rejects(() => definirEmCampo(vazio.sb, "q1", false), /Não foi possível/);
}
console.log("ok");
