import assert from "node:assert/strict";
import { COLUNAS_OBRIGATORIAS, type LinhaBruta } from "../src/lib/importacao/planilha.ts";
import { montarLinha, type EdicaoConhecida } from "../src/lib/importacao/montar.ts";

// Linhas INVENTADAS: nenhum dado real da planilha entra no repositório.
const EDICOES: EdicaoConhecida[] = [
  ...[2020, 2021, 2022, 2023, 2024, 2025, 2026].map((ano) => ({ expedicao: "Confina Brasil", ano })),
  ...[2024, 2025, 2026].map((ano) => ({ expedicao: "Circuito Cria", ano })),
  { expedicao: "Ordenha Brasil", ano: 2026 },
];

function bruta(codigo: number, valores: Record<string, string | number | null>): LinhaBruta {
  const celulas: Record<string, string | number | null> = {};
  for (const c of COLUNAS_OBRIGATORIAS) celulas[c] = valores[c] ?? null;
  celulas["ID"] = codigo;
  return { linhaPlanilha: codigo + 1, codigo, celulas };
}
const base = { "Nome Completo": "Pessoa Teste", Propriedade: "Fazenda Teste" };
const visitas = (v: Record<string, string | number | null>) => montarLinha(bruta(1, { ...base, ...v }), EDICOES);
const resumo = (l: ReturnType<typeof montarLinha>) => l.visitas.map((x) => [x.ano, x.expedicao, x.modalidade]);

// (a) Confina: X, Remoto e x minúsculo
{
  const l = visitas({ Expedição: "Confina Brasil", "2021": "X", "2023": "Remoto", "2026": "x" });
  assert.deepEqual(resumo(l), [
    [2021, "Confina Brasil", "presencial"],
    [2023, "Confina Brasil", "remoto"],
    [2026, "Confina Brasil", "presencial"],
  ]);
  assert.deepEqual(l.avisos, []);
}

// (b) Circuito Cria: antes de 2024 era Confina (com aviso); de 2024 em diante, Circuito Cria
{
  const l = visitas({ Expedição: "Circuito Cria", "2022": "X", "2025": "X" });
  assert.deepEqual(resumo(l), [
    [2022, "Confina Brasil", "presencial"],
    [2025, "Circuito Cria", "presencial"],
  ]);
  assert.ok(l.avisos.some((a) => a.includes("2022")));
}

// (c) CB & CC
{
  const l = visitas({ Expedição: "CB & CC", "2022": "X", "2024": "X", "2025": "Remoto", "2026": "CB & CC" });
  assert.deepEqual(resumo(l), [
    [2022, "Confina Brasil", "presencial"],
    [2024, null, "presencial"], // a confirmar
    [2025, null, "remoto"], // a confirmar
    [2026, "Confina Brasil", "presencial"],
    [2026, "Circuito Cria", "presencial"],
  ]);
  const cc = visitas({ Expedição: "CB & CC", "2025": "CC" });
  assert.deepEqual(resumo(cc), [[2025, "Circuito Cria", "presencial"]]);
}

// (d) Ordenha só tem edição em 2026
{
  const l = visitas({ Expedição: "Ordenha Brasil", "2026": "X", "2025": "X" });
  assert.deepEqual(resumo(l), [[2026, "Ordenha Brasil", "presencial"]]);
  assert.ok(l.avisos.some((a) => a.includes("2025")));
}

// (e) marca desconhecida e marca vazia; "CC" antes de 2024 (Circuito Cria ainda não existia)
{
  const l = visitas({ Expedição: "Confina Brasil", "2020": 1, "2021": "  ", "2022": "talvez" });
  assert.deepEqual(l.visitas, []);
  assert.ok(l.avisos.some((a) => a.includes("2020")));
  assert.ok(l.avisos.some((a) => a.includes("2022")));
  assert.equal(l.avisos.some((a) => a.includes("2021")), false);
  const cc = visitas({ Expedição: "CB & CC", "2022": "CC" });
  assert.deepEqual(cc.visitas, []);
  assert.ok(cc.avisos.some((a) => a.includes("2022")));
}

// expedição desconhecida na linha, depois de 2023: a confirmar, com aviso
{
  const l = visitas({ Expedição: "Outra Coisa", "2025": "X" });
  assert.deepEqual(resumo(l), [[2025, null, "presencial"]]);
  assert.ok(l.avisos.length >= 1);
}

// (f) pessoa sem nome; propriedade sem nome
{
  const l = montarLinha(bruta(12, { "Nome Completo": "-", Propriedade: "-", "Telefone celular": "(11) 90000-1111" }), EDICOES);
  assert.equal(l.contato, null);
  assert.equal(l.propriedade.nome, "(sem nome — ID 12)");
  assert.ok(l.avisos.length >= 2);
  assert.equal(l.propriedade.responsavel, null);
  assert.equal(l.propriedade.celular, "(11) 90000-1111"); // o telefone continua no cadastro
}

// (g) vários telefones e e-mails
{
  const l = montarLinha(
    bruta(2, {
      ...base,
      "Telefone celular": "(17) 91111-2222 / (17) 93333-4444",
      "Telefone fixo": "(17) 3000-0000",
      "Endereço eletrônico (e-mail)": "A@x.com; b@y.com",
    }),
    EDICOES,
  );
  assert.deepEqual(
    l.meios.map((m) => [m.tipo, m.ordem, m.valor_normalizado]),
    [
      ["celular", 1, "17911112222"],
      ["celular", 2, "17933334444"],
      ["fixo", 1, "1730000000"],
      ["email", 1, "a@x.com"],
      ["email", 2, "b@y.com"],
    ],
  );
  assert.equal(l.propriedade.celular, "(17) 91111-2222");
  assert.equal(l.propriedade.telefone, "(17) 3000-0000");
  assert.equal(l.propriedade.email, "A@x.com");
  assert.equal(l.propriedade.responsavel, "Pessoa Teste");
  assert.equal(l.contato?.chave, "pessoa teste");
}

// (h) capacidade, matrizes e atividades
{
  const l = montarLinha(
    bruta(3, { ...base, "Capacidade estática": "Não informada", "Nº de matrizes": "6.00", Atividades: "Cria, Engorda/Terminação, TIP" }),
    EDICOES,
  );
  assert.equal(l.propriedade.capacidade_estatica, null);
  assert.equal(l.propriedade.capacidade_estatica_original, "Não informada");
  assert.equal(l.propriedade.numero_matrizes, 6);
  assert.equal(l.propriedade.numero_matrizes_original, "6.00");
  assert.deepEqual(l.propriedade.atividades, ["Cria", "Engorda/Terminação"]);
  assert.equal(l.propriedade.atividades_original, "Cria, Engorda/Terminação, TIP");
  assert.ok(l.avisos.some((a) => a.includes("TIP")));
  const num = montarLinha(bruta(4, { ...base, "Capacidade estática": 5000, "Nº de matrizes": "-" }), EDICOES);
  assert.equal(num.propriedade.capacidade_estatica, 5000);
  assert.equal(num.propriedade.capacidade_estatica_original, "5000");
  assert.equal(num.propriedade.numero_matrizes, null);
  assert.equal(num.propriedade.numero_matrizes_original, null);
}

// (i) idade, sexo, UF
{
  const l = montarLinha(bruta(5, { ...base, Idade: "56, 54", Sexo: "M ", UF: "sp", Cargo: "Gerente", Escolaridade: "Ensino  médio" }), EDICOES);
  assert.equal(l.contato?.idade, null);
  assert.equal(l.contato?.idade_ano, null);
  assert.equal(l.contato?.sexo, "M");
  assert.equal(l.contato?.escolaridade, "Ensino médio");
  assert.equal(l.propriedade.uf, "SP");
  const l2 = montarLinha(bruta(6, { ...base, Idade: 35, Sexo: "-", UF: "São Paulo" }), EDICOES);
  assert.equal(l2.contato?.idade, 35);
  assert.equal(l2.contato?.idade_ano, 2025);
  assert.equal(l2.contato?.sexo, null);
  assert.equal(l2.propriedade.uf, null);
  assert.ok(l2.avisos.some((a) => /UF/.test(a)));
  assert.equal(montarLinha(bruta(7, { ...base, Idade: 200 }), EDICOES).contato?.idade, null);
}

// campos de endereço e observação seguem para a propriedade
{
  const l = montarLinha(
    bruta(8, {
      ...base,
      "Endereço da fazenda": "Estrada X, km 3",
      Complemento: "-",
      Bairro: "Zona Rural",
      CEP: "00000-000",
      Cidade: "Cidade Y",
      Localização: "https://exemplo.com/mapa",
      "Contato da fazenda": "(11) 3000-1111",
      Observação: "Nota inventada",
    }),
    EDICOES,
  );
  assert.equal(l.propriedade.endereco, "Estrada X, km 3");
  assert.equal(l.propriedade.complemento, null);
  assert.equal(l.propriedade.bairro, "Zona Rural");
  assert.equal(l.propriedade.cep, "00000-000");
  assert.equal(l.propriedade.cidade, "Cidade Y");
  assert.equal(l.propriedade.link_localizacao, "https://exemplo.com/mapa");
  assert.equal(l.propriedade.telefone_fazenda, "(11) 3000-1111");
  assert.equal(l.propriedade.observacoes, "Nota inventada");
  assert.equal(l.linha_planilha, 9);
  assert.equal(l.codigo, 8);
}

// (j) a linha original vai inteira e sem alteração
{
  const entrada = bruta(9, { ...base, Idade: "-", "Nº de matrizes": "Não informado", Cidade: "  Cidade  Z " });
  const l = montarLinha(entrada, EDICOES);
  assert.deepEqual(l.bruto, entrada.celulas);
  assert.equal(l.propriedade.cidade, "Cidade Z"); // o cadastro é limpo; o bruto não
}
