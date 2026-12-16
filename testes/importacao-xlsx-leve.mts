import assert from "node:assert/strict";
import JSZip from "jszip";
import { lerAbaDoXlsx } from "../src/lib/importacao/xlsx-leve.ts";

// Planilha INVENTADA montada na hora: nenhum dado real. A aba "Base geral" é a segunda do arquivo,
// e há uma aba pesada "Outra" que nunca pode ser lida.
async function montar(opcoes: { semAba?: boolean } = {}): Promise<ArrayBuffer> {
  const z = new JSZip();
  z.file("[Content_Types].xml", "<Types/>");
  z.file(
    "xl/workbook.xml",
    `<workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>
      <sheet name="Outra &amp; mais" sheetId="1" r:id="rId1"/>
      <sheet sheetId="2" name="${opcoes.semAba ? "Nome errado" : "Base geral"}" r:id="rId2"/></sheets></workbook>`,
  );
  z.file(
    "xl/_rels/workbook.xml.rels",
    `<Relationships><Relationship Id="rId2" Type="x" Target="worksheets/sheet2.xml"/><Relationship Id="rId1" Type="x" Target="/xl/worksheets/sheet1.xml"/></Relationships>`,
  );
  z.file(
    "xl/sharedStrings.xml",
    `<sst><si><t>ID</t></si><si><t>Nome Completo</t></si><si><r><t>Ana </t></r><r><rPr/><t xml:space="preserve">Souza</t></r><rPh><t>ignorar</t></rPh></si>
     <si><t>Localização</t></si><si><t>Ver no mapa</t></si><si><t>a &amp; b &lt;c&gt;</t></si></sst>`,
  );
  z.file("xl/worksheets/sheet1.xml", `<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c></row></sheetData></worksheet>`);
  z.file(
    "xl/worksheets/sheet2.xml",
    `<worksheet><sheetData>
      <row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="D1" t="s"><v>3</v></c></row>
      <row r="2"><c r="A2"><v>12</v></c><c r="B2" t="s"><v>2</v></c><c r="C2" t="inlineStr"><is><t>texto direto</t></is></c><c r="D2" t="s"><v>4</v></c></row>
      <row r="3"><c r="A3" s="4"/><c r="B3" t="str"><f>A1</f><v>de fórmula</v></c><c r="C3" t="b"><v>1</v></c><c r="D3" t="e"><v>#N/A</v></c></row>
      <row r="5"><c r="A5"><v>7</v></c><c r="B5" t="s"><v>5</v></c></row>
      </sheetData>
      <hyperlinks><hyperlink ref="D2" r:id="rId9"/><hyperlink ref="B5" location="Outra!A1"/></hyperlinks></worksheet>`,
  );
  z.file(
    "xl/worksheets/_rels/sheet2.xml.rels",
    `<Relationships><Relationship Id="rId9" Type="x" Target="https://exemplo.com/mapa?a=1&amp;b=2" TargetMode="External"/></Relationships>`,
  );
  return z.generateAsync({ type: "arraybuffer" });
}

// ---- lê só a aba pedida (mesmo com o nome fora da ordem e com "&" no nome de outra aba) ----
{
  const m = await lerAbaDoXlsx(await montar(), "Base geral");
  assert.ok(m);
  assert.equal(m.length, 5); // linhas 1 a 5 (a 4 vazia)
  assert.deepEqual(m[0], ["ID", "Nome Completo", null, "Localização"]);
  assert.equal(m[1][0], 12);
  assert.equal(m[1][1], "Ana Souza"); // texto formatado junto, sem o fonético
  assert.equal(m[1][2], "texto direto");
  assert.deepEqual(m[1][3], { text: "Ver no mapa", hyperlink: "https://exemplo.com/mapa?a=1&b=2" });
  assert.equal(m[2][0], null); // célula só com estilo
  assert.equal(m[2][1], "de fórmula");
  assert.equal(m[2][3], null); // erro do Excel
  assert.deepEqual(m[3], [null, null, null, null]); // linha sem células
  assert.equal(m[4][1], "a & b <c>"); // entidades XML decodificadas; hiperlink interno ignorado
}

// ---- aba inexistente: devolve null (quem chama mostra a mensagem) ----
assert.equal(await lerAbaDoXlsx(await montar({ semAba: true }), "Base geral"), null);

// ---- arquivo que não é zip: erro, para a tela dizer que não é .xlsx ----
await assert.rejects(() => lerAbaDoXlsx(new TextEncoder().encode("não sou planilha").buffer as ArrayBuffer, "Base geral"));

console.log("ok");
