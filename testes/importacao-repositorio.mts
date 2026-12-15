import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { LinhaImportacao } from "../src/lib/importacao/montar.ts";
import {
  ErroImportacao,
  buscarEdicoes,
  buscarSituacaoDosCodigos,
  importarEmLotes,
  resolverVisita,
  type Relatorio,
} from "../src/lib/importacao/repositorio.ts";

// Cliente falso: guarda as chamadas e responde pelo que o teste mandar. Dados inventados.
type Chamada = { nome: string; args: Record<string, unknown> };
function falso(responder: (c: Chamada, n: number) => { data?: unknown; error?: { message: string } | null }) {
  const chamadas: Chamada[] = [];
  const sb = {
    rpc: async (nome: string, args: Record<string, unknown>) => {
      const c = { nome, args };
      chamadas.push(c);
      const r = responder(c, chamadas.length);
      return { data: r.data ?? null, error: r.error ?? null };
    },
    from: () => {
      throw new Error("não esperado");
    },
  };
  return { sb: sb as unknown as SupabaseClient, chamadas };
}

const linhas = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ codigo: i + 1, linha_planilha: i + 2 }) as unknown as LinhaImportacao);
const rel = (extra: Partial<Relatorio> = {}): Relatorio => ({
  criadas: 0, ja_existiam: 0, visitas_criadas: 0, contatos_criados: 0, contatos_reaproveitados: 0, visitas_a_confirmar: 0, ...extra,
});

// ---- 120 linhas = 3 lotes (50/50/20), relatório somado, progresso ----
{
  const { sb, chamadas } = falso((c) => ({
    data: rel({ criadas: (c.args.p_linhas as unknown[]).length, visitas_criadas: 1, contatos_criados: 2, visitas_a_confirmar: 1 }),
  }));
  const progresso: [number, number][] = [];
  const r = await importarEmLotes(sb, "planilha.xlsx", linhas(120), { aoProgredir: (f, t) => progresso.push([f, t]) });
  assert.equal(chamadas.length, 3);
  assert.deepEqual(chamadas.map((c) => (c.args.p_linhas as unknown[]).length), [50, 50, 20]);
  assert.ok(chamadas.every((c) => c.nome === "importar_lote_historico" && c.args.p_origem === "planilha.xlsx"));
  assert.deepEqual(r, rel({ criadas: 120, visitas_criadas: 3, contatos_criados: 6, visitas_a_confirmar: 3 }));
  assert.deepEqual(progresso, [[50, 120], [100, 120], [120, 120]]);
}

// ---- falha no 2º lote: para, não chama o 3º, informa o parcial ----
{
  const { sb, chamadas } = falso((_c, n) =>
    n === 2 ? { error: { message: "O código 77 já está em uso" } } : { data: rel({ criadas: 50 }) },
  );
  await assert.rejects(
    () => importarEmLotes(sb, "planilha.xlsx", linhas(120)),
    (e: unknown) => {
      assert.ok(e instanceof ErroImportacao);
      assert.equal(e.lote, 2);
      assert.equal(e.totalLotes, 3);
      assert.deepEqual(e.relatorioParcial, rel({ criadas: 50 }));
      assert.match(e.message, /código 77/);
      return true;
    },
  );
  assert.equal(chamadas.length, 2, "o 3º lote não pode ser chamado");
}

// ---- sem linhas: nada é chamado ----
{
  const { sb, chamadas } = falso(() => ({ data: rel() }));
  assert.deepEqual(await importarEmLotes(sb, "x.xlsx", []), rel());
  assert.equal(chamadas.length, 0);
}

// ---- tamanho do lote configurável ----
{
  const { sb, chamadas } = falso(() => ({ data: rel() }));
  await importarEmLotes(sb, "x.xlsx", linhas(5), { tamanho: 2 });
  assert.equal(chamadas.length, 3);
}

// ---- situação dos códigos: blocos de 500 ----
{
  const { sb, chamadas } = falso((c) => ({
    data: (c.args.p_codigos as number[]).slice(0, 1).map((codigo) => ({ codigo, nome: `F${codigo}`, veio_da_importacao: true })),
  }));
  const codigos = Array.from({ length: 1200 }, (_, i) => i + 1);
  const r = await buscarSituacaoDosCodigos(sb, codigos);
  assert.equal(chamadas.length, 3);
  assert.deepEqual(chamadas.map((c) => (c.args.p_codigos as number[]).length), [500, 500, 200]);
  assert.deepEqual(r.map((x) => x.codigo), [1, 501, 1001]);
  assert.equal((await buscarSituacaoDosCodigos(sb, [])).length, 0);
}
{
  const { sb } = falso(() => ({ error: { message: "Apenas administradores podem consultar a importação." } }));
  await assert.rejects(() => buscarSituacaoDosCodigos(sb, [1]), /Apenas administradores/);
}

// ---- resolver visita ----
{
  const { sb, chamadas } = falso(() => ({}));
  await resolverVisita(sb, "id-1", "ambas");
  assert.deepEqual(chamadas, [{ nome: "resolver_visita_a_confirmar", args: { p_visita: "id-1", p_escolha: "ambas" } }]);
  const ruim = falso(() => ({ error: { message: "Esta visita não está pendente de confirmação." } }));
  await assert.rejects(() => resolverVisita(ruim.sb, "id-2", "confina"), /não está pendente/);
}

// ---- edições: só expedições ativas, uma por ano ----
{
  const sb = {
    from: (t: string) => {
      assert.equal(t, "expedicoes");
      return {
        select: () => ({
          eq: async (col: string, val: boolean) => {
            assert.equal(col, "ativa");
            assert.equal(val, true);
            return {
              data: [
                { nome: "Confina Brasil", edicoes: [{ ano: 2024 }, { ano: 2025 }] },
                { nome: "Circuito Cria", edicoes: [{ ano: 2025 }] },
                { nome: "Sem edições", edicoes: [] },
              ],
              error: null,
            };
          },
        }),
      };
    },
  } as unknown as SupabaseClient;
  assert.deepEqual(await buscarEdicoes(sb), [
    { expedicao: "Confina Brasil", ano: 2024 },
    { expedicao: "Confina Brasil", ano: 2025 },
    { expedicao: "Circuito Cria", ano: 2025 },
  ]);
}

console.log("ok");
