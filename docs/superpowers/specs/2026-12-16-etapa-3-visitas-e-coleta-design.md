# Etapa 3 — Visitas e coleta (desenho)

Data: 2026-12-16. Referências: `docs/visao-da-plataforma.md` (seções 3, 5, 8), `CLAUDE.md`, `supabase/migrations/0003` e `0005`.
Conversa com o usuário: o técnico às vezes visita fazenda **nova** e precisa cadastrá-la na hora; respostas guardadas como **uma ficha por
questionário da visita** (decisão 1, opção A); o técnico trabalha numa **área de campo própria** (decisão 2, opção B).

## Intenção
Fechar o ciclo completo **com internet**: o técnico escolhe a expedição, acha (ou cadastra) a fazenda, inicia a visita, preenche os questionários
(2 por visita, suportando qualquer número), e conclui. As respostas ficam gravadas no servidor, ligadas à visita e à **versão do questionário usada**.
A Etapa 4 (offline e sincronização) acrescenta guardar no tablet por cima, **sem refazer** o modelo: por isso todo id (visita, ficha, fazenda nova)
nasce no tablet e reenviar nunca duplica.

## Objetivos / não objetivos
Objetivos
- Área `/campo`, leve e grande, para tablet: expedição → fazenda (busca ou **fazenda nova**) → iniciar visita → questionários → concluir.
- Fazenda nova cadastrada na hora, com o mínimo (nome, cidade/UF, nome e celular do contato principal); código oficial gerado pelo servidor.
- Respostas salvas a cada passo; o técnico vê "Salvo" ou um aviso claro de que não salvou (sem sinal) e nada se perde na tela.
- Cabeçalho de identificação **pré-preenchido** a partir do cadastro da fazenda, do contato principal e do técnico; editável.
- A visita aparece na página da propriedade e na da expedição (contagem de visitas registradas).
- Concluída a visita, o técnico não altera mais; enquanto a visita está em andamento, uma ficha concluída pode ser **reaberta pelo técnico com confirmação** (para corrigir um erro); só o admin corrige (regra já existente no banco para visitas).

Não objetivos (ficam para depois)
- Offline, rascunho no tablet e sincronização (Etapa 4); Excel de cada visita e exportações (Etapas 4 e 6; ver "Excel" abaixo).
- Gravar de volta no cadastro da fazenda o que foi editado no cabeçalho do questionário; promoção de "melhor contato".
- Editor de tabelas/regras (3b-2); indicadores (Etapa 6); mapa (Etapa 5).
- Atribuir visita a outro técnico, reabrir visita concluída pelo técnico, tela do admin para revisar respostas.

Anti-objetivos (seria falha mesmo funcionando)
- Dizer "salvo" quando o servidor não gravou; perder respostas digitadas por queda de sinal no meio do preenchimento.
- Criar uma segunda visita para uma fazenda que já consta como visitada na edição; duplicar visita ou ficha por toque duplo ou reenvio; cadastrar a mesma fazenda duas vezes sem aviso.
- Mudar uma ficha já concluída por engano; alterar respostas de uma versão quando o questionário é republicado.

## Restrições
- `propriedades.codigo` é gerado pelo servidor ao gravar; nunca informado pelo cliente. Nunca `service_role`.
- Mudança no banco: arquivo novo `0007_visitas_e_respostas.sql` (nunca editar 0001–0006), executado pelo usuário no SQL Editor, testado antes em PostgreSQL real
  com RLS (técnico e admin). Toda tabela nova com RLS e `grant` explícito.
- Visitas e fazendas já têm RLS (0001/0005): o técnico cria visita de campo em seu nome e a altera só enquanto "em andamento".
- Next.js 16 (ler `node_modules/next/dist/docs/`); interface em português; alvos `min-h-14`; cores só pelo tema; Tailwind 4.
- Testes de lógica com dados **inventados**: `npm run testar`, `npm run lint`, `npm run build`.

## O desenho

### Banco (`0007`)
- Tabela `respostas_visita` (a "ficha"): `id uuid` (gerado no cliente), `visita_id` → `visitas` (restrict), `versao_id` → `questionario_versoes` (restrict),
  `respostas jsonb` (mapa id da pergunta → valor, o mesmo formato que a tela de preenchimento já usa), `status` (`em_andamento` | `concluida`),
  `criado_por` (default `auth.uid()`), `criado_em`, `atualizado_em`, `concluida_em`. Único por `(visita_id, versao_id)`.
- RLS: admin faz tudo; técnico lê, cria e altera **só as fichas das próprias visitas** e **só enquanto a visita está em andamento** (o que vale é o status da visita; o da ficha serve ao andamento); só versões **publicadas**
  (gatilho). Concluir a ficha é só marcar `status` e `concluida_em`. Ficha de visita concluída: só admin altera.
- Coluna nova `questionarios.em_campo boolean not null default false`: só questionários marcados entram no campo. O `0007` não marca nenhum; o admin marca
  (toggle "Usar no campo" na lista de Questionários, só admin) depois de executar o `0007`. Assim cópias de teste do 3b-1 nunca aparecem para o técnico.
- Duas visitas de campo da mesma fazenda na mesma edição por toque duplo: a visita nasce com id do cliente (reenvio não duplica) e a tela desabilita o botão ao tocar;
  não há índice único, pois a regra sobre fazendas já visitadas está na decisão aberta abaixo.
- Função `cadastrar_propriedade_de_campo(...)` (security invoker, uma transação, ids vindos do cliente, reenvio não duplica): cria a propriedade
  (`criado_por` = técnico, nos campos existentes: nome, cidade, uf, responsável, celular), o contato principal (`contatos` + `contato_meios` + `propriedade_contatos`
  ordem 1) e devolve o código gerado.
- Visita de campo: `origem 'campo'`, `status 'em_andamento'`, `tecnico_id = auth.uid()`, `edicao_id` = a **edição mais recente (maior ano) entre as ativas** da expedição escolhida
  (hoje todas as edições nascem ativas, então vale a de maior ano: Confina 2026, Circuito Cria 2026, Ordenha Brasil 2026; o `0007` não mexe nas edições existentes), `data_visita` = hoje,
  modalidade presencial (ou remoto, escolhida ao iniciar).

### Telas (`/campo`, layout leve próprio, sem o menu administrativo)
1. **Início do campo** (`/campo`): expedições com edição ativa **e ao menos um questionário publicado marcado "em campo"** (cartões grandes) e "minhas visitas em andamento" para retomar.
2. **Escolher a fazenda** (`/campo/[expedicao]`): busca por nome, código ou cidade (a lista inteira das 751 cabe, busca no cliente como em Propriedades);
   aviso se a fazenda já tem visita nesta edição; botão grande **Fazenda nova** (formulário mínimo). Tocar na fazenda → escolher modalidade → **Iniciar visita**.
3. **A visita** (`/campo/visita/[id]`): fazenda, data, técnico, e a lista de questionários da expedição com andamento (não iniciado · em andamento · concluído).
   **Concluir visita** só libera com todas as fichas concluídas.
4. **Preencher** (`/campo/visita/[id]/[versaoId]`): a mesma tela de preenchimento por seções já existente (`Preenchimento`), agora gravando. Salva ao avançar de seção
   e após uns segundos sem digitar; indicador fixo "Salvo / Salvando / Não salvou (sem conexão)"; sair com alteração não salva pede confirmação. **Concluir questionário**
   usa a validação existente (obrigatórias e somas).
- Entrada: cartão grande "Coletar visita" na tela inicial e item **Coletar** no menu, para todo usuário ativo; o menu do campo não mostra Administração.
- Quais questionários aparecem: para cada questionário ligado à expedição da visita **e marcado `em_campo`**, a **última versão publicada**; ao iniciar a ficha a versão fica gravada e **não muda**
  se o admin publicar outra depois.

### Pré-preenchimento do cabeçalho
Mapa no código dos ids conhecidos do questionário Confina 2026 (`id_data`, `id_entrevistador`, `id_nome`, `id_idade`, `id_sexo`, `id_cargo`, `id_escolaridade`,
`id_confinamento`, `id_telefone`, `id_celular`, `id_email`, `id_cidade`, `id_uf`) para fazenda, contato principal e técnico. Perguntas com outros ids não são
preenchidas (questionários novos criados no editor ainda não declaram esse mapa; isso vem na 3b-2). Só vale ao **criar** a ficha; depois o que foi digitado manda.

### Estrutura do código (para o plano)
Funções puras testadas em `src/lib/campo/` (pré-preenchimento, regras de início de visita, andamento por ficha, escolha da versão), acesso ao banco em
`repositorio`, telas em `src/app/(campo)/campo/...` com layout próprio. `Preenchimento` ganha um modo "gravando" (callback de salvar) sem perder o modo de teste do admin.

### Excel e linha para a planilha de análises
Cada ficha é um documento fácil de achatar em **uma linha de Excel** (coluna por pergunta/parte, ordem do questionário, mais fazenda/código/expedição/edição/técnico/data).
Isso é feito na Etapa 6 (e o Excel por visita na Etapa 4); o usuário vai enviar o cabeçalho da planilha de análises atual para igualarmos as colunas.

## Abordagens consideradas
Decisão 1 — onde ficam as respostas
- **A. Uma ficha por questionário da visita** (escolhida pelo usuário). Id criado no tablet, reenvio atualiza a mesma ficha; comporta N questionários por visita; análises
  extraem os números das fichas na Etapa 6.
- B. Uma linha por resposta: contas diretas no banco, porém centenas de envios por questionário e risco de questionário pela metade offline. Descartada.
- C. Respostas dentro da visita: não comporta mais de um questionário por visita. Descartada.

Decisão 2 — onde o técnico trabalha
- A. Dentro de Expedições ▸ Coletar no sistema atual: mais rápido agora, mas a Etapa 4 pede área leve separada (retrabalho). Descartada.
- **B. Área própria `/campo` leve** (escolhida pelo usuário). A Etapa 4 só acrescenta o salvamento offline.

Decisão 3 (minha) — fazenda nova: formulário curto dentro do fluxo, função única no banco que cria fazenda + contato em uma transação (em vez de o navegador
fazer 4 gravações soltas, que poderiam deixar uma fazenda sem contato).

## Decisões minhas (a conferir)
- Técnico só lê as fichas das **próprias** visitas; admin lê todas (as respostas são mais sensíveis que o cadastro).
- Validação das obrigatórias é feita na tela; o servidor não revalida o JSON (o admin pode corrigir depois). Risco aceito nesta etapa.
- Edição da visita = a de maior ano entre as ativas da expedição; sem nenhuma, a expedição não aparece no campo. Criar a edição 2027 é tarefa de administração futura (não há tela para isso hoje).
- Só questionários marcados "em campo" aparecem; expedição sem nenhum questionário assim fica fora do campo (Circuito Cria e Ordenha ainda não têm questionário).
- Reabrir ficha concluída: técnico, com confirmação, enquanto a visita estiver em andamento; depois de concluída a visita, só o admin.
- Fazenda nova entra com os campos antigos da propriedade e com contato principal (como a importação faz).
- Excel por visita fica para a Etapa 4 (junto da camada de segurança do tablet).

## Decisão do usuário: fazenda que já consta como visitada na edição
Escolha do usuário: **(b) ligar as fichas à visita histórica que já existe**, em vez de criar outra. Consequências no desenho:
- Ao escolher uma fazenda, se ela já tem **visita histórica na edição ativa** (ex.: as 158 da Confina 2026), a tela diz "Esta fazenda já consta como visitada em
  Confina Brasil 2026 (planilha)" e o botão é **Preencher os questionários desta visita** (não "Iniciar visita nova").
- Função `retomar_visita_historica(p_visita)` no `0007` (security definer, só usuário ativo): vale só para visita `historica`, **da edição que o campo usa**, sem técnico,
  e a marca como `em_andamento`, `tecnico_id = auth.uid()`, `data_visita = hoje` (modalidade mantida). Uma visita já retomada por outro técnico é recusada com mensagem clara
  ("já está sendo preenchida por Fulano"). O técnico não altera visita histórica de nenhum outro jeito.
- Concluir a visita volta a `concluida`; ela continua sendo uma só visita (a contagem de visitas da expedição não muda) e passa a ter fichas de respostas.
- Visita histórica "a confirmar" (sem edição) não entra nisso: a fazenda recebe uma visita de campo nova. Fazenda sem visita na edição: visita de campo nova, como antes.
- Fica registrado na visita (origem continua `historica`) que há fichas de campo; a página da fazenda mostra a visita única com o selo "respondida na plataforma".

## O que fica para o construtor
Nomes de arquivos e tabelas auxiliares, estilo das telas (seguir as telas de administração existentes e `CAMPO`), debounce exato do salvamento, textos de erro, ordem das
seções da tela de início, escolha de componentes para a busca.
