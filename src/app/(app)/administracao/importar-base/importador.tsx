"use client";

import Link from "next/link";
import { useState } from "react";
import { CAMPO } from "@/components/campo";
import { montarLinha, type LinhaImportacao } from "@/lib/importacao/montar";
import { lerArquivo } from "@/lib/importacao/planilha";
import { analisar, type Previa } from "@/lib/importacao/previa";
import {
  ErroImportacao,
  buscarEdicoes,
  buscarSituacaoDosCodigos,
  importarEmLotes,
  type Relatorio,
} from "@/lib/importacao/repositorio";
import { createClient } from "@/lib/supabase/client";

type Fase = "escolher" | "previa" | "importando" | "relatorio";

const BOTAO_PRINCIPAL =
  "min-h-14 cursor-pointer rounded-xl bg-brand-700 px-6 text-lg font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60";
const BOTAO_SECUNDARIO =
  "inline-flex min-h-14 cursor-pointer items-center rounded-xl border border-line bg-white px-6 text-lg font-semibold hover:border-brand-600";
const ERRO = "mt-6 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger";

function Numero({ rotulo, valor }: { rotulo: string; valor: number }) {
  return (
    <div className="rounded-xl border border-line bg-surface px-4 py-3">
      <p className="text-3xl font-bold">{valor}</p>
      <p className="text-base text-ink-soft">{rotulo}</p>
    </div>
  );
}

export function Importador() {
  const [fase, setFase] = useState<Fase>("escolher");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [previa, setPrevia] = useState<Previa | null>(null);
  const [linhas, setLinhas] = useState<LinhaImportacao[]>([]);
  const [progresso, setProgresso] = useState({ feitos: 0, total: 0 });
  const [relatorio, setRelatorio] = useState<Relatorio | null>(null);

  async function lerPlanilha() {
    if (!arquivo) return;
    setErro(null);
    setLendo(true);
    try {
      if (!arquivo.name.toLowerCase().endsWith(".xlsx")) {
        throw new Error("O arquivo precisa ser uma planilha do Excel (.xlsx).");
      }
      const sb = createClient();
      const leitura = await lerArquivo(arquivo);
      if (leitura.erros.length > 0) {
        setPrevia(analisar([], [], leitura.erros));
        setLinhas([]);
        setFase("previa");
        return;
      }
      const edicoes = await buscarEdicoes(sb);
      const montadas = leitura.linhas.map((l) => montarLinha(l, edicoes));
      const existentes = await buscarSituacaoDosCodigos(sb, montadas.map((l) => l.codigo));
      setLinhas(montadas);
      setPrevia(analisar(montadas, existentes, []));
      setFase("previa");
    } catch (e) {
      setErro(
        e instanceof Error && e.message
          ? e.message
          : "Não foi possível ler a planilha. Confira se é o arquivo certo e tente de novo.",
      );
    } finally {
      setLendo(false);
    }
  }

  async function importar() {
    if (!arquivo) return;
    setErro(null);
    setProgresso({ feitos: 0, total: linhas.length });
    setFase("importando");
    try {
      const r = await importarEmLotes(createClient(), arquivo.name, linhas, {
        aoProgredir: (feitos, total) => setProgresso({ feitos, total }),
      });
      setRelatorio(r);
      setFase("relatorio");
    } catch (e) {
      if (e instanceof ErroImportacao) {
        const anteriores = e.lote > 1 ? ` Os ${e.lote - 1} lotes anteriores já estão gravados.` : "";
        setErro(
          `O lote ${e.lote} de ${e.totalLotes} não foi gravado: ${e.message}.${anteriores} Pode tentar de novo: repetir é seguro.`,
        );
      } else {
        setErro("A importação foi interrompida. Pode tentar de novo: repetir é seguro.");
      }
      setFase("previa");
    }
  }

  function recomecar() {
    setFase("escolher");
    setArquivo(null);
    setPrevia(null);
    setLinhas([]);
    setRelatorio(null);
    setErro(null);
  }

  if (fase === "escolher") {
    return (
      <div className="mt-4 flex flex-col gap-4">
        <label className="flex flex-col gap-2 text-lg font-semibold">
          Planilha de propriedades (.xlsx)
          <input
            type="file"
            accept=".xlsx"
            className={CAMPO}
            onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
          />
        </label>
        <div>
          <button type="button" className={BOTAO_PRINCIPAL} disabled={!arquivo || lendo} onClick={lerPlanilha}>
            {lendo ? "Lendo a planilha..." : "Ler planilha"}
          </button>
        </div>
        {erro && (
          <p role="alert" className={ERRO}>
            {erro}
          </p>
        )}
      </div>
    );
  }

  if (fase === "previa" && previa) {
    return (
      <div className="mt-4">
        <p className="text-lg text-ink-soft">
          Prévia de <strong>{arquivo?.name}</strong>. Nada foi gravado ainda.
        </p>

        {previa.erros.length > 0 && (
          <div role="alert" className={ERRO}>
            <p className="font-semibold">A planilha foi recusada:</p>
            <ul className="mt-1 list-disc pl-6">
              {previa.erros.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        )}

        {previa.erros.length === 0 && (
          <>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Numero rotulo="Propriedades na planilha" valor={previa.total} />
              <Numero rotulo="A criar" valor={previa.aCriar} />
              <Numero rotulo="Já existem" valor={previa.jaExistem} />
              <Numero rotulo="Em conflito" valor={previa.conflitos.length} />
              <Numero rotulo="Contatos novos" valor={previa.contatosNovos} />
              <Numero rotulo="Contatos reaproveitados" valor={previa.contatosReaproveitados} />
              <Numero rotulo="Visitas a confirmar" valor={previa.aConfirmar.length} />
              <Numero rotulo="Avisos" valor={previa.avisos.length} />
            </div>

            {previa.visitas.length > 0 && (
              <div className="mt-6">
                <h3 className="text-lg font-semibold">Visitas que serão criadas</h3>
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full text-left text-lg">
                    <thead>
                      <tr className="border-b border-line">
                        <th className="py-2 pr-4">Expedição</th>
                        <th className="py-2 pr-4">Ano</th>
                        <th className="py-2">Visitas</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previa.visitas.map((v) => (
                        <tr key={`${v.expedicao}|${v.ano}`} className="border-b border-line">
                          <td className="py-2 pr-4">{v.expedicao}</td>
                          <td className="py-2 pr-4">{v.ano}</td>
                          <td className="py-2">{v.quantidade}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {previa.conflitos.length > 0 && (
              <details open className="mt-6 rounded-xl border border-danger px-4 py-3">
                <summary className="min-h-12 cursor-pointer py-2 text-lg font-semibold text-danger">
                  Conflitos ({previa.conflitos.length}): importação bloqueada
                </summary>
                <p className="mt-2 text-base">
                  Estes códigos já pertencem a propriedades que não vieram da importação. Para cada uma, apague
                  essa propriedade em Supabase → Table Editor → propriedades e leia a planilha de novo.
                </p>
                <ul className="mt-2 list-disc pl-6 text-base">
                  {previa.conflitos.map((c) => (
                    <li key={c.codigo}>
                      Código {c.codigo}: {c.nome}
                    </li>
                  ))}
                </ul>
              </details>
            )}

            {previa.aConfirmar.length > 0 && (
              <details className="mt-4 rounded-xl border border-line px-4 py-3">
                <summary className="min-h-12 cursor-pointer py-2 text-lg font-semibold">
                  Visitas a confirmar ({previa.aConfirmar.length})
                </summary>
                <p className="mt-2 text-base text-ink-soft">
                  A planilha não diz de qual expedição foi a visita. Elas entram como pendentes e você decide
                  depois, em Administração → Visitas a confirmar.
                </p>
                <ul className="mt-2 list-disc pl-6 text-base">
                  {previa.aConfirmar.map((c) => (
                    <li key={`${c.codigo}|${c.ano}`}>
                      Código {c.codigo}: {c.nome} ({c.ano})
                    </li>
                  ))}
                </ul>
              </details>
            )}

            {previa.avisos.length > 0 && (
              <details className="mt-4 rounded-xl border border-line px-4 py-3">
                <summary className="min-h-12 cursor-pointer py-2 text-lg font-semibold">
                  Avisos ({previa.avisos.length})
                </summary>
                <ul className="mt-2 list-disc pl-6 text-base">
                  {previa.avisos.map((a, i) => (
                    <li key={`${a.codigo}|${i}`}>
                      Código {a.codigo}: {a.texto}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </>
        )}

        {erro && (
          <p role="alert" className={ERRO}>
            {erro}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className={BOTAO_PRINCIPAL} disabled={!previa.podeImportar} onClick={importar}>
            {erro ? "Tentar de novo" : "Importar agora"}
          </button>
          <button type="button" className={BOTAO_SECUNDARIO} onClick={recomecar}>
            Escolher outra planilha
          </button>
        </div>
      </div>
    );
  }

  if (fase === "importando") {
    const pct = progresso.total > 0 ? Math.round((progresso.feitos / progresso.total) * 100) : 0;
    return (
      <div className="mt-4" aria-live="polite">
        <p className="text-lg font-semibold">
          Importando... {progresso.feitos} de {progresso.total} propriedades
        </p>
        <div className="mt-3 h-4 overflow-hidden rounded-full bg-brand-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-brand-700" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-3 text-base text-ink-soft">Não feche esta aba até terminar.</p>
      </div>
    );
  }

  if (fase === "relatorio" && relatorio) {
    const proximo = linhas.reduce((m, l) => Math.max(m, l.codigo), 0) + 1;
    return (
      <div className="mt-4">
        <p className="text-lg font-semibold">Importação concluída.</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Numero rotulo="Propriedades criadas" valor={relatorio.criadas} />
          <Numero rotulo="Já existiam" valor={relatorio.ja_existiam} />
          <Numero rotulo="Visitas criadas" valor={relatorio.visitas_criadas} />
          <Numero rotulo="Contatos criados" valor={relatorio.contatos_criados} />
          <Numero rotulo="Contatos reaproveitados" valor={relatorio.contatos_reaproveitados} />
          <Numero rotulo="Visitas a confirmar" valor={relatorio.visitas_a_confirmar} />
        </div>
        <p className="mt-4 text-lg">O próximo código novo será {proximo}.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/propriedades" className={BOTAO_SECUNDARIO}>
            Ver propriedades
          </Link>
          {relatorio.visitas_a_confirmar > 0 && (
            <Link href="/administracao/visitas-a-confirmar" className={BOTAO_SECUNDARIO}>
              Resolver visitas a confirmar
            </Link>
          )}
        </div>
      </div>
    );
  }

  return null;
}
