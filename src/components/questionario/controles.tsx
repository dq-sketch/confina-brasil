"use client";

import { UFS } from "@/lib/ufs";
import {
  chaveCelula,
  estaVazia,
  formatarNumero,
  idsLinhasLivres,
  numeroDe,
  somaDaLinha,
  visivel,
} from "@/lib/questionario/logica";
import type {
  Campo,
  Coluna,
  Opcao,
  Pergunta,
  Respostas,
  RespostaMultipla,
  RespostaRanking,
  RespostaTabela,
  RespostaUnica,
} from "@/lib/questionario/tipos";

const CAMPO =
  "min-h-14 w-full rounded-xl border border-line bg-white px-4 text-lg font-normal focus:border-brand-600 focus:outline-2 focus:outline-brand-600 disabled:bg-surface disabled:text-ink-soft";

const LINHA_OPCAO = (marcada: boolean) =>
  `flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border px-4 py-2 text-lg ${
    marcada ? "border-brand-600 bg-brand-50" : "border-line bg-white hover:border-brand-600"
  }`;

type Mudar = (id: string, valor: unknown) => void;

// ---------- Campo de texto/número simples ----------
function tipoDoInput(tipo: string): {
  type: string;
  inputMode?: "decimal" | "numeric" | "tel" | "email";
} {
  switch (tipo) {
    case "data":
      return { type: "date" };
    case "telefone":
      return { type: "tel", inputMode: "tel" };
    case "email":
      return { type: "email", inputMode: "email" };
    case "ano":
      return { type: "text", inputMode: "numeric" };
    case "numero":
    case "percentual":
    case "moeda":
      return { type: "text", inputMode: "decimal" };
    default:
      return { type: "text" };
  }
}

function CampoSimples({
  tipo,
  valor,
  aoMudar,
  unidade,
  rotulo,
}: {
  tipo: string;
  valor: string;
  aoMudar: (v: string) => void;
  unidade?: string;
  rotulo: string;
}) {
  const { type, inputMode } = tipoDoInput(tipo);
  return (
    <div className="flex items-center gap-3">
      <input
        aria-label={rotulo}
        type={type}
        inputMode={inputMode}
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        className={CAMPO}
      />
      {unidade && <span className="shrink-0 text-base text-ink-soft">{unidade}</span>}
    </div>
  );
}

// ---------- Escolha única ----------
function EscolhaUnica({
  p,
  opcoes,
  valor,
  aoMudar,
}: {
  p: Pergunta;
  opcoes: Opcao[];
  valor: RespostaUnica | undefined;
  aoMudar: (v: RespostaUnica) => void;
}) {
  return (
    <div className="flex flex-col gap-2" role="radiogroup" aria-label={p.enunciado}>
      {opcoes.map((o) => {
        const marcada = valor?.op === o.id;
        return (
          <div key={o.id} className="flex flex-col gap-2">
            <label className={LINHA_OPCAO(marcada)}>
              <input
                type="radio"
                name={p.id}
                checked={marcada}
                onChange={() => aoMudar({ op: o.id })}
                className="size-6 accent-brand-700"
              />
              {o.rotulo}
            </label>
            {marcada && o.pedeTexto && (
              <input
                aria-label={o.rotuloTexto}
                placeholder={o.rotuloTexto}
                value={valor?.texto ?? ""}
                onChange={(e) => aoMudar({ op: o.id, texto: e.target.value })}
                className={CAMPO}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ---------- Múltipla escolha ----------
function MultiplaEscolha({
  opcoes,
  valor,
  aoMudar,
}: {
  opcoes: Opcao[];
  valor: RespostaMultipla | undefined;
  aoMudar: (v: RespostaMultipla) => void;
}) {
  const ops = valor?.ops ?? [];
  const textos = valor?.textos ?? {};

  function alternar(o: Opcao) {
    let novas: string[];
    if (ops.includes(o.id)) {
      novas = ops.filter((x) => x !== o.id);
    } else if (o.excludente) {
      novas = [o.id];
    } else {
      const excl = new Set(opcoes.filter((x) => x.excludente).map((x) => x.id));
      novas = [...ops.filter((x) => !excl.has(x)), o.id];
    }
    const t = { ...textos };
    for (const id of Object.keys(t)) if (!novas.includes(id)) delete t[id];
    aoMudar({ ops: novas, textos: t });
  }

  return (
    <div className="flex flex-col gap-2">
      {opcoes.map((o) => {
        const marcada = ops.includes(o.id);
        return (
          <div key={o.id} className="flex flex-col gap-2">
            <label className={LINHA_OPCAO(marcada)}>
              <input
                type="checkbox"
                checked={marcada}
                onChange={() => alternar(o)}
                className="size-6 accent-brand-700"
              />
              {o.rotulo}
            </label>
            {marcada && o.pedeTexto && (
              <input
                aria-label={o.rotuloTexto}
                placeholder={o.rotuloTexto}
                value={textos[o.id] ?? ""}
                onChange={(e) =>
                  aoMudar({ ops, textos: { ...textos, [o.id]: e.target.value } })
                }
                className={CAMPO}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ---------- Ordenação por importância ----------
function Ranking({
  opcoes,
  posicoes,
  comPercentual,
  valor,
  aoMudar,
}: {
  opcoes: Opcao[];
  posicoes?: number;
  comPercentual?: boolean;
  valor: RespostaRanking | undefined;
  aoMudar: (v: RespostaRanking) => void;
}) {
  const pos = valor?.pos ?? {};
  const limite = posicoes ?? opcoes.filter((o) => !o.excludente).length;
  const ordenadas = Object.entries(pos).sort((a, b) => a[1] - b[1]);

  function tocar(o: Opcao) {
    let novas: [string, number][];
    if (pos[o.id] !== undefined) {
      novas = ordenadas.filter(([id]) => id !== o.id);
    } else if (o.excludente) {
      novas = [[o.id, 1]];
    } else {
      const semExcl = ordenadas.filter(
        ([id]) => !opcoes.find((x) => x.id === id)?.excludente,
      );
      if (semExcl.length >= limite) return;
      novas = [...semExcl, [o.id, semExcl.length + 1]];
    }
    const refeito: Record<string, number> = {};
    novas.forEach(([id], i) => (refeito[id] = i + 1));
    const limpar = <T,>(m: Record<string, T> | undefined) =>
      Object.fromEntries(Object.entries(m ?? {}).filter(([id]) => id in refeito));
    aoMudar({
      pos: refeito,
      pct: limpar(valor?.pct),
      textos: limpar(valor?.textos),
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-base text-ink-soft">
        Toque nas opções na ordem de importância
        {posicoes ? ` (até ${posicoes})` : ""}. Toque de novo para remover.
      </p>
      {opcoes.map((o) => {
        const p = pos[o.id];
        const marcada = p !== undefined;
        return (
          <div key={o.id} className="flex flex-col gap-2">
            <button
              type="button"
              aria-pressed={marcada}
              onClick={() => tocar(o)}
              className={`${LINHA_OPCAO(marcada)} w-full text-left`}
            >
              <span
                className={`flex size-9 shrink-0 items-center justify-center rounded-full border text-lg font-bold ${
                  marcada
                    ? "border-brand-700 bg-brand-700 text-white"
                    : "border-line text-ink-soft"
                }`}
              >
                {marcada ? p : ""}
              </span>
              {o.rotulo}
            </button>
            {marcada && o.pedeTexto && (
              <input
                aria-label={o.rotuloTexto}
                placeholder={o.rotuloTexto}
                value={valor?.textos?.[o.id] ?? ""}
                onChange={(e) =>
                  aoMudar({
                    ...valor!,
                    textos: { ...valor?.textos, [o.id]: e.target.value },
                  })
                }
                className={CAMPO}
              />
            )}
            {marcada && comPercentual && (
              <CampoSimples
                tipo="percentual"
                rotulo={`Percentual de uso — ${o.rotulo}`}
                unidade="% de uso"
                valor={valor?.pct?.[o.id] ?? ""}
                aoMudar={(v) =>
                  aoMudar({ ...valor!, pct: { ...valor?.pct, [o.id]: v } })
                }
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ---------- Vários campos ----------
function Campos({
  campos,
  somaDeve,
  valor,
  aoMudar,
}: {
  campos: Campo[];
  somaDeve?: number;
  valor: Record<string, string> | undefined;
  aoMudar: (v: Record<string, string>) => void;
}) {
  const v = valor ?? {};
  const soma = campos
    .filter((c) => c.tipo === "percentual")
    .reduce((acc, c) => acc + (numeroDe(v[c.id]) ?? 0), 0);

  return (
    <div className="flex flex-col gap-4">
      {campos.map((c) => (
        <label key={c.id} className="flex flex-col gap-2 text-lg font-medium">
          {c.rotulo}
          <CampoSimples
            tipo={c.tipo}
            rotulo={c.rotulo}
            unidade={c.unidade}
            valor={v[c.id] ?? ""}
            aoMudar={(x) => aoMudar({ ...v, [c.id]: x })}
          />
        </label>
      ))}
      {somaDeve !== undefined && (
        <p
          className={`text-lg font-semibold ${
            Math.abs(soma - somaDeve) < 0.01 ? "text-brand-700" : "text-ink-soft"
          }`}
        >
          Soma: {formatarNumero(soma)}% (deve ser {somaDeve}%)
        </p>
      )}
    </div>
  );
}

// ---------- Tabela ----------
function Celula({
  coluna,
  linhaId,
  valor,
  desativada,
  aoMudar,
  rotulo,
  resposta,
}: {
  coluna: Coluna;
  linhaId: string;
  valor: string | boolean | undefined;
  desativada: boolean;
  aoMudar: (v: string | boolean) => void;
  rotulo: string;
  resposta: RespostaTabela;
}) {
  switch (coluna.tipo) {
    case "marcar":
      return (
        <input
          type="checkbox"
          aria-label={`${rotulo} — ${coluna.rotulo}`}
          disabled={desativada}
          checked={valor === true}
          onChange={(e) => aoMudar(e.target.checked)}
          className="size-7 accent-brand-700"
        />
      );
    case "escolha":
      return (
        <select
          aria-label={`${rotulo} — ${coluna.rotulo}`}
          disabled={desativada}
          value={typeof valor === "string" ? valor : ""}
          onChange={(e) => aoMudar(e.target.value)}
          className={CAMPO}
        >
          <option value="">—</option>
          {(coluna.opcoes ?? []).map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
    case "soma": {
      const s = somaDaLinha(coluna, linhaId, resposta);
      return <span className="text-lg font-semibold">{s === null ? "—" : formatarNumero(s)}</span>;
    }
    default: {
      const tipo = coluna.tipo === "texto" ? "texto" : coluna.tipo;
      const { type, inputMode } = tipoDoInput(tipo);
      return (
        <input
          aria-label={`${rotulo} — ${coluna.rotulo}`}
          type={type}
          inputMode={inputMode}
          disabled={desativada}
          value={typeof valor === "string" ? valor : ""}
          onChange={(e) => aoMudar(e.target.value)}
          className={`${CAMPO} ${coluna.tipo === "texto" ? "min-w-48" : "min-w-20"}`}
        />
      );
    }
  }
}

function Tabela({
  p,
  valor,
  aoMudar,
}: {
  p: Extract<Pergunta, { tipo: "tabela" }>;
  valor: RespostaTabela | undefined;
  aoMudar: (v: RespostaTabela) => void;
}) {
  const r: RespostaTabela = valor ?? { cel: {} };
  const livres = idsLinhasLivres(p);
  const bloqueada = r.excl === true;
  const grupos = p.colunas.some((c) => c.grupo);

  function definir(linha: string, coluna: string, v: string | boolean) {
    aoMudar({ ...r, cel: { ...r.cel, [chaveCelula(linha, coluna)]: v } });
  }

  const cabecalhoGrupos: { rotulo: string; span: number }[] = [];
  if (grupos) {
    for (const c of p.colunas) {
      const g = c.grupo ?? "";
      const ult = cabecalhoGrupos[cabecalhoGrupos.length - 1];
      if (ult && ult.rotulo === g) ult.span += 1;
      else cabecalhoGrupos.push({ rotulo: g, span: 1 });
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {p.excludente && (
        <label className={LINHA_OPCAO(bloqueada)}>
          <input
            type="checkbox"
            checked={bloqueada}
            onChange={(e) =>
              aoMudar(e.target.checked ? { cel: {}, excl: true } : { ...r, excl: false })
            }
            className="size-6 accent-brand-700"
          />
          {p.excludente}
        </label>
      )}

      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full border-collapse bg-white text-left text-lg">
          <thead className="bg-brand-50">
            {grupos && (
              <tr>
                <th />
                {cabecalhoGrupos.map((g, i) => (
                  <th
                    key={i}
                    colSpan={g.span}
                    className="px-3 py-2 text-center text-base font-semibold text-brand-800"
                  >
                    {g.rotulo}
                  </th>
                ))}
              </tr>
            )}
            <tr>
              <th className="px-3 py-3 text-base font-semibold" />
              {p.colunas.map((c) => (
                <th key={c.id} className="px-3 py-3 text-base font-semibold">
                  {c.rotulo}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {p.linhas.map((l) => (
              <tr key={l.id} className="border-t border-line">
                <th scope="row" className="min-w-40 px-3 py-2 font-medium">
                  {l.rotulo}
                </th>
                {p.colunas.map((c) => (
                  <td key={c.id} className="px-3 py-2">
                    <Celula
                      coluna={c}
                      linhaId={l.id}
                      rotulo={l.rotulo}
                      resposta={r}
                      desativada={bloqueada}
                      valor={r.cel[chaveCelula(l.id, c.id)]}
                      aoMudar={(v) => definir(l.id, c.id, v)}
                    />
                  </td>
                ))}
              </tr>
            ))}
            {livres.map((id, i) => (
              <tr key={id} className="border-t border-line">
                <th scope="row" className="px-3 py-2">
                  <input
                    aria-label={`${p.rotuloLinhaLivre ?? "Item"} ${i + 1}`}
                    placeholder={`${p.rotuloLinhaLivre ?? "Item"} ${i + 1}`}
                    disabled={bloqueada}
                    value={r.rotulos?.[id] ?? ""}
                    onChange={(e) =>
                      aoMudar({ ...r, rotulos: { ...r.rotulos, [id]: e.target.value } })
                    }
                    className={`${CAMPO} min-w-48`}
                  />
                </th>
                {p.colunas.map((c) => (
                  <td key={c.id} className="px-3 py-2">
                    <Celula
                      coluna={c}
                      linhaId={id}
                      rotulo={r.rotulos?.[id] || `${p.rotuloLinhaLivre ?? "Item"} ${i + 1}`}
                      resposta={r}
                      desativada={bloqueada}
                      valor={r.cel[chaveCelula(id, c.id)]}
                      aoMudar={(v) => definir(id, c.id, v)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------- Escala (concordância) ----------
function Escala({
  p,
  valor,
  aoMudar,
}: {
  p: Extract<Pergunta, { tipo: "escala" }>;
  valor: Record<string, number> | undefined;
  aoMudar: (v: Record<string, number>) => void;
}) {
  const v = valor ?? {};
  const notas = Array.from({ length: p.max - p.min + 1 }, (_, i) => p.min + i);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-base text-ink-soft">
        {p.min} = {p.rotuloMin ?? "mínimo"} · {p.max} = {p.rotuloMax ?? "máximo"}
      </p>
      {p.afirmacoes.map((a) => (
        <div key={a.id} className="rounded-xl border border-line bg-white p-4">
          <p className="text-lg font-medium">{a.rotulo}</p>
          <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={a.rotulo}>
            {notas.map((n) => (
              <label
                key={n}
                className={`flex size-14 cursor-pointer items-center justify-center rounded-xl border text-xl font-semibold ${
                  v[a.id] === n
                    ? "border-brand-700 bg-brand-700 text-white"
                    : "border-line bg-white hover:border-brand-600"
                }`}
              >
                <input
                  type="radio"
                  name={`${p.id}-${a.id}`}
                  checked={v[a.id] === n}
                  onChange={() => aoMudar({ ...v, [a.id]: n })}
                  className="sr-only"
                />
                {n}
              </label>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------- Uma pergunta completa ----------
export function PerguntaView({
  p,
  respostas,
  aoMudar,
  erros,
  nivel = 0,
}: {
  p: Pergunta;
  respostas: Respostas;
  aoMudar: Mudar;
  erros: Record<string, string>;
  nivel?: number;
}) {
  const valor = respostas[p.id];
  const erro = erros[p.id];
  const mudar = (v: unknown) => aoMudar(p.id, v);

  let controle: React.ReactNode = null;
  switch (p.tipo) {
    case "texto":
    case "data":
    case "telefone":
    case "email":
      controle = (
        <CampoSimples tipo={p.tipo} rotulo={p.enunciado} valor={(valor as string) ?? ""} aoMudar={mudar} />
      );
      break;
    case "numero":
    case "percentual":
    case "moeda":
    case "ano":
      controle = (
        <CampoSimples
          tipo={p.tipo}
          rotulo={p.enunciado}
          valor={(valor as string) ?? ""}
          aoMudar={mudar}
          unidade={p.tipo === "percentual" ? "%" : p.tipo === "moeda" ? "R$" : p.unidade}
        />
      );
      break;
    case "textoLongo":
      controle = (
        <textarea
          aria-label={p.enunciado}
          rows={4}
          value={(valor as string) ?? ""}
          onChange={(e) => mudar(e.target.value)}
          className={`${CAMPO} py-3`}
        />
      );
      break;
    case "uf":
      controle = (
        <select
          aria-label={p.enunciado}
          value={(valor as string) ?? ""}
          onChange={(e) => mudar(e.target.value)}
          className={CAMPO}
        >
          <option value="">Selecione</option>
          {UFS.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
      );
      break;
    case "simNao":
      controle = (
        <EscolhaUnica
          p={p}
          opcoes={[
            { id: "sim", rotulo: "Sim" },
            { id: "nao", rotulo: "Não" },
          ]}
          valor={valor as RespostaUnica | undefined}
          aoMudar={mudar}
        />
      );
      break;
    case "escolhaUnica":
      controle = (
        <EscolhaUnica
          p={p}
          opcoes={p.opcoes}
          valor={valor as RespostaUnica | undefined}
          aoMudar={mudar}
        />
      );
      break;
    case "multiplaEscolha":
      controle = (
        <MultiplaEscolha
          opcoes={p.opcoes}
          valor={valor as RespostaMultipla | undefined}
          aoMudar={mudar}
        />
      );
      break;
    case "ranking":
      controle = (
        <Ranking
          opcoes={p.opcoes}
          posicoes={p.posicoes}
          comPercentual={p.comPercentual}
          valor={valor as RespostaRanking | undefined}
          aoMudar={mudar}
        />
      );
      break;
    case "campos":
      controle = (
        <Campos
          campos={p.campos}
          somaDeve={p.somaDeve}
          valor={valor as Record<string, string> | undefined}
          aoMudar={mudar}
        />
      );
      break;
    case "tabela":
      controle = (
        <Tabela p={p} valor={valor as RespostaTabela | undefined} aoMudar={mudar} />
      );
      break;
    case "escala":
      controle = (
        <Escala p={p} valor={valor as Record<string, number> | undefined} aoMudar={mudar} />
      );
      break;
    case "bloco":
      controle = (
        <div className="flex flex-col gap-6 border-l-4 border-brand-100 pl-4">
          {p.subperguntas
            .filter((s) => visivel(s, respostas))
            .map((s) => (
              <PerguntaView
                key={s.id}
                p={s}
                respostas={respostas}
                aoMudar={aoMudar}
                erros={erros}
                nivel={nivel + 1}
              />
            ))}
        </div>
      );
      break;
  }

  const respondida = p.tipo !== "bloco" && !estaVazia(valor);

  return (
    <section
      id={`pergunta-${p.id}`}
      aria-labelledby={`enunciado-${p.id}`}
      className={
        nivel === 0
          ? "rounded-2xl border border-line bg-white p-5"
          : "flex flex-col"
      }
    >
      <h3 id={`enunciado-${p.id}`} className="text-xl font-semibold">
        {p.numero && <span className="mr-2 text-brand-700">{p.numero}.</span>}
        {p.enunciado}
        {p.obrigatoria && <span className="ml-1 text-danger" aria-label="obrigatória">*</span>}
        {respondida && nivel === 0 && (
          <span className="ml-2 text-base font-normal text-brand-700" aria-label="respondida">
            ✓
          </span>
        )}
      </h3>
      {p.ajuda && <p className="mt-1 text-base text-ink-soft">{p.ajuda}</p>}
      <div className="mt-4">{controle}</div>
      {erro && (
        <p role="alert" className="mt-3 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
          {erro}
        </p>
      )}
    </section>
  );
}
