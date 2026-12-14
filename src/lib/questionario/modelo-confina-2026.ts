import type {
  Campo,
  Coluna,
  Condicao,
  Opcao,
  Pergunta,
  Questionario,
  Secao,
  TipoCampo,
} from "./tipos";

// Transcrição do "Questionário de avaliação estratégico (in loco) — Confina Brasil 2026".
// As opções recebem os ids o1, o2, o3... na ordem em que aparecem.
// Marcas no texto da opção: "!" = excludente, "#" = pede texto ("#Outro:" ou "#Não|Qual?").

type Extra = {
  ajuda?: string;
  obrigatoria?: boolean;
  exibirSe?: Condicao;
  id?: string;
};

const idDe = (num: string) => "q" + num.replace(/\./g, "_");

function opcoes(textos: string[]): Opcao[] {
  return textos.map((t, i) => {
    const excludente = t.startsWith("!");
    const pedeTexto = t.startsWith("#");
    const limpo = excludente || pedeTexto ? t.slice(1) : t;
    const [rotulo, rotuloTexto] = limpo.split("|");
    const o: Opcao = { id: `o${i + 1}`, rotulo };
    if (excludente) o.excludente = true;
    if (pedeTexto) {
      o.pedeTexto = true;
      o.rotuloTexto = rotuloTexto ?? "Especifique";
    }
    return o;
  });
}

function base(num: string, enunciado: string, e: Extra = {}) {
  return {
    id: e.id ?? idDe(num),
    numero: num.startsWith("_") ? undefined : num,
    enunciado,
    ...(e.ajuda ? { ajuda: e.ajuda } : {}),
    ...(e.obrigatoria ? { obrigatoria: true } : {}),
    ...(e.exibirSe ? { exibirSe: e.exibirSe } : {}),
  };
}

const sec = (id: string, titulo: string, perguntas: Pergunta[], descricao?: string): Secao => ({
  id,
  titulo,
  ...(descricao ? { descricao } : {}),
  perguntas,
});

const txt = (n: string, en: string, e?: Extra): Pergunta => ({ ...base(n, en, e), tipo: "texto" });
const txl = (n: string, en: string, e?: Extra): Pergunta => ({ ...base(n, en, e), tipo: "textoLongo" });
const dt = (n: string, en: string, e?: Extra): Pergunta => ({ ...base(n, en, e), tipo: "data" });
const tel = (n: string, en: string, e?: Extra): Pergunta => ({ ...base(n, en, e), tipo: "telefone" });
const eml = (n: string, en: string, e?: Extra): Pergunta => ({ ...base(n, en, e), tipo: "email" });
const uf = (n: string, en: string, e?: Extra): Pergunta => ({ ...base(n, en, e), tipo: "uf" });
const sn = (n: string, en: string, e?: Extra): Pergunta => ({ ...base(n, en, e), tipo: "simNao" });
const nu = (n: string, en: string, unidade?: string, e?: Extra): Pergunta => ({
  ...base(n, en, e),
  tipo: "numero",
  ...(unidade ? { unidade } : {}),
});
const un = (n: string, en: string, ops: string[], e?: Extra): Pergunta => ({
  ...base(n, en, e),
  tipo: "escolhaUnica",
  opcoes: opcoes(ops),
});
const mu = (n: string, en: string, ops: string[], e?: Extra): Pergunta => ({
  ...base(n, en, e),
  tipo: "multiplaEscolha",
  opcoes: opcoes(ops),
});
const rk = (
  n: string,
  en: string,
  ops: string[],
  posicoes?: number,
  e?: Extra & { comPercentual?: boolean },
): Pergunta => ({
  ...base(n, en, e),
  tipo: "ranking",
  opcoes: opcoes(ops),
  ...(posicoes ? { posicoes } : {}),
  ...(e?.comPercentual ? { comPercentual: true } : {}),
});

// campo: [id, rótulo, tipo, unidade?]
type DefCampo = [string, string, TipoCampo, string?];
const cp = (
  n: string,
  en: string,
  campos: DefCampo[],
  e?: Extra & { somaDeve?: number },
): Pergunta => ({
  ...base(n, en, e),
  tipo: "campos",
  campos: campos.map(([id, rotulo, tipo, unidade]): Campo => ({
    id,
    rotulo,
    tipo,
    ...(unidade ? { unidade } : {}),
  })),
  ...(e?.somaDeve ? { somaDeve: e.somaDeve } : {}),
});

const linhas = (rotulos: string[]) => rotulos.map((rotulo, i) => ({ id: `l${i + 1}`, rotulo }));
const col = (
  id: string,
  rotulo: string,
  tipo: Coluna["tipo"],
  extra: Partial<Coluna> = {},
): Coluna => ({ id, rotulo, tipo, ...extra });

const tb = (
  n: string,
  en: string,
  linhasRotulos: string[],
  colunas: Coluna[],
  e?: Extra & { livres?: number; rotuloLivre?: string; excludente?: string },
): Pergunta => ({
  ...base(n, en, e),
  tipo: "tabela",
  linhas: linhas(linhasRotulos),
  colunas,
  ...(e?.livres ? { linhasLivres: e.livres, rotuloLinhaLivre: e.rotuloLivre } : {}),
  ...(e?.excludente ? { excludente: e.excludente } : {}),
});

const es = (n: string, en: string, afirmacoes: string[], e?: Extra): Pergunta => ({
  ...base(n, en, e),
  tipo: "escala",
  afirmacoes: linhas(afirmacoes),
  min: 1,
  max: 5,
  rotuloMin: "Discordo totalmente",
  rotuloMax: "Concordo plenamente",
});

const bl = (n: string, en: string, subperguntas: Pergunta[], e?: Extra): Pergunta => ({
  ...base(n, en, e),
  tipo: "bloco",
  subperguntas,
});

const se = (pergunta: string, valor: string): Condicao => ({ pergunta, op: "contem", valor });
const igual = (pergunta: string, valor: string): Condicao => ({ pergunta, op: "igual", valor });

const meses = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

const colunasProducao = [
  col("realiza", "Realiza?", "marcar"),
  col("prod2025", "Produzido em 2025 (cabeças)", "numero"),
  col("proj2026", "Projeção para 2026 (cabeças)", "numero"),
];

const morbidadeOuMortalidade = (numeroId: string, ops: string[], titulo: string) =>
  rk(numeroId, titulo, ops, ops.length);

export const MODELO_CONFINA_2026: Questionario = {
  secoes: [
    sec(
      "identificacao",
      "Identificação",
      [
        dt("_1", "Data", { id: "id_data", obrigatoria: true }),
        un("_2", "Período", ["Manhã", "Tarde", "Integral"], { id: "id_periodo" }),
        txt("_3", "Rota", { id: "id_rota" }),
        txt("_4", "Entrevistador", { id: "id_entrevistador", obrigatoria: true }),
        txt("_5", "Nome", { id: "id_nome", obrigatoria: true }),
        nu("_6", "Idade", "anos", { id: "id_idade" }),
        un("_7", "Sexo", ["F", "M"], { id: "id_sexo" }),
        txt("_8", "Cargo", { id: "id_cargo" }),
        un(
          "_9",
          "Escolaridade",
          [
            "Sem escolaridade formal",
            "Ensino fundamental",
            "Ensino médio",
            "Ensino Técnico",
            "Ensino superior (graduação)",
            "Pós-Graduação",
          ],
          { id: "id_escolaridade" },
        ),
        txt("_10", "Confinamento/fazenda", { id: "id_confinamento" }),
        tel("_11", "Telefone fixo", { id: "id_telefone" }),
        tel("_12", "Telefone celular", { id: "id_celular" }),
        eml("_13", "Endereço eletrônico (e-mail)", { id: "id_email" }),
        txt("_14", "Cidade", { id: "id_cidade" }),
        uf("_15", "UF", { id: "id_uf" }),
      ],
      "Os dados informados devem pertencer ao tomador de decisão da propriedade. Todas as informações pessoais serão mantidas em sigilo.",
    ),

    sec("parte1", "Parte 1 – Informações sobre a propriedade", [
      un("1.1", "Sobre a gestão do confinamento:", [
        "Individual (produtor).",
        "Familiar (sociedade familiar).",
        "Grupo comercial.",
      ]),
      un("1.2", "A pecuária é a principal atividade do(a) proprietário(a)?", [
        "Sim",
        "#Não|Qual a principal?",
      ]),
      un("1.3", "Dentro da propriedade, o confinamento é:", [
        "Única atividade produtiva.",
        "Não é a única, mas é a principal atividade produtiva da propriedade.",
        "Não é a única e considero uma atividade complementar.",
      ]),
      mu("1.4", "Além do confinamento, qual(is) atividade(s) da propriedade:", [
        "Cana-de-açúcar.",
        "Milho.",
        "Soja.",
        "Sorgo.",
        "Algodão.",
        "Capim (silagem/feno).",
        "Citrus.",
        "Suinocultura.",
        "Avicultura.",
        "Leite.",
        "#Outra:",
      ]),
      cp(
        "1.5",
        "Área da propriedade",
        [
          ["area_propria", "Área total — própria", "numero", "ha"],
          ["area_arrendada", "Área total — arrendada", "numero", "ha"],
          ["area_instalacoes", "Área destinada às instalações e benfeitorias do confinamento", "numero", "ha"],
          ["area_pastagem", "Área de pastagem", "numero", "ha"],
          ["pastagem_silagem", "Pastagem — produção de silagem", "percentual", "%"],
          ["area_agricultura", "Área destinada à agricultura", "numero", "ha"],
          ["agricultura_silagem", "Agricultura — produção de silagem", "percentual", "%"],
          ["area_app", "APP/Reserva Legal", "numero", "ha"],
        ],
        {
          ajuda:
            "Entende-se, para a aplicação desse questionário, “área da propriedade” como a área da fazenda onde o confinamento se localiza e está sob gestão do entrevistado.",
        },
      ),
      tb(
        "1.6",
        "Pratica algum tipo de integração?",
        ["ILP", "IPF", "ILPF"],
        [
          col("realiza", "Pratica", "marcar"),
          col("area", "Área (ha)", "numero"),
          col("rebanho", "Rebanho (cabeças)", "numero"),
        ],
        {
          ajuda:
            "Entende-se por integração a realização de diferentes sistemas produtivos implantados em uma mesma área, em consórcio, em rotação ou sucessão.",
        },
      ),
      tb(
        "1.7",
        "Sobre a produção extensiva de gado:",
        ["Cria", "Recria", "Engorda"],
        [col("realiza", "Realiza?", "marcar"), col("valor", "Apenas nessa propriedade (cabeças / área)", "texto")],
        { excludente: "Não possuo gado a pasto." },
      ),
      tb(
        "1.8",
        "Sobre a produção semi-intensiva de gado apenas na propriedade visitada:",
        ["RIP", "TIP"],
        colunasProducao,
        { excludente: "Não realizo." },
      ),
      tb(
        "1.9",
        "Sobre a produção intensiva de gado (uso do confinamento apenas na propriedade pesquisada):",
        [
          "Engorda/Terminação",
          "Sequestro/Resgate",
          "Desmama precoce (cocho)",
          "Recria no cocho",
          "Reprodução (fêmeas)",
          "Genética (testagem)",
          "Estação Pré-Embarque",
        ],
        colunasProducao,
        { excludente: "Não realizo." },
      ),
      cp("1.10", "Caso realize a terminação no confinamento:", [
        ["primeira_prop", "Quando confinou pela primeira vez — na propriedade (ano)", "ano"],
        ["primeira_vida", "Quando confinou pela primeira vez — na vida, experiência do tomador de decisão/proprietário (ano)", "ano"],
        ["capacidade_confin", "Atual capacidade estática — desse confinamento", "numero", "cabeças"],
        ["capacidade_total", "Atual capacidade estática — total, caso possua mais de um confinamento", "numero", "cabeças"],
      ]),
      bl(
        "1.11",
        "Quanto à origem dos bovinos destinados ao confinamento (reposição):",
        [
          cp("1.11.a", "Compra - Bezerro", [["pct", "Parcela da reposição", "percentual", "%"]], { id: "q1_11_bezerro_pct" }),
          rk("1.11.b", "Principal meio de compra de bezerro", ["!Não compra (Criolo).", "Leilão.", "Corretor de gado.", "Direto do produtor.", "Plataformas digitais."], 4, { id: "q1_11_bezerro_meio" }),
          cp("1.11.c", "Compra - Boi magro", [["pct", "Parcela da reposição", "percentual", "%"]], { id: "q1_11_magro_pct" }),
          rk("1.11.d", "Principal meio de compra de boi magro", ["!Não compra.", "Leilão.", "Corretor de gado.", "Direto do produtor.", "Plataformas digitais."], 4, { id: "q1_11_magro_meio" }),
          cp("1.11.e", "Sistema de boitel", [["pct", "Parcela da reposição", "percentual", "%"]], { id: "q1_11_boitel_pct" }),
          mu("1.11.f", "Modelo de boitel", ["!Não trabalha com boitel.", "Parceria (peso de entrada).", "@ produzida.", "Consumo de MS.", "Diária:"], { id: "q1_11_boitel_modelo" }),
          cp("1.11.g", "Valor da diária do boitel", [["diaria", "Diária", "moeda", "R$ por cab./dia"]], { id: "q1_11_boitel_diaria" }),
        ].map((p) => ({ ...p, numero: undefined }) as Pergunta),
        { ajuda: "Assinale o principal meio de compra (enumere em ordem crescente 1, 2, 3... caso exista mais de um)." },
      ),
      nu("1.12", "Em caso de compra da reposição, qual o raio médio:", "km"),
      bl("1.13", "Giros de confinamento (assinale o mês de início de cada ciclo):", [
        { ...un("1.13.a", "Frequência", ["1 ciclo", "2 ciclos", "Ano todo"], { id: "q1_13_frequencia" }), numero: undefined } as Pergunta,
        { ...nu("1.13.b", "Número de giros", undefined, { id: "q1_13_giros" }), numero: undefined } as Pergunta,
        {
          ...tb(
            "1.13.c",
            "Mês de início de cada ciclo",
            ["1º ciclo", "2º ciclo"],
            meses.map((m, i) => col(`m${i + 1}`, m, "marcar")),
            { id: "q1_13_meses" },
          ),
          numero: undefined,
        } as Pergunta,
      ]),
    ]),

    sec("parte2", "Parte 2 – Perfil dos bovinos confinados", [
      rk(
        "2.1",
        "Como são formados os lotes do confinamento?",
        [
          "Peso inicial.",
          "Condição corporal inicial (escore).",
          "Frame corporal.",
          "Padrão racial.",
          "Idade do bovino ou dentição.",
          "Lote do proprietário (boitel).",
          "#Outro:",
        ],
        3,
        { ajuda: "Preencher em 1, 2 e 3." },
      ),
      un("2.2", "O momento de venda (abate) dos bovinos é definido pelo:", ["Indivíduo", "Lote"]),
      rk(
        "2.3",
        "Cite os 2 (dois) critérios mais usados para definir o momento de venda dos bovinos.",
        [
          "Peso vivo.",
          "Curva de consumo.",
          "Preço atual e expectativa de preços.",
          "#Grau de acabamento do indivíduo.|Método:",
          "Datas pré-definidas (contrato ou operacional).",
          "#Outro:",
        ],
        2,
        { ajuda: "Atribua 1 para o mais importante e 2 para o segundo mais importante." },
      ),
      mu("2.4", "Raça dos bovinos confinados:", [
        "Nelore (P.O).",
        "Anelorado.",
        "Outras raças zebuínas.",
        "Britânica pura.",
        "Britânica cruzamento.",
        "Continental pura.",
        "Continental cruzamento.",
        "Composto sintético.",
        "Sem raça definida (cruzado).",
      ]),
      cp(
        "2.5",
        "Termina, principalmente:",
        [
          ["inteiros", "Machos inteiros", "percentual", "%"],
          ["castrados", "Machos castrados", "percentual", "%"],
          ["novilhas", "Novilhas", "percentual", "%"],
          ["vacas", "Vacas vazias", "percentual", "%"],
        ],
        { somaDeve: 100, ajuda: "A soma das porcentagens deve totalizar 100%." },
      ),
      bl("2.6", "Número de indústrias que pretende negociar os bovinos terminados:", [
        { ...un("2.6.a", "Quantidade", ["1", "2", "3", "+3"], { id: "q2_6_qtd" }), numero: undefined } as Pergunta,
        { ...txt("2.6.b", "Qual(is)", { id: "q2_6_quais" }), numero: undefined } as Pergunta,
      ]),
      mu(
        "2.7",
        "Com as indústrias com as quais negocia, você possui algum tipo de parceria formal ou incentivo?",
        [
          "!Não possuo nenhuma parceria ou incentivo",
          "Bonificação por qualidade de carcaça (acabamento)",
          "Bonificação por características raciais (Angus, Wagyu)",
          "Bonificação por protocolos específicos (Boi China, Europa, carbono neutro)",
          "Bonificação por rastreabilidade",
          "Contrato de fornecimento com preço previamente definido",
          "Contrato de fornecimento com escala garantida",
          "Condições especiais de frete",
          "Acesso a crédito ou antecipação de recursos",
          "#Outro (especifique):",
        ],
      ),
      un("2.8", "Você acompanha a classificação de acabamento das suas carcaças?", ["Não acompanho", "Acompanho"]),
      cp(
        "2.8.1",
        "Se sim, quais as médias de classificação (%):",
        [
          ["ausente", "1. Ausente", "percentual", "%"],
          ["escassa", "2. Escassa", "percentual", "%"],
          ["mediana", "3. Mediana", "percentual", "%"],
          ["uniforme", "4. Uniforme", "percentual", "%"],
          ["excessiva", "5. Excessiva", "percentual", "%"],
        ],
        { somaDeve: 100, exibirSe: igual("q2_8", "o2") },
      ),
      un(
        "2.9",
        "Atualmente, você contrata serviço de acompanhamento técnico de abates?",
        ["Sim", "Atualmente não, mas já tive", "Não tenho e nunca tive"],
      ),
      mu(
        "2.9.1",
        "Se SIM, quais informações vocês recebem:",
        [
          "Imagens dos bovinos nos currais da indústria",
          "Imagens das carcaças",
          "Informações detalhadas sobre doenças e condenações dos seus lotes",
          "Relatórios descritivos dos lotes abatidos",
        ],
        { exibirSe: igual("q2_9", "o1") },
      ),
      txl(
        "2.9.2",
        "Se já teve e não tem mais, qual foi o motivo para interromper o acompanhamento? O serviço deixou algo a desejar?",
        { exibirSe: igual("q2_9", "o2") },
      ),
    ]),

    sec("parte3", "Parte 3 – Indicadores zootécnicos", [
      rk(
        "3.1",
        "Qual(is) o(s) principal(is) indicadores zootécnicos para o seu negócio?",
        [
          "GMD (ganho médio diário).",
          "GCM (ganho de carcaça médio).",
          "Eficiência biológica.",
          "Rendimento de carcaça.",
          "Diferença de peso de entrada e saída.",
          "#Outros:",
          "!Não acompanha / considera importante.",
        ],
        2,
        { ajuda: "Atribua 1 para o mais importante e 2 para o segundo mais importante." },
      ),
      tb(
        "3.2",
        "Quanto aos principais indicadores do confinamento:",
        [
          "Idade média de entrada (meses)",
          "Idade média de saída (meses)",
          "Peso médio de entrada (@)",
          "Peso médio de saída (@)",
          "Dias de cocho por ciclo",
          "Consumo MS (kg/cab./dia)",
          "Ganho médio diário (kg/cab.)",
          "Ganho carcaça médio (kg/cab.)",
          "Conversão alimentar* (kg MS/kg PV)",
          "Eficiência biológica**",
          "Rendimento médio carcaça (%)",
        ],
        [
          col("m_min", "Mín.", "numero", { grupo: "Machos" }),
          col("m_med", "Média", "numero", { grupo: "Machos" }),
          col("m_max", "Máx.", "numero", { grupo: "Machos" }),
          col("f_min", "Mín.", "numero", { grupo: "Fêmeas" }),
          col("f_med", "Média", "numero", { grupo: "Fêmeas" }),
          col("f_max", "Máx.", "numero", { grupo: "Fêmeas" }),
        ],
        {
          ajuda:
            "Considere os resultados do giro vigente de confinamento, ou último giro concluído, caso ainda não tenha dados do atual. *Conversão alimentar: kg de matéria seca consumida por kg de ganho de peso vivo. **Eficiência biológica: kg de carcaça produzida por 100 kg de matéria seca consumida (%) → kg de MS para produzir 1@ de carne.",
        },
      ),
    ]),

    sec("parte4", "Parte 4 – Manejo nutricional", [
      un("4.1", "Quem é o responsável por formular a dieta dos bovinos confinados?", [
        "Produtor",
        "Técnico de empresa fornecedora de insumos.",
        "Técnico contratado da propriedade (funcionário regular da fazenda).",
        "Consultor/nutricionista independente.",
        "Não formula a dieta.",
      ]),
      txt("4.2", "Quem é seu atual (principal) fornecedor em nutrição (núcleo)?"),
      un("4.3", "Qual o PRINCIPAL motivo para escolher seu fornecedor?", [
        "Preço.",
        "Assistência técnica.",
        "Relacionamento (parceria).",
        "Qualidade do produto.",
        "Custo-benefício.",
        "Credibilidade.",
        "Gestão de dados.",
        "Tecnologia e inovação nas entregas.",
        "#Outro:",
      ]),
      un("4.4", "Quantidade de tratos diários:", ["1", "2", "3", "4", "Mais de 4"]),
      un("4.5", "Como é feito o manejo de cocho?", [
        "Não realiza controle de consumo.",
        "Leitura matinal, sem ajustes.",
        "Leitura matinal, com ajuste por baia.",
        "Leitura diurna e noturna, com ajuste por baia.",
        "Mais de 2 leituras no dia, com ajuste por baia.",
        "#Outra:",
      ]),
      mu("4.6", "Quais dietas utiliza em seu confinamento, pensando na fase de terminação:", [
        "Adaptação",
        "Crescimento",
        "Terminação 1",
        "Terminação 2",
        "#Outra:",
      ]),
      tb(
        "4.7",
        "Considerando o ano de 2026, preencha a tabela abaixo de acordo com a dieta de TERMINAÇÃO dos bovinos CONFINADOS:",
        [],
        [col("qtd", "Quantidade (kg MS/cab/dia)", "numero")],
        { livres: 12, rotuloLivre: "Insumo" },
      ),
      cp(
        "4.8",
        "Proporção geral da dieta de terminação (considerar na MS):",
        [
          ["volumoso", "Volumoso", "percentual", "%"],
          ["concentrado", "Concentrado", "percentual", "%"],
        ],
        { somaDeve: 100 },
      ),
      tb(
        "4.9",
        "Quais matérias-primas o confinamento mais utilizou nos últimos 3 anos?",
        ["Energético (milho, sorgo etc.)", "Proteico (farelos, caroço etc.)", "Fibra (silagem, bagaço, etc.)"],
        [col("ins1", "1º Insumo", "texto"), col("ins2", "2º Insumo", "texto")],
        {
          ajuda:
            "Detalhar o máximo possível. Ex.: polpa cítrica peletizada, milho úmido, milho moído fino.",
        },
      ),
      un(
        "4.10",
        "Utiliza ou já utilizou algum coproduto da indústria do etanol de milho na dieta dos bovinos?",
        ["Utilizo atualmente.", "Já utilizei, mas não utilizo mais.", "Nunca utilizei."],
      ),
      bl(
        "4.10.1",
        "Quais coprodutos utiliza atualmente?",
        [
          { ...mu("4.10.1.a", "Coprodutos", ["DDG (grão seco de destilaria de milho).", "DDGS (grão seco de destilaria com solúveis).", "WDG (grão úmido de destilaria de milho)."], { id: "q4_10_1_coprodutos" }), numero: undefined } as Pergunta,
          { ...txt("4.10.1.b", "Empresa(s) fornecedora(s)", { id: "q4_10_1_empresas" }), numero: undefined } as Pergunta,
          { ...un("4.10.1.c", "Conhece a FS?", ["Sim", "Não"], { id: "q4_10_1_fs" }), numero: undefined } as Pergunta,
        ],
        { exibirSe: igual("q4_10", "o1") },
      ),
      mu(
        "4.10.2",
        "Em quais sistemas os coprodutos são utilizados?",
        [
          "Cria (creep-feeding)",
          "Recria intensiva no cocho",
          "Recria intensiva a pasto (RIP)",
          "Terminação intensiva a pasto (TIP)",
          "Engorda/terminação em confinamento",
          "Engorda a pasto com suplementação",
        ],
        { exibirSe: igual("q4_10", "o1") },
      ),
      cp(
        "4.10.3",
        "Qual o nível médio de inclusão dos coprodutos na dieta de terminação do confinamento?",
        [
          ["inclusao", "Inclusão na dieta (da MS)", "percentual", "%"],
          ["volume", "Volume médio utilizado", "numero", "toneladas/mês"],
        ],
        { exibirSe: igual("q4_10", "o1") },
      ),
      mu(
        "4.11",
        "Quais fatores mais influenciam sua decisão de usar ou não coprodutos da destilaria do milho?",
        [
          "Preço do insumo",
          "Distância/custo do frete",
          "Conhecimento técnico do produto",
          "Qualidade e estabilidade do produto",
          "Confiança na marca ou fornecedor",
          "Oferta e disponibilidade do produto",
          "Forma de comercialização",
          "Recomendação do técnico/nutricionista",
          "Recomendação de outros produtores",
          "Capacidade/estrutura de armazenamento",
          "Suporte técnico oferecido",
          "Sustentabilidade/rastreabilidade",
          "#Outro:",
        ],
      ),
      mu("4.12", "Utiliza algum dos aditivos abaixo na dieta do confinamento?", [
        "Monensina.",
        "Virginiamicina.",
        "Narasina.",
        "Salinomicina.",
        "Flavomicina.",
        "Adsorventes.",
        "!Nenhum.",
      ]),
      mu("4.13", "Utiliza algum dos ingredientes abaixo na dieta do confinamento?", [
        "Taninos.",
        "Óleos funcionais.",
        "Prebióticos.",
        "Probióticos.",
        "Corantes.",
        "Aromatizantes.",
        "Outros.",
        "!Nenhum.",
      ]),
      mu("4.14", "Como é realizado o armazenamento dos insumos do confinamento (grãos, farelos e resíduos):", [
        "Ar livre",
        "Silos verticais",
        "Silos Bolsas",
        "Barracões/Box",
      ]),
      mu(
        "4.15",
        "Caso UTILIZE silos bolsa, quais alimentos costuma armazenar:",
        ["!Não utiliza", "Silagem", "Milho seco", "Grãos úmidos ou reidratados", "#Outro:"],
        { exibirSe: se("q4_14", "o3") },
      ),
      mu("4.16", "Quanto ao USO de grãos úmidos ou reidratados na dieta do confinamento:", [
        "Utilizo grão úmido.",
        "Utilizo grão reidratado.",
        "Já utilizei grão úmido, mas não utilizo atualmente.",
        "Já utilizei grão reidratado, mas não utilizo atualmente.",
        "!Não utilizo.",
        "#Outro:",
      ]),
      mu(
        "4.16.1",
        "Caso NÃO UTILIZE grão úmido ou reidratado, assinale os principais motivos:",
        [
          "Custo elevado (equipamento/operação)",
          "Falta de conhecimento sobre a tecnologia",
          "Falta de assistência técnica ou orientação",
          "Falta de equipe capacitada",
          "Logística desfavorável (espaço, operação)",
          "Não se aplica ao meu sistema (dieta, volume, sistema produtivo)",
          "Estou satisfeito com a estratégia atual",
          "#Outro:",
        ],
        {
          exibirSe: se("q4_16", "o5"),
          ajuda:
            "Nota ao entrevistador: cuidado para não induzir resposta; tentar ao máximo deixar a resposta livre ao produtor e encaixá-la na(s) melhor(es) alternativa(s).",
        },
      ),
      un("4.17", "Procedência da silagem:", [
        "Produção e maquinário próprios.",
        "Produção própria e terceiriza o corte.",
        "Produção própria e corte ½ a ½",
        "Silagem comprada.",
        "Não utilizo.",
      ]),
      un("4.18", "Procedência do feno:", [
        "Produção e maquinário próprios.",
        "Produção própria e terceiriza o corte.",
        "Produção própria e corte ½ a ½",
        "Feno comprado.",
        "Não utilizo.",
      ]),
      rk(
        "4.19",
        "Caso trabalhe com maquinário próprio na confecção da silagem, quais são os fatores principais na tomada de decisão da ensiladora / enfardadora?",
        [
          "Capacidade e desempenho operacional",
          "Qualidade do material produzido",
          "Custo de aquisição e disponibilidade de crédito",
          "Custo de operação e eficiência econômica",
          "Confiabilidade e disponibilidade",
          "Suporte e pós-venda",
          "Tecnologia embarcada",
          "Adequação ao sistema produtivo",
          "Marca e reputação",
          "Recomendação / indicação",
        ],
        undefined,
        { ajuda: "Enumere em ordem crescente: 1, 2, 3..." },
      ),
      rk(
        "4.20",
        "Caso terceirize o serviço, quais os principais fatores levados em consideração na tomada de decisão na contratação do serviço?",
        [
          "Cumprimento de prazo e janela",
          "Qualidade do material/serviço entregue",
          "Custo do serviço",
          "Estrutura e nível dos equipamentos do prestador",
          "Confiabilidade do prestador",
          "Disponibilidade e flexibilidade",
          "Qualidade da equipe operacional",
          "Uso de tecnologia e gestão - informações/dados",
          "Marca das máquinas e assistência técnica da marca na região",
        ],
        undefined,
        { ajuda: "Enumere em ordem crescente: 1, 2, 3..." },
      ),
      bl(
        "4.21",
        "Caso produza, qual o tipo de silagem, como é armazenada e quantidade produzida anualmente:",
        [
          {
            ...tb(
              "4.21.a",
              "Silagens produzidas",
              [],
              [
                col("ton", "Ton/ano", "numero"),
                col("trincheira", "Trincheira", "marcar", { grupo: "Armazenamento" }),
                col("superficie", "Superfície", "marcar", { grupo: "Armazenamento" }),
                col("bolsa", "Bolsa", "marcar", { grupo: "Armazenamento" }),
              ],
              { id: "q4_21_tabela", livres: 3, rotuloLivre: "Cultura / tipo de silagem" },
            ),
            numero: undefined,
          } as Pergunta,
          {
            ...nu("4.21.b", "Quantidade total produzida de silagem anualmente (somando todas as culturas)", "ton/ano", { id: "q4_21_total" }),
            numero: undefined,
          } as Pergunta,
        ],
        { ajuda: "Tanto como fonte de fibra, como fonte de energia (silagens de grão úmido/reidratado)." },
      ),
      rk(
        "4.22",
        "Caso utilize silagem de milho, quais as principais utilizadas?",
        ["Planta inteira (20cm)", "Planta inteira (60cm)", "Toplage", "Snaplage", "Earlage"],
        3,
        { comPercentual: true, ajuda: "Especifique com “1” o principal e “2” ou “3” silagens alternativas, e a % de uso." },
      ),
      cp("4.23", "Quais as dimensões médias dos silos utilizados para conservação da silagem?", [
        ["silo1_p", "Silo 1 — Profundidade (P)", "numero", "m"],
        ["silo1_l", "Silo 1 — Largura (L)", "numero", "m"],
        ["silo2_p", "Silo 2 — Profundidade (P)", "numero", "m"],
        ["silo2_l", "Silo 2 — Largura (L)", "numero", "m"],
      ]),
      un("4.24", "Utilizam alguma estratégia para evitar o apodrecimento ou perda de qualidade da silagem?", [
        "Não",
        "#Sim|Qual?",
      ]),
      mu("4.25", "Qual tecnologia utiliza atualmente no preparo e na conservação da silagem destinada ao confinamento?", [
        "Inoculante biológico.",
        "Inoculante químico.",
        "Barreira de oxigênio.",
        "#Outra(s) tecnologia(s) adicional(is):",
      ]),
      un("4.26", "No momento da abertura dos silos, vocês observam que existe uma camada apodrecida no topo?", [
        "Não",
        "Sim, de 0 a 10 cm",
        "Sim, de 10 a 20 cm",
        "Sim, de 20 a 30 cm",
        "Sim, mais do que 30 cm",
      ]),
      un("4.27", "O confinamento entende que o investimento em lonas com barreira para redução de perda de silagem é viável?", [
        "Entendo e utilizo.",
        "Entendo, mas não utilizo.",
        "Não, mas gostaria de saber mais sobre.",
        "Não vejo necessidade.",
      ]),
      mu("4.28", "Qual o canal de aquisição das lonas e barreiras ao oxigênio que o confinamento utiliza?", [
        "Revendas",
        "Distribuidores",
        "Direto fábrica",
        "#Outro:",
      ]),
    ]),

    sec("parte5", "Parte 5 – Gestão e adoção de tecnologias", [
      mu("5.1", "Contrata algum tipo de consultoria e/ou assessoria técnica?", [
        "!Não.",
        "#Nutricional.|Empresa/Consultor:",
        "#Sanitária.|Empresa/Consultor:",
        "#Financeira.|Empresa/Consultor:",
        "Gestão operacional.",
        "Ambiental.",
        "#Outra:",
      ]),
      bl("5.2", "Custos do confinamento:", [
        {
          ...cp(
            "5.2.a",
            "Custo em R$ / cabeça / dia",
            [
              ["dieta", "Dieta (engorda/terminação)", "moeda", "R$/cab./dia"],
              ["operacional", "Operacional (s/ sanitário)*", "moeda", "R$/cab./dia"],
              ["sanitario", "Sanitário", "moeda", "R$/cab./dia"],
              ["diaria", "Diária", "moeda", "R$/cab./dia"],
              ["custo_arroba", "Custo por @ produzida", "moeda", "R$/@"],
            ],
            { id: "q5_2_custos", ajuda: "*Considere no custo operacional mão de obra, administrativo, maquinário e combustível." },
          ),
          numero: undefined,
        } as Pergunta,
        { ...un("5.2.b", "Considera depreciação no custo operacional:", ["Sim", "Não"], { id: "q5_2_depreciacao" }), numero: undefined } as Pergunta,
      ]),
      mu("5.3", "Qual(is) Software(s) ou ferramenta(s) de gestão utiliza no confinamento?", [
        "!Nenhum",
        "Excel para controle financeiro.",
        "Excel para controle da operação.",
        "Excel para formulação da nutrição.",
        "Feed Manager (Nutron)",
        "TGC (Ponta)",
        "SAP.",
        "Prodap Views (Farm Tell - DSM).",
        "Multibovinos.",
        "Confinatto.",
        "FieldPec",
        "Agromobi",
        "#Outros:",
      ]),
      sn("5.4", "Utiliza software de gestão empresarial (ERP)?"),
      un("5.5", "Caso a propriedade possua áreas de pastagens: utiliza software específicos para controle do gado em regime de pastagens?", [
        "Sim",
        "Não",
        "Não se aplica (sem pastagens)",
      ]),
      mu("5.6", "Qual(is) das ferramentas/tecnologias abaixo você utiliza no confinamento?", [
        "Drones de monitoramento (sem ser para produção audiovisual).",
        "Balança de auto pesagem.",
        "Cocho ou bebedouro com aferição automática de consumo.",
        "Identificação individual eletrônica dos animais.",
        "Identificação individual não eletrônica.",
        "BatchBox",
        "Estação meteorológica",
        "#Outra:",
      ]),
      mu("5.7", "Automação:", ["Distribuição do trato", "Mistura do trato", "Leitura de cocho", "!Nenhum"]),
      un("5.8", "Seu sistema adota algum tipo de rastreabilidade individual dos animais?", [
        "#Sim, com certificação SISBOV.|Certificadora:",
        "Sim, com rastreabilidade própria ou outro padrão (não SISBOV).",
        "Não, mas tenho interesse em implantar.",
        "Não, por limitações operacionais.",
        "Não, por limitações de custo de implantação/ manutenção.",
        "Não, pois não vejo vantagens para o meu sistema.",
        "Não, pois não contempla meu estado.",
      ]),
      tb(
        "5.9",
        "Quanto à adoção de ferramentas de proteção contra a oscilação de preços:",
        ["Contrato futuro (B3)", "Mercado de opções B3 (Call/Put)", "Contrato a termo (frigoríficos)", "Nenhum"],
        [
          col("boi25", "Boi Gordo (2025)", "marcar"),
          col("boi26", "Boi Gordo (2026)", "marcar"),
          col("grao25", "Grãos (2025)", "marcar"),
          col("grao26", "Grãos (2026)", "marcar"),
        ],
        { livres: 1, rotuloLivre: "Outro" },
      ),
      mu("5.10", "Qual(is) canal(is) utiliza para obter informações técnicas no dia a dia?", [
        "Rádio.",
        "Televisão.",
        "Portais online.",
        "Youtube.",
        "Instagram.",
        "Facebook.",
        "LinkedIn.",
        "Whatsapp.",
        "Telegram.",
        "Tiktok.",
        "Podcast.",
        "Revistas.",
        "Outros produtores.",
        "Cooperativa ou associações.",
        "Frigoríficos.",
        "Fornecedores (empresas).",
        "Consultores contratados.",
        "Extensão rural pública.",
      ]),
      es(
        "5.11",
        "Segundo sua percepção, indique o nível de discordância ou concordância de acordo com as afirmações abaixo:",
        [
          "Eu gosto de testar novas tecnologias no confinamento.",
          "Quando se trata de negócios, prefiro a opção mais segura, mesmo sabendo que eu possa ganhar menos.",
          "Confio na minha intuição para tomar decisões no confinamento.",
          "Considero minha capacidade de gestão da atividade agropecuária superior à média de outros produtores rurais.",
        ],
        { ajuda: "Considere 1 = discordo totalmente e 5 = concordo plenamente." },
      ),
      bl("5.12", "No ano, participa de quais eventos agropecuários? (ex: dias de campo, feiras etc.)", [
        { ...txl("5.12.a", "Eventos", { id: "q5_12_eventos" }), numero: undefined } as Pergunta,
        { ...nu("5.12.b", "Total no ano", undefined, { id: "q5_12_total" }), numero: undefined } as Pergunta,
      ]),
      txl("5.13", "Cite pessoas que você considera influentes no agronegócio:"),
    ]),

    sec("parte6", "Parte 6 – Mão de obra", [
      tb(
        "6.1",
        "Número de colaboradores fixos (incluindo cargos de gestão, administrativos e operacionais):",
        [
          "Total (propriedade)",
          "Atuando na pecuária",
          "Atuando na agricultura",
          "Exclusivo do confinamento",
          "Ensino superior completo",
          "Formação na área agropecuária",
        ],
        [
          col("m", "Masculino (M)", "numero"),
          col("f", "Feminino (F)", "numero"),
          col("total", "Total", "soma", { somaDe: ["m", "f"] }),
        ],
      ),
      mu(
        "6.2",
        "A fazenda pratica algum tipo de bonificação, premiação ou incentivo aos colaboradores que atuam no confinamento?",
        [
          "Sim, com base em metas de desempenho (funções executadas, organização, assiduidade etc.).",
          "Sim, com base em resultados zootécnicos (ganho de peso, conversão, sanidade etc.).",
          "Sim, participação em resultados financeiros da atividade.",
          "Sim, outros tipos de incentivo não financeiros (ex: cursos, churrasco, fivela, prêmios).",
          "!Não oferece nenhum tipo de bonificação.",
          "!Não oferece, mas pretende iniciar (dentro de até 12 meses).",
          "#Outro (especifique):",
        ],
      ),
    ]),

    sec("parte7", "Parte 7 – Sanidade e Bem-estar animal", [
      tb(
        "7.1",
        "Qual o protocolo sanitário realizado na entrada dos bovinos no confinamento?",
        [
          "Vacina respiratória (IBR, BVD, PI3, BRSV)",
          "Vacina contra clostridioses",
          "Vacina contra raiva",
          "Vermifugação",
          "Suplementação injetável (ADE, fósforo etc.)",
          "Suplementação oral (drench)",
          "Controle de ectoparasitas",
          "Outros",
        ],
        [col("realiza", "Realiza?", "marcar"), col("nome", "Nome comercial", "texto")],
        { excludente: "Não realiza protocolo de entrada." },
      ),
      un("7.2", "Qual o custo médio do protocolo sanitário de entrada por animal:", [
        "Menos que R$ 3,00.",
        "R$ 3,00 a R$ 5,00.",
        "R$ 5,00 a R$ 8,00.",
        "R$ 8,00 a R$ 10,00.",
        "R$ 10,00 a R$ 15,00.",
        "Mais de R$ 15,00.",
      ]),
      bl(
        "7.3",
        "Enumere, em ordem de importância (considere “1” para o mais importante):",
        [
          {
            ...morbidadeOuMortalidade(
              "7.3.a",
              [
                "Doenças respiratórias (BRD, pneumonia, tuberculose etc.)",
                "Distúrbios alimentares ou metabólicos (acidose, timpanismo etc.)",
                "Afecções de casco (laminite, pododermatites etc.)",
                "Clostridioses (enterotoxemia, botulismo, carbúnculo etc.)",
                "Tristeza parasitária bovina (anaplasmose e babesiose)",
                "Afecções neurológicas (poliencefalomalácia, raiva etc.)",
                "Doenças infecciosas intestinais (salmonelose, colibacilose etc.)",
                "Verminoses",
                "Distúrbios comportamentais (sodomia)",
                "#Outros:",
              ],
              "Principais doenças que acometem seu sistema de confinamento (Morbidade)",
            ),
            id: "q7_3_morbidade",
            numero: undefined,
          } as Pergunta,
          {
            ...morbidadeOuMortalidade(
              "7.3.b",
              [
                "Doenças respiratórias (BRD, pneumonia, tuberculose etc.)",
                "Distúrbios alimentares ou metabólicos (acidose, timpanismo etc.)",
                "Clostridioses (enterotoxemia, botulismo, carbúnculo etc.)",
                "Tristeza parasitária bovina (anaplasmose e babesiose)",
                "Afecções neurológicas (poliencefalomalácia, raiva etc.)",
                "Verminoses",
                "Fratura",
                "Predadores",
                "Abigeato",
                "#Outros:",
              ],
              "Principais causas de mortalidade em seu sistema de confinamento (Mortalidade)",
            ),
            id: "q7_3_mortalidade",
            numero: undefined,
          } as Pergunta,
          {
            ...cp(
              "7.3.c",
              "Taxa de mortalidade anual dos bovinos confinados",
              [
                ["com_fratura", "Com fratura", "percentual", "%"],
                ["sem_fratura", "Sem fratura", "percentual", "%"],
              ],
              { id: "q7_3_taxas" },
            ),
            numero: undefined,
          } as Pergunta,
        ],
      ),
      rk(
        "7.4",
        "Na sua opinião, quais são os 3 fatores mais importantes em uma parceria entre o confinamento e uma empresa de saúde animal?",
        [
          "Programas comerciais e de fidelidade (rebates, bonificações)",
          "Treinamento e capacitação da equipe do confinamento",
          "Modelo de venda direta (fábrica → confinamento)",
          "Patrocínios e apoio a eventos (leilões, dias de campo, ações técnicas)",
          "Brindes, materiais promocionais e suporte de comunicação",
          "Parceria no custeio ou acesso a consultoria técnica (sanidade e/ou nutrição)",
          "#Outro fator relevante – especifique:",
        ],
        3,
      ),
      un(
        "7.5",
        "Já foi aplicado algum treinamento relacionado ao manejo com foco em bem-estar animal (curso de manejo racional) no confinamento?",
        [
          "Sim, para todos os colaboradores",
          "Sim, apenas para colaboradores que atuam diretamente no manejo dos animais",
          "Sim, apenas para cargos de liderança.",
          "Não, mas pretendo aplicar nos próximos 12 meses",
          "Não, não vejo necessidade.",
        ],
      ),
    ]),

    sec("parte8", "Parte 8 – Considerações finais", [
      mu(
        "8.1",
        "Qual(is) o(s) maior(es) desafio(s) porteira adentro?",
        [
          "Falta de planejamento.",
          "Implantar tecnologia.",
          "Compra e disponibilidade de insumos.",
          "Compra de bovinos.",
          "Manejo de pastagens.",
          "Manejo nutricional.",
          "Desempenho produtivo.",
          "Sanidade do rebanho.",
          "Capital de giro.",
          "Alcançar metas.",
          "Mão-de-obra.",
          "Manutenção e infraestrutura.",
          "Gestão de estoque.",
          "#Outra:",
        ],
        { ajuda: "Fatores como manejo, gestão e infraestrutura, que estão sob controle do produtor." },
      ),
      mu("8.2", "Pensando no desafio da mão-de-obra no cenário da pecuária brasileira, quais os maiores problemas enfrentados dentro desse setor?", [
        "Contratação de mão-de-obra",
        "Qualificação dos colaboradores",
        "Permanência dos contratados",
        "Convivência entre os colaboradores",
        "Comprometimento da equipe",
      ]),
      mu(
        "8.3",
        "Qual(is) o(s) maior(es) desafio(s) porteira para fora?",
        [
          "Oscilações de preços (mercado)",
          "Concorrência na compra de reposição.",
          "Concorrência na venda para frigorífico.",
          "Logística e compra de insumos.",
          "Relação com a indústria frigorífica.",
          "Reposição de boi magro.",
          "Insegurança política.",
          "Desafios climáticos",
          "#Outras:",
        ],
        { ajuda: "Fatores relacionados ao mercado e comercialização, legislação ou mudanças climáticas, que fogem do controle do produtor." },
      ),
      mu("8.4", "Qual a sua percepção com relação aos maiores desafios para a pecuária de corte no curto/médio prazo (período de até dois anos)?", [
        "Oscilações de preços (mercado)",
        "Incremento nos custos de produção.",
        "Adoção de tecnologias",
        "Melhoria da produtividade",
        "Sustentabilidade.",
        "Desafios climáticos",
        "Financiamentos / crédito.",
        "#Outro(s):",
      ]),
      tb(
        "8.5",
        "Qual a sua expectativa para o confinamento, em relação ao volume de animais:",
        ["Nível Brasil", "Sua propriedade"],
        [
          col("a2026", "2026", "escolha", { opcoes: ["Aumentar", "Manter", "Diminuir"] }),
          col("a2027", "2027", "escolha", { opcoes: ["Aumentar", "Manter", "Diminuir"] }),
        ],
      ),
      mu("8.6", "Para encerrar, como você enxerga as oportunidades para o próximo ciclo de confinamento?", [
        "Valor de venda",
        "Custo de insumos",
        "Gestão de risco na comercialização de gado",
        "Recria na fazenda",
        "Desempenho zootécnico",
        "Parcerias com bois de terceiros",
        "Custo da reposição",
        "Mão de obra",
        "Oferta de boi magro",
        "Gestão de risco na comercialização de insumos",
        "Variação cambial",
        "#Outra:",
      ]),
    ]),
  ],
};
