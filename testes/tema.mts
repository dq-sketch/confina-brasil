import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { contraste } from "../src/lib/cores.ts";
import { EXPEDICOES_COM_MARCA } from "../src/lib/expedicoes.ts";

// Lê o próprio globals.css: se alguém mudar uma cor e quebrar a leitura, o teste avisa.
const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");

const tema = css.match(/@theme\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
function cor(nome: string): string {
  const m = tema.match(new RegExp(`--color-${nome}:\\s*(#[0-9a-fA-F]{6})`));
  assert.ok(m, `cor do tema não encontrada: ${nome}`);
  return m[1];
}

const BRANCO = "#ffffff";

// ---- tema geral ----
assert.ok(contraste(cor("ink"), cor("surface")) >= 7, "texto sobre o fundo da página");
assert.ok(contraste(cor("brand-700"), BRANCO) >= 7, "botão principal: texto branco");
assert.ok(contraste(cor("brand-600"), BRANCO) >= 3, "foco e bordas");
assert.ok(contraste(cor("ink-soft"), BRANCO) >= 4.5, "texto secundário");
assert.ok(contraste(cor("brand-800"), cor("brand-100")) >= 4.5, "texto sobre selo claro");
assert.ok(contraste(cor("danger"), cor("danger-soft")) >= 4.5, "mensagem de erro");
cor("scot-ouro");
cor("scot-azul");

// ---- uma cor por expedição, definida só no CSS ----
for (const slug of EXPEDICOES_COM_MARCA) {
  const bloco = css.match(new RegExp(`\\[data-expedicao="${slug}"\\]\\s*\\{([^}]*)\\}`))?.[1];
  assert.ok(bloco, `bloco do CSS ausente para ${slug}`);
  const v = (nome: string) => {
    const m = bloco.match(new RegExp(`--exp-${nome}:\\s*(#[0-9a-fA-F]{6})`));
    assert.ok(m, `--exp-${nome} ausente em ${slug}`);
    return m[1];
  };
  const [forte, suave, destaque] = [v("forte"), v("suave"), v("destaque")];
  assert.ok(contraste(forte, BRANCO) >= 4.5, `${slug}: cor forte como texto/botão`);
  assert.ok(contraste(forte, suave) >= 4.5, `${slug}: cor forte sobre o fundo suave`);
  assert.ok(contraste(cor("ink"), destaque) >= 4.5, `${slug}: texto escuro sobre o destaque`);
}
// Visual neutro (expedição sem registro) também precisa existir.
assert.match(css, /:root\s*\{[^}]*--exp-forte:/, "valores neutros em :root");
