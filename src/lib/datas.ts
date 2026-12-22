const FUSO = "America/Sao_Paulo";

function partes(data: Date) {
  const mapa: Record<string, string> = {};
  for (const p of new Intl.DateTimeFormat("pt-BR", {
    timeZone: FUSO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(data)) {
    mapa[p.type] = p.value;
  }
  return mapa;
}

// 2026-12-14 -> "261214" (horário de Brasília), usado no nome dos arquivos.
export function dataAAMMDD(data: Date): string {
  const { year, month, day } = partes(data);
  return `${year.slice(-2)}${month}${day}`;
}

// 2026-12-14 -> "14/12/2026" (horário de Brasília).
export function dataBr(valor: string | Date): string {
  const { year, month, day } = partes(
    typeof valor === "string" ? new Date(valor) : valor,
  );
  return `${day}/${month}/${year}`;
}

// Dia de calendário ("2026-12-16", como vem de uma coluna `date` do banco) -> "16/12/2026".
// Sem passar por fuso: uma data sem hora não pode voltar um dia.
export function dataBrDeDia(dia: string): string {
  const [ano, mes, d] = dia.slice(0, 10).split("-");
  return `${d}/${mes}/${ano}`;
}

// O dia de hoje em Brasília, "AAAA-MM-DD" (para gravar em colunas `date`).
export function hojeBr(agora: Date = new Date()): string {
  const { year, month, day } = partes(agora);
  return `${year}-${month}-${day}`;
}
