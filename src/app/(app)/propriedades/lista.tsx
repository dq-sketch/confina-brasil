"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Propriedade } from "@/lib/tipos";
import { semAcento } from "@/lib/texto";
import { dataAAMMDD, dataBr } from "@/lib/datas";

export type LinhaPropriedade = Propriedade & {
  criador: { nome: string } | null;
};

export function ListaPropriedades({
  propriedades,
  admin,
}: {
  propriedades: LinhaPropriedade[];
  admin: boolean;
}) {
  const [busca, setBusca] = useState("");
  const [exportando, setExportando] = useState(false);
  const [erroExport, setErroExport] = useState<string | null>(null);

  const filtradas = useMemo(() => {
    const termo = semAcento(busca.trim());
    if (!termo) return propriedades;
    return propriedades.filter((p) =>
      semAcento(
        [p.codigo, p.nome, p.responsavel, p.cidade, p.uf].filter(Boolean).join(" "),
      ).includes(termo),
    );
  }, [busca, propriedades]);

  async function baixarPlanilhaGeral() {
    setErroExport(null);
    setExportando(true);
    try {
      const ExcelJS = (await import("exceljs")).default;
      const pasta = new ExcelJS.Workbook();
      const aba = pasta.addWorksheet("Propriedades");

      aba.columns = [
        { header: "Código", key: "codigo", width: 10 },
        { header: "Nome", key: "nome", width: 34 },
        { header: "Responsável", key: "responsavel", width: 28 },
        { header: "Telefone", key: "telefone", width: 16 },
        { header: "Celular", key: "celular", width: 16 },
        { header: "E-mail", key: "email", width: 30 },
        { header: "Cidade", key: "cidade", width: 24 },
        { header: "UF", key: "uf", width: 6 },
        { header: "Latitude", key: "latitude", width: 14 },
        { header: "Longitude", key: "longitude", width: 14 },
        { header: "Observações", key: "observacoes", width: 40 },
        { header: "Cadastrado por", key: "criador", width: 22 },
        { header: "Cadastrado em", key: "criado_em", width: 16 },
      ];
      aba.getRow(1).font = { bold: true };
      aba.views = [{ state: "frozen", ySplit: 1 }];

      [...propriedades]
        .sort((a, b) => a.codigo - b.codigo)
        .forEach((p) =>
          aba.addRow({
            codigo: p.codigo,
            nome: p.nome,
            responsavel: p.responsavel ?? "",
            telefone: p.telefone ?? "",
            celular: p.celular ?? "",
            email: p.email ?? "",
            cidade: p.cidade ?? "",
            uf: p.uf ?? "",
            latitude: p.latitude ?? "",
            longitude: p.longitude ?? "",
            observacoes: p.observacoes ?? "",
            criador: p.criador?.nome ?? "",
            criado_em: dataBr(p.criado_em),
          }),
        );
      aba.autoFilter = { from: "A1", to: "M1" };

      const buffer = await pasta.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${dataAAMMDD(new Date())}_PlanilhaGeralPropriedades.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setErroExport("Não foi possível gerar a planilha. Tente novamente.");
    } finally {
      setExportando(false);
    }
  }

  return (
    <>
      <div className="mt-6 flex flex-wrap items-end gap-4">
        <label className="flex min-w-64 flex-1 flex-col gap-2 text-lg font-medium">
          Buscar
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Nome, código, cidade ou responsável"
            className="min-h-14 rounded-xl border border-line bg-white px-4 text-lg font-normal focus:border-brand-600 focus:outline-2 focus:outline-brand-600"
          />
        </label>

        {admin && (
          <button
            type="button"
            onClick={baixarPlanilhaGeral}
            disabled={exportando || propriedades.length === 0}
            className="min-h-14 cursor-pointer rounded-xl border border-brand-700 bg-white px-6 text-lg font-semibold text-brand-700 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {exportando ? "Gerando..." : "Baixar planilha geral (Excel)"}
          </button>
        )}
      </div>

      {erroExport && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger"
        >
          {erroExport}
        </p>
      )}

      <p className="mt-6 text-base text-ink-soft">
        {filtradas.length} de {propriedades.length} propriedades
      </p>

      {filtradas.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-line bg-white p-6 text-lg text-ink-soft">
          {propriedades.length === 0
            ? "Nenhuma propriedade cadastrada ainda."
            : "Nenhuma propriedade encontrada para essa busca."}
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {filtradas.map((p) => (
            <li key={p.id}>
              <Link
                href={`/propriedades/${p.id}`}
                className="flex flex-wrap items-center gap-x-6 gap-y-1 rounded-2xl border border-line bg-white p-5 hover:border-brand-600"
              >
                <span className="w-16 text-lg font-semibold text-brand-700">
                  #{p.codigo}
                </span>
                <span className="min-w-48 flex-1 text-lg font-semibold">
                  {p.nome}
                </span>
                <span className="text-base text-ink-soft">
                  {[p.cidade, p.uf].filter(Boolean).join("/") || "—"}
                </span>
                <span className="min-w-40 text-base text-ink-soft">
                  {p.responsavel || "—"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
