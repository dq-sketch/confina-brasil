# Etapa 2 — Importação da base histórica de propriedades (desenho)

Data: 2026-12-15. Referências: `docs/visao-da-plataforma.md` (seção 7), `supabase/migrations/0001` e `0005`.
Aprovado pelo usuário na conversa (tela de admin com prévia, códigos originais, contatos, visitas históricas).

## Intenção
Trazer para a plataforma as **751 propriedades** da planilha da empresa (aba "Base geral", arquivo `250930_Base_IDs_Propriedades_def.xlsx`),
**com os códigos originais**, cada pessoa da linha como **contato principal** da fazenda e uma **visita histórica** para cada ano marcado.
A planilha tem **dados pessoais**: eles nunca entram no repositório, em testes ou em documentos. Os dados são **insubstituíveis**:
a importação nunca apaga nem sobrescreve nada, e guarda cada linha da planilha **sem alteração**.

## Objetivos / não objetivos
Objetivos
- Tela **só para admin** (Administração → Importar base histórica): backup, escolha do arquivo, **prévia sem gravar**, confirmação, andamento, relatório.
- Importação **idempotente** (o ID da planilha é a chave): repetir não duplica e não altera o que já foi importado ou corrigido na plataforma.
- Contatos em tabela própria (ordem 1 = principal), telefones e e-mails múltiplos como itens separados, textos originais preservados.
- Visitas históricas por ano marcado, com expedição, edição e modalidade; casos sem expedição definida ficam "a confirmar" e há uma tela curta para resolvê-los.
- Depois da importação o próximo código novo é **maior + 1** (762).

Não objetivos (ficam para depois)
- Respostas de anos anteriores, aba "Indicações Confina" (prospecção), aba oculta de 2025.
- Conversão dos links de mapa em coordenadas (Etapa 5): as propriedades entram sem ponto no mapa.
- Tabela "ID antigo → propriedade": a planilha não traz trocas de ID; criar quando houver dados.
- Responsável pelo relacionamento (começa vazio) e união de propriedades duplicadas.

Anti-objetivos (seria falha mesmo funcionando)
- Dado pessoal em arquivo do repositório, em log de teste ou em mensagem para fora do navegador/Supabase.
- Sobrescrever uma propriedade já corrigida na plataforma ou criar duplicatas ao repetir a importação.
- Importar sem o usuário ter visto a prévia, ou em silêncio quando algum código já está ocupado por outra propriedade.

## Restrições
- O código (`propriedades.codigo`) é `generated always as identity`: só pode ser informado com `overriding system value`, por SQL no banco.
  Portanto a gravação é feita por **função no banco (`0006`)**, `security definer`, que exige `public.eh_admin()`. Nunca a chave `service_role`.
- Next.js 16 (ler `node_modules/next/dist/docs/` antes de usar APIs); `exceljs` já é dependência (lê `.xlsx` no navegador).
- Mudanças no banco: arquivo novo `supabase/migrations/0006_importacao_historica.sql`, executado pelo usuário no SQL Editor, testado antes em PostgreSQL real.
- Interface em português; alvos de toque `min-h-12`/`min-h-14`; cores só pelo tema.

## Abordagens consideradas
A. **Leitura no navegador + função no banco, em lotes** (escolhida). Dados pessoais só vão do navegador do admin ao Supabase da empresa; a lógica de leitura
   é código puro e testável com linhas inventadas; a função no banco faz só gravação, em transação por lote.
B. SQL gerado e colado no SQL Editor: os dados pessoais passariam pela conversa/arquivos e seriam difíceis de repetir; rejeitada.
C. Rota no servidor com chave de serviço: exigiria a chave `service_role`, proibida pelas regras do projeto; rejeitada.

## Desenho

### Tela (`/administracao/importar-base`, admin; técnico volta ao Início)
1. **Backup**: botão da planilha geral (já existe) e aviso para guardar o arquivo.
2. **Arquivo**: seletor de `.xlsx`; lê a aba "Base geral" no navegador, ignora linhas sem ID.
3. **Prévia** (nada é gravado): propriedades a criar / já existentes (de importação anterior) / **em conflito**; visitas por expedição e ano; contatos novos e
   reaproveitados; lista "expedição a confirmar"; **avisos** (ver regras). Conflito = código da planilha já ocupado por propriedade que **não** veio desta
   importação (ex.: cadastro de teste): a prévia lista nome e código e **bloqueia** a importação até o usuário resolver (apagar no Supabase).
4. **Confirmar**: botão único. Envia em lotes de 50 linhas, com barra de andamento. Se um lote falhar, para e mostra qual; repetir é seguro.
5. **Relatório**: criadas, já existentes, visitas criadas, contatos criados/reaproveitados, avisos e o próximo código (762).

### Layout da planilha (lido pelo nome do cabeçalho)
Aba "Base geral", cabeçalho na linha 1. Colunas, pelo texto exato: `2020`…`2026` (sete colunas numéricas, uma por ano), `Expedição`, `ID`, `Nome Completo`,
`Idade`, `Sexo`, `Cargo`, `Escolaridade`, `Propriedade`, `Telefone fixo`, `Telefone celular`, `Contato da fazenda`, `Endereço eletrônico (e-mail)`,
`Endereço da fazenda`, `Complemento`, `Bairro`, `CEP`, `Cidade`, `UF`, `Localização`, `Observação`, `Atividades`, `Capacidade estática`, `Nº de matrizes`.
O leitor procura cada coluna **pelo nome** e **recusa o arquivo** (mensagem em português) se faltar alguma ou se um nome se repetir. `Localização` pode vir como
texto ou como hiperlink do Excel (aceitar os dois). A planilha tem linhas vazias no fim (sem ID): ignoradas.
`ID` repetido ou que não seja número inteiro positivo **bloqueia a importação inteira** na prévia, com a lista das linhas (o usuário corrige a planilha).

### Regras de leitura (código puro em `src/lib/importacao/`, testado com dados inventados)
- Valores "-", vazio, "Não informada/o", "Não respondeu" viram vazio; o texto original é guardado nos campos `*_original` e na camada bruta.
- Textos: espaços das pontas e duplicados removidos; sexo `M`/`F` (outro → vazio); UF em maiúsculas com 2 letras (senão vazio + aviso).
- Atividades → lista normalizada (cria, recria, engorda/terminação, ciclo completo, leite, estação pré-embarque), sem diferença de maiúsculas;
  trecho não reconhecido (ex.: "TIP") vai só para `atividades_original` e gera aviso.
- Capacidade estática e nº de matrizes: número quando o texto é numérico ("6.00" → 6); senão vazio + original.
- Idade: número inteiro; texto como "56, 54" → vazio (fica na camada bruta); `idade_ano` = 2025 (ano da planilha, nome do arquivo `250930`).
- Telefones e e-mails: dividir por `/`, `;`, `,` e " e "; cada um vira um item (`celular`, `fixo`, `email`) com `valor` original e `valor_normalizado`
  (só dígitos / minúsculas). "Contato da fazenda" → `propriedades.telefone_fazenda`.
- Propriedade sem nome: usa "(sem nome — ID n)" e gera aviso.
- Campos antigos da propriedade (`responsavel`, `celular`, `email`, `telefone`, `cidade`, `uf`, `observacoes`) são preenchidos a partir do contato
  principal e da linha, para as telas atuais continuarem funcionando.

### Visitas históricas
- Uma por ano marcado (2020–2026). Presencial: `X`/`x`; remoto: `Remoto`. `origem = 'historica'`, sem técnico e sem data.
- Expedição: linha "Confina Brasil" → Confina; "Circuito Cria" → Circuito Cria; "Ordenha Brasil" → Ordenha (2026).
- **Anos até 2023 são sempre Confina Brasil** (o Circuito Cria só existe desde 2024), mesmo em linhas "Circuito Cria"/"CB & CC"; gera aviso quando a linha
  não é Confina (hoje: IDs 215 e 364).
- Célula do ano com `CC` → Circuito Cria; com `CB & CC` → duas visitas (Confina e Circuito Cria) naquele ano. Nesses dois casos a modalidade é
  **presencial** (a marca não diz o contrário) e a prévia conta quantas células assim há, para o usuário conferir.
- Marca de uma expedição num ano em que ela não tem edição cadastrada (ex.: Ordenha Brasil fora de 2026): não vira visita; entra nos avisos.
- Linha "CB & CC" (fazendas visitadas pelas duas expedições) com `X`/`Remoto` em 2024 ou depois: **a confirmar** (`expedicao_a_confirmar`, sem edição).
- Marca não reconhecida (ex.: o número `1` numa célula de 2020): não vira visita; entra nos avisos com o ID e o ano.
- A propriedade fica ligada às expedições pelas suas visitas ("participou da edição X" é derivado das visitas).

### Contatos
- Cada linha tem uma pessoa = **contato principal (ordem 1)**. A mesma pessoa em várias fazendas só é reaproveitada quando o **nome** (sem acento e maiúsculas)
  e o **celular ou e-mail normalizado** são iguais; senão cria contato separado (mais seguro que juntar errado). A prévia mostra quantos foram reaproveitados.

### Banco (`0006_importacao_historica.sql`)
- Tabela `importacao_linhas` (camada bruta): `id`, `origem` (nome do arquivo), `linha_planilha`, `codigo`, `conteudo jsonb` (linha inteira sem alteração),
  `importado_em`, `importado_por`; única por (`origem`, `codigo`). RLS: só admin lê; sem `update`/`delete`.
- Função `public.importar_lote_historico(p_origem text, p_linhas jsonb) returns jsonb`, `security definer`, `set search_path = public`, exige `eh_admin()`.
  Para cada linha, em uma transação por lote: (1) se o código já existe e já veio desta importação, não altera a propriedade e só completa o que falta
  (visitas históricas ausentes, linha bruta); se o código existe e **não** veio da importação → erro claro (a prévia já bloqueia); (2) senão insere a
  propriedade com `overriding system value` (`criado_por` = admin que importa), contato, meios, vínculo (ordem 1) e visitas; (3) grava a linha bruta.
  No fim do lote, ajusta a sequência do código para `greatest(atual, maior código)`. Devolve contagens e avisos.
- Função de leitura para a prévia: `public.codigos_em_conflito(p_codigos bigint[])` (admin) devolve código e nome das propriedades que ocupam um código sem
  terem vindo da importação.
- Testes em PostgreSQL real (como no `0005`): repetir não duplica, técnico não executa, conflito é recusado, sequência fica em maior + 1, linha bruta imutável.

### Tela "Visitas a confirmar" (`/administracao/visitas-a-confirmar`, admin)
Lista curta (hoje 24 visitas): fazenda, cidade, ano e três botões: **Confina Brasil**, **Circuito Cria**, **Ambas**. Confina/Circuito Cria definem a edição
do ano e tiram a marca "a confirmar"; Ambas cria também a visita da outra expedição. Lista vazia → "Nada a confirmar".

## Testes e segurança dos dados
- Testes de lógica (`npm run testar`) só com **linhas inventadas**; nenhum dado real no repositório. Casos: cada regra acima, `X`/`x`/`Remoto`, `CC`, `CB & CC`,
  ano < 2024, marca desconhecida, "-", números como texto, vários telefones/e-mails, mesma pessoa em duas fazendas, nome vazio.
- SQL `0006` testado em PostgreSQL real (RLS e idempotência). Prévia e relatório não gravam nada no navegador além do que já está no Supabase.
- Roteiro de teste do usuário (`docs/superpowers/plans/…-roteiro-de-teste-2.md`): apagar a propriedade de teste, executar o `0006`, importar, conferir contagens.

## Decisões minhas (podem ser corrigidas)
- Quem edita o que foi importado: `criado_por` = admin que importa, então valem as regras já decididas (técnico altera só o que criou; admin altera tudo). Contatos
  e visitas seguem as regras próprias deles. Se depois se quiser que técnicos corrijam fazendas importadas, é uma mudança de regra separada.
- "Veio da importação" = existe linha em `importacao_linhas` com aquele código, **qualquer que seja o arquivo**. A tabela é única por (`origem`, `codigo`), então uma
  planilha corrigida, importada depois sob outro nome, guarda também a sua versão bruta; as propriedades já existentes são só relatadas como "já existia" (sem
  alterar). Atualizar dados pela planilha é outro pedido.
- `CC` e `CB & CC` numa célula de ano → presencial.
- `idade_ano` = 2025; nome "(sem nome — ID n)"; reaproveitar contato só com nome + celular/e-mail iguais; lotes de 50 linhas.
- Importação não sobrescreve propriedade existente que veio de importação anterior (preserva correções feitas na plataforma).
- Conflito de código **bloqueia** a importação (em vez de pular em silêncio).
- Campos antigos da propriedade preenchidos a partir do contato principal.

## O que fica para quem constrói
Nomes de arquivos e funções internas, formato exato do JSON enviado ao banco, aparência da prévia e da barra de andamento (seguindo as páginas de
administração existentes), mensagens de aviso.
