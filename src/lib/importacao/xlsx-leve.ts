// Leitor leve de .xlsx: abre o arquivo (que é um zip) e lê SÓ a aba pedida.
// Por que não o exceljs: ele carrega TODAS as abas, e a planilha da empresa tem abas enormes
// (8 MB, comentários, centenas de hiperlinks) que travam o navegador. Aqui as outras abas nem são abertas.
import JSZip from "jszip";
import type { Celula } from "./planilha.ts";

const ENTIDADES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function decodificar(t: string): string {
  return t.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return ENTIDADES[e.toLowerCase()] ?? m;
  });
}

function atributos(tag: string): Record<string, string> {
  const a: Record<string, string> = {};
  for (const m of tag.matchAll(/([\w:.-]+)\s*=\s*"([^"]*)"/g)) a[m[1]] = decodificar(m[2]);
  return a;
}

// Junta os trechos <t> (texto formatado vem em vários), sem o fonético (<rPh>).
function textoDe(xml: string): string {
  const semFonetico = xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, "");
  let s = "";
  for (const m of semFonetico.matchAll(/<t\b[^>]*?(?:\/>|>([\s\S]*?)<\/t>)/g)) s += decodificar(m[1] ?? "");
  return s;
}

function caminhoNoZip(alvo: string): string {
  return alvo.startsWith("/") ? alvo.slice(1) : `xl/${alvo}`;
}

function relacoes(xml: string): Map<string, string> {
  const r = new Map<string, string>();
  for (const m of xml.matchAll(/<Relationship\b[^>]*>/g)) {
    const a = atributos(m[0]);
    if (a.Id && a.Target) r.set(a.Id, a.Target);
  }
  return r;
}

// "AB12" -> { coluna: 27 (índice a partir de 0), linha: 12 }
function posicao(ref: string): { coluna: number; linha: number } | null {
  const m = /^([A-Za-z]+)(\d+)$/.exec(ref);
  if (!m) return null;
  let coluna = 0;
  for (const ch of m[1].toUpperCase()) coluna = coluna * 26 + (ch.charCodeAt(0) - 64);
  return { coluna: coluna - 1, linha: Number(m[2]) };
}

// Devolve a aba como matriz (linha 1 = índice 0), ou `null` se o arquivo não tem a aba.
// Lança erro se o arquivo não for um .xlsx (zip) válido.
export async function lerAbaDoXlsx(buffer: ArrayBuffer, nomeDaAba: string): Promise<Celula[][] | null> {
  const zip = await JSZip.loadAsync(buffer);
  const ler = async (caminho: string) => (await zip.file(caminho)?.async("string")) ?? null;

  const pasta = await ler("xl/workbook.xml");
  const relsPasta = await ler("xl/_rels/workbook.xml.rels");
  if (!pasta || !relsPasta) throw new Error("Não é um .xlsx");

  let alvo: string | null = null;
  const rels = relacoes(relsPasta);
  for (const m of pasta.matchAll(/<sheet\b[^>]*>/g)) {
    const a = atributos(m[0]);
    const id = Object.entries(a).find(([k]) => k.endsWith(":id"))?.[1];
    if (a.name === nomeDaAba && id) alvo = rels.get(id) ?? null;
  }
  if (!alvo) return null;
  const caminhoAba = caminhoNoZip(alvo);
  const xmlAba = await ler(caminhoAba);
  if (!xmlAba) return null;

  const compartilhadas: string[] = [];
  const xmlStrings = await ler("xl/sharedStrings.xml");
  if (xmlStrings) for (const m of xmlStrings.matchAll(/<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g)) compartilhadas.push(textoDe(m[1] ?? ""));

  // Hiperlinks externos desta aba: célula -> endereço.
  const links = new Map<string, string>();
  const nomeRels = caminhoAba.replace(/([^/]+)$/, "_rels/$1.rels");
  const xmlRels = await ler(nomeRels);
  if (xmlRels) {
    const r = relacoes(xmlRels);
    for (const m of xmlAba.matchAll(/<hyperlink\b[^>]*>/g)) {
      const a = atributos(m[0]);
      const id = Object.entries(a).find(([k]) => k.endsWith(":id"))?.[1];
      const url = id ? r.get(id) : undefined;
      if (a.ref && url) links.set(a.ref.split(":")[0], url);
    }
  }

  const linhas = new Map<number, Map<number, Celula>>();
  let maiorLinha = 0;
  let maiorColuna = -1;
  for (const m of xmlAba.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
    const a = atributos(m[1]);
    const pos = a.r ? posicao(a.r) : null;
    const corpo = m[2];
    if (!pos || !corpo) continue;
    const v = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(corpo)?.[1];
    let valor: Celula = null;
    if (a.t === "inlineStr") valor = textoDe(/<is\b[\s\S]*?<\/is>/.exec(corpo)?.[0] ?? "");
    else if (v !== undefined) {
      if (a.t === "s") valor = compartilhadas[Number(v)] ?? null;
      else if (a.t === "str") valor = decodificar(v);
      else if (a.t === "b") valor = v.trim() === "1" ? 1 : 0;
      else if (a.t === "e") valor = null;
      else valor = v.trim() === "" || Number.isNaN(Number(v)) ? null : Number(v);
    }
    if (valor === null) continue;
    const url = links.get(a.r);
    if (url) valor = { text: String(valor), hyperlink: url };
    if (!linhas.has(pos.linha)) linhas.set(pos.linha, new Map());
    linhas.get(pos.linha)!.set(pos.coluna, valor);
    maiorLinha = Math.max(maiorLinha, pos.linha);
    maiorColuna = Math.max(maiorColuna, pos.coluna);
  }

  const matriz: Celula[][] = [];
  for (let l = 1; l <= maiorLinha; l++) {
    const cels = linhas.get(l);
    matriz.push(Array.from({ length: maiorColuna + 1 }, (_, c) => cels?.get(c) ?? null));
  }
  return matriz;
}
