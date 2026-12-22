import assert from "node:assert/strict";
import { dataAAMMDD, dataBr, dataBrDeDia, hojeBr } from "../src/lib/datas.ts";
import ExcelJS from "exceljs";
assert.equal(dataAAMMDD(new Date("2026-12-14T15:00:00Z")), "261214");
assert.equal(dataAAMMDD(new Date("2026-12-15T01:30:00Z")), "261214"); // 22:30 em Brasília
assert.equal(dataBr("2026-12-14T15:00:00Z"), "14/12/2026");
// data de calendário (coluna "date" do banco) não pode voltar um dia por causa do fuso
assert.equal(dataBrDeDia("2026-12-16"), "16/12/2026");
assert.equal(dataBrDeDia("2026-01-01"), "01/01/2026");
// "hoje" é o dia em Brasília: 22:30 de 14/12 em Brasília (01:30Z do dia 15) ainda é 14/12
assert.equal(hojeBr(new Date("2026-12-15T01:30:00Z")), "2026-12-14");
assert.equal(hojeBr(new Date("2026-12-14T15:00:00Z")), "2026-12-14");
const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet("P");
ws.columns=[{header:"Código",key:"c"},{header:"Nome",key:"n"}]; ws.addRow({c:100,n:"Faz. Teste"});
const buf = await wb.xlsx.writeBuffer(); assert.ok(buf.byteLength>1000);
console.log("ok", buf.byteLength);
