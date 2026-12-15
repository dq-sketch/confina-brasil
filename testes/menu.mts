import assert from "node:assert/strict";
import { itemAtivo } from "../src/lib/menu.ts";

const ADMIN = ["/questionarios", "/usuarios"];

// Início só acende em "/"
assert.equal(itemAtivo("/", "/"), true);
assert.equal(itemAtivo("/propriedades", "/"), false);

// Rotas internas acendem o item da seção
assert.equal(itemAtivo("/expedicoes", "/expedicoes"), true);
assert.equal(itemAtivo("/expedicoes/confina-brasil", "/expedicoes"), true);
assert.equal(itemAtivo("/propriedades/abc/editar", "/propriedades"), true);

// Parecido não é igual: o segmento tem de bater inteiro
assert.equal(itemAtivo("/propriedades-x", "/propriedades"), false);

// Administração acende também em Questionários e Usuários (e nas telas internas deles)
assert.equal(itemAtivo("/administracao", "/administracao", ADMIN), true);
assert.equal(itemAtivo("/questionarios/abc/editar", "/administracao", ADMIN), true);
assert.equal(itemAtivo("/usuarios", "/administracao", ADMIN), true);
assert.equal(itemAtivo("/propriedades", "/administracao", ADMIN), false);
assert.equal(itemAtivo("/questionarios-x", "/administracao", ADMIN), false);
