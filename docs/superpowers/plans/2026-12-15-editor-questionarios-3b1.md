# Editor administrativo de questionários (3b-1) — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O admin cria, duplica e edita questionários em rascunho (seções, perguntas simples, alternativas), testa e publica, sem nunca alterar ou apagar uma versão publicada.

**Architecture:** Regras de edição são funções puras em `src/lib/questionario/edicao.ts` (testadas com `npm run testar`). O acesso ao banco fica em `src/lib/questionario/repositorio.ts`, chamado do navegador com o cliente Supabase já existente (RLS admin + gatilho de versão publicada garantem a segurança). O editor é um componente cliente que guarda o rascunho inteiro em estado e grava o JSON ao clicar em Salvar.

**Tech Stack:** Next.js 16.5 (App Router), React 19, Tailwind 4, Supabase (`@supabase/ssr`), testes com `node:assert` rodados por `node --experimental-strip-types`.

**Spec:** `docs/superpowers/specs/2026-12-15-editor-questionarios-3b1-design.md`

## Global Constraints

- Textos da interface e nomes de domínio em **português do Brasil**; usuário final não é programador.
- Ids novos: prefixo + `_` + 8 hex (`p_8f3a21c4`, `s_…`, `o_…`); **nunca** derivados de texto/posição; **nunca reaproveitados** na mesma pergunta; editar texto, número exibido ou ordem **não muda id**.
- Escopo de unicidade: ids de **seções e perguntas** (inclusive sub-perguntas de bloco) únicos no questionário inteiro; ids de **alternativas** únicos só dentro da própria pergunta (`o1`, `o2` repetem entre perguntas por desenho). Regras `exibirSe` guardam o par `{pergunta, valor}`.
- **Tipo da pergunta é travado** depois de criada.
- Excluir pergunta/seção/alternativa usada em regra: **avisa listando as perguntas afetadas**; ao confirmar, a regra dessas perguntas é **removida** (elas passam a aparecer sempre).
- Conferência que **bloqueia publicar**: questionário sem pergunta; enunciado ou título de seção vazio; escolha/ranking com menos de 2 alternativas ou alternativa sem texto; regra apontando para pergunta/alternativa inexistente (par pergunta+alternativa); ids repetidos dentro do escopo.
- **Uma versão rascunho por questionário**; número da nova versão = maior número + 1; duplicar copia a **última versão publicada** (se não houver, a mais recente).
- Versão publicada: nunca alterada (gatilho já existe) nem excluída (`0004`). Rascunho pode ser excluído; questionário só se nunca foi publicado.
- Banco só muda por arquivo **novo** em `supabase/migrations/` (nunca editar `0001`–`0003`); o usuário executa em query vazia no SQL Editor. Nunca pedir/gravar `service_role` nem senha do banco.
- Alvos de toque grandes (`min-h-12`/`min-h-14`), cores e raios só pelo tema (`@theme` em `src/app/globals.css`), sem valores literais soltos.
- Antes de usar APIs do Next: ler `node_modules/next/dist/docs/` (após `npm ci`). Rodar `npm run testar`, `npm run lint` e `npm run build` antes de cada commit de tela.
- Desenvolver na branch `claude/vibrant-tesla-73ov9r`. Não abrir PR sem o usuário pedir. Mensagens de commit em português, terminando com as linhas de atribuição do ambiente.

## Review Focus

Entradas e condições que o desenho implica mas nenhuma tarefa testaria por si só (cada uma ganha um teste na tarefa dona):

1. **Pergunta de tipo que o editor não edita** (tabela, escala, campos, bloco — todas existem no Confina 2026): o editor não pode quebrar nem perder a estrutura interna ao salvar. → Task 2 (`ROTULO_TIPO` cobre todos os tipos do modelo) e Task 9 (campos comuns editam sem tocar no resto).
2. **Gravação que o banco “aceita” mas não faz** (RLS filtra a linha, versão já publicada): o Supabase devolve 0 linhas sem erro; a tela jamais pode mostrar “Salvo”. → Task 6 (`exigirLinhas`).
3. **Regra que aponta de outra seção, ou para sub-pergunta de bloco**: excluir seção/bloco precisa achar dependentes fora dela e ignorar os que somem junto. → Task 3.
4. **Clique duplo / operação em andamento** (Salvar, Publicar, Duplicar): botões desabilitam enquanto grava; segunda publicação falha com mensagem, não duplica. → Task 6 (`.eq("publicada", false)` + `exigirLinhas`) e Tasks 7–8 (estado `ocupado`).
5. **Nome vazio ou só espaços** (questionário, seção, enunciado) e **seção sem perguntas**. → Task 4 (conferência) e Task 7 (nome obrigatório).

Limite conhecido, não coberto: o aviso “alterações não salvas” cobre fechar/recarregar a aba e o botão Voltar; clicar no menu do topo navega sem aviso. Dizer isso ao usuário ao entregar.

## Checklist visual (ui-consistency) — editor, lista e peças novas

editor de questionário against form page (a palavra do projeto é `formulario.tsx`; 3 formulários: `propriedades/formulario.tsx`, `usuarios/linha-usuario.tsx`, `login/login-form.tsx`) — from propriedades/[id] + formulario.tsx (level 7: o que outras páginas importam — as duas rotas `nova` e `[id]`), 3 members of 8 candidates in the app (`src/`, um único app Next), read 2026-12-15. Fora da família: páginas de lista (`propriedades`, `usuarios`, `questionarios`), início e testar.

- [ ] page holder — o `<main>` do `(app)/layout.tsx`, a página não cria holder próprio — 8 of 8, 1 arquivo compartilhado
- [ ] título — `<h1 className="mb-6 text-3xl font-bold">` com o nº da versão num `<span className="text-brand-700">` (como o código em `[id]`) — o mecanismo vem de `[id]` (level 7); o tamanho é a maioria, 6 of 9 `<h1>` em 6 arquivos (exceções: testar, “desativado”, login). Busca: `<h1` em `src/**/*.tsx`
- [ ] barra de ações fixa (Salvar · Testar · Renumerar · Publicar · estado) — **nenhum membro tem barra**; escrita pelo tema: `sticky top-0 z-10 rounded-2xl border border-line bg-white p-4`, texto de estado `text-base text-ink-soft` — posição nova, level 7, a conferir pelo usuário
- [ ] botão principal — `<button>` com `min-h-14 cursor-pointer rounded-xl bg-brand-700 px-8 text-lg font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60`, escrito no próprio editor (peça de botões **não** aprovada) — a maioria, 8 ocorrências em 6 arquivos (busca: `bg-brand-700 px-[0-9]+ text-(base|lg) font-semibold text-white hover:bg-brand-800`). Em barras/linhas compactas: `min-h-12 px-5 text-base`, como o “Abrir para teste” da lista
- [ ] botão secundário — `min-h-14 rounded-xl border border-line bg-white px-6 text-lg font-medium hover:border-brand-600` (compacto: `min-h-12 px-5 text-base`) — 3 ocorrências em 3 arquivos
- [ ] botão de remover — **nenhum membro tem botão destrutivo**; escrito com as entradas do tema: `border border-danger bg-white text-danger hover:bg-danger-soft` (o tema tem `danger`/`danger-soft`, hoje só usados como texto/fundo em 8 lugares) — posição nova, level 7
- [ ] campo — `CAMPO` vindo do novo `src/components/campo.ts` (aprovado: junta 3 cópias idênticas de `formulario`, `linha-usuario`, `controles`; o `login-form` tem uma variante própria sem `bg-white`/`disabled` e **não é tocado**); rótulo envolvendo o campo em `<label className="flex flex-col gap-2 text-lg font-medium">`; `textarea` soma `py-3` — shared piece (nova), 3 cópias idênticas + 1 variante
- [ ] caixa de marcar — `<label className="flex min-h-14 items-center gap-3 text-lg">` + `<input type="checkbox" className="size-6 accent-brand-700">`, como `linha-usuario` — o único arquivo lido a fundo; `formulario` não foi contado
- [ ] falha / sucesso de pedido — `role="alert"` com `rounded-xl bg-danger-soft px-4 py-3 text-base text-danger`; `role="status"` com `rounded-xl bg-brand-100 px-4 py-3 text-base text-brand-800` — escrito à mão em 9 arquivos (`role="alert"|role="status"`), sem peça compartilhada; segue a maioria
- [ ] gravando — botão fica `disabled` e o texto vira “Salvando...” — 3 of 3 dos arquivos que gravam (`formulario`, `linha-usuario`, `carregar-modelo`)
- [ ] cartão de seção/pergunta — `rounded-2xl border border-line bg-white p-5` — 3 of 4 itens de lista vistos usam `p-5` (`questionarios/page`, `linha-usuario`, `preenchimento`); `carregar-modelo` usa `p-6` por ser bloco isolado
- [ ] pergunta que abre/fecha — `<details>/<summary>` nativo (o elemento cujo significado é esse); nenhum membro tem painel recolhível — posição nova, level 7
- [ ] janela de confirmação — **nenhum arquivo tem diálogo** (0 de 11 em `<dialog`, `confirm(`, `alertdialog`); peça nova **aprovada** em `src/components/confirmacao.tsx`, usada só pelo editor e pela lista de questionários — level 1 (você aprovou)
- [ ] not copied from propriedades/[id]: o `Link` “Voltar” de `formulario` (aqui vira botão com confirmação quando há alterações), o `grid` de 2 colunas e o nome `FormularioPropriedade`; do `testar`: o `text-2xl` do título.

Deixado de fora de propósito: ritmo de espaçamento entre papéis (a base é 4, do Tailwind; `gap-3`/`gap-4`/`gap-5` coexistem sem convenção clara) e tipografia de rótulos além de `text-lg font-medium` — o editor herda do `CAMPO` e da lista.

---

### Task 1: SQL `0004` — versão publicada não pode ser excluída

**Files:**
- Create: `supabase/migrations/0004_proteger_versoes_publicadas.sql`

**Interfaces:**
- Produces: gatilho `versao_publicada_nao_exclui` em `public.questionario_versoes` (qualquer `DELETE` de linha com `publicada = true` levanta `Versao publicada nao pode ser excluida.`, inclusive exclusão em cascata a partir de `questionarios`).

- [ ] **Step 1: Escrever o arquivo**, no mesmo estilo do `0003` (cabeçalho em português explicando “Supabase > SQL Editor > New query (vazia) > colar tudo > Run; executar uma única vez”). Função `public.bloquear_exclusao_versao_publicada()` (`returns trigger`, plpgsql, `if old.publicada then raise exception … end if; return old;`) e `create trigger versao_publicada_nao_exclui before delete on public.questionario_versoes for each row execute function …`. Sem `grant` novo (nenhuma tabela criada).
- [ ] **Step 2: Conferir à mão** que não há `drop`, `alter` nem toque nas tabelas além do gatilho (arquivo pequeno, ~20 linhas).
- [ ] **Step 3: Roteiro para o usuário** (colocar como comentário no fim do arquivo): depois de rodar o `0004`, em outra query: `begin; delete from public.questionario_versoes where publicada; rollback;` → deve falhar com “Versao publicada nao pode ser excluida.”; o `rollback` garante que nada é apagado.
- [ ] **Step 4: Commit** `git add supabase/migrations/0004_proteger_versoes_publicadas.sql && git commit -m "SQL 0004: proteger versões publicadas contra exclusão"`.

---

### Task 2: Funções de edição — ids, criação, mover, alterar

**Files:**
- Create: `src/lib/questionario/edicao.ts`, `testes/edicao.mts`
- Modify: `testes/todos.mts` (acrescentar `await import("./edicao.mts");` antes da linha final)

**Interfaces:**
- Consumes: tipos de `src/lib/questionario/tipos.ts`; `todasAsPerguntas`, `achatar` de `logica.ts`.
- Produces (todas puras, nunca alteram o argumento):
  - `type TipoCriavel = "texto" | "textoLongo" | "data" | "telefone" | "email" | "uf" | "simNao" | "numero" | "percentual" | "moeda" | "ano" | "escolhaUnica" | "multiplaEscolha" | "ranking"`
  - `const TIPOS_CRIAVEIS: { tipo: TipoCriavel; rotulo: string }[]` (ordem da lista de “Adicionar pergunta”)
  - `const ROTULO_TIPO: Record<TipoPergunta, string>` (todos os 18 tipos de `TipoPergunta`, textos em português)
  - `novoId(prefixo: "p" | "s" | "o", usados: ReadonlySet<string>, gerar?: () => string): string` — repete `gerar` (padrão: 8 hex de `crypto.randomUUID()`) até o id `${prefixo}_${hex}` não estar em `usados`
  - `idsGlobais(q: Questionario): Set<string>` — ids de seções + perguntas + sub-perguntas
  - `questionarioVazio(): Questionario` — 1 seção `Seção 1` sem perguntas
  - `criarPergunta(tipo: TipoCriavel, usados: ReadonlySet<string>): Pergunta` — `enunciado: ""`; escolha/ranking já com 2 alternativas de `rotulo: ""`
  - `criarOpcao(p: { opcoes: Opcao[] }): Opcao` — id `o_…` único entre as opções da pergunta, `rotulo: ""`
  - `adicionarSecao(q: Questionario): { q: Questionario; id: string }`
  - `adicionarPergunta(q: Questionario, secaoId: string, tipo: TipoCriavel): { q: Questionario; id: string }` — no fim da seção
  - `moverItem<T>(lista: readonly T[], indice: number, direcao: -1 | 1): T[]` — fora dos limites devolve cópia igual
  - `alterarPergunta(q: Questionario, id: string, fn: (p: Pergunta) => Pergunta): Questionario` — acha também sub-perguntas de bloco
  - `alterarSecao(q: Questionario, id: string, fn: (s: Secao) => Secao): Questionario`

- [ ] **Step 1: `npm ci`** e `npm run testar` — esperado `Todos os testes passaram.` (linha de base; as dependências não estão instaladas no ambiente). Ler a seção de `node_modules/next/dist/docs/` sobre componentes cliente e `PageProps` para as tarefas de tela.
- [ ] **Step 2: Escrever os testes que falham** em `testes/edicao.mts` (mesmo estilo de `testes/questionario.mts`: `node:assert/strict`, imports relativos com `.ts`, `console.log("ok")` no fim). Nomes e asserções:
  - `novoId repete até achar livre`: `const seq = ["aaaa","bbbb"]; assert.equal(novoId("p", new Set(["p_aaaa"]), () => seq.shift()!), "p_bbbb")`; e `assert.match(novoId("o", new Set()), /^o_[0-9a-f]{8}$/)`.
  - `moverItem`: `moverItem([1,2,3],1,-1)` → `[2,1,3]`; `moverItem([1,2,3],0,-1)` e `moverItem([1,2,3],2,1)` → `[1,2,3]`; o array original continua `[1,2,3]`.
  - `reordenar alternativas mantém ids`: pegar `q4_14` do `MODELO_CONFINA_2026` (multiplaEscolha, `o1..o4`), `moverItem(p.opcoes, 2, -1)`; os pares `id→rotulo` do resultado, ordenados por id, são iguais aos originais; a ordem dos ids mudou para `o1,o3,o2,o4`.
  - `criarPergunta`: `escolhaUnica` tem 2 opções com ids distintos e `rotulo === ""`; `numero` não tem `opcoes`; `enunciado === ""` e `id` começa com `p_` e não está em `usados`.
  - `criarOpcao` nunca devolve id já presente nas opções da pergunta (passar uma pergunta com 200 opções geradas e checar `unique`).
  - `adicionarPergunta`: a nova fica por último na seção `parte2`, seu id não existia em `idsGlobais(Q)`, e todas as demais perguntas continuam com os mesmos ids na mesma ordem; `Q` original não mudou (`todasAsPerguntas(Q).length` igual ao de antes).
  - `adicionarSecao`: seção nova no fim, `perguntas: []`, id `s_…`; `questionarioVazio().secoes.length === 1`.
  - `alterarPergunta` acha sub-pergunta: `alterarPergunta(Q, "q2_6_qtd", p => ({...p, enunciado: "X"}))` → a pergunta `q2_6_qtd` do resultado tem `enunciado "X"` e a de `Q` continua com o texto original.
  - `ROTULO_TIPO cobre todos os tipos do modelo`: para toda pergunta de `todasAsPerguntas(Q)`, `assert.ok(ROTULO_TIPO[p.tipo])`.
- [ ] **Step 3: Rodar e ver falhar:** `node --experimental-strip-types --no-warnings testes/edicao.mts` → esperado `ERR_MODULE_NOT_FOUND` (arquivo `edicao.ts` não existe).
- [ ] **Step 4: Implementar** em `src/lib/questionario/edicao.ts` as assinaturas acima, com cópias rasas imutáveis (sem biblioteca). `criarPergunta` monta o objeto do tipo certo (`unidade` ausente; `ranking` sem `posicoes`).
- [ ] **Step 5: Rodar até passar:** mesmo comando → `ok`; depois `npm run testar` → `Todos os testes passaram.`
- [ ] **Step 6: Commit** `git add src/lib/questionario/edicao.ts testes/edicao.mts testes/todos.mts && git commit -m "Editor 3b-1: funções de edição (ids, criar, mover, alterar)"`.

---

### Task 3: Funções de edição — dependências e remoção

**Files:**
- Modify: `src/lib/questionario/edicao.ts`, `testes/edicao.mts`

**Interfaces:**
- Consumes: Task 2 (`alterarPergunta`, `idsGlobais`), `achatar`/`todasAsPerguntas` de `logica.ts`.
- Produces:
  - `type Remocao = { tipo: "pergunta"; id: string } | { tipo: "secao"; id: string } | { tipo: "opcao"; perguntaId: string; opcaoId: string }`
  - `type Dependente = { id: string; numero?: string; enunciado: string }`
  - `dependentesDe(q: Questionario, r: Remocao): Dependente[]` — perguntas **que continuam existindo** e cujo `exibirSe` aponta para o que será removido (para `opcao`: `exibirSe.pergunta === perguntaId && exibirSe.valor === opcaoId`; para `pergunta`/`secao`: `exibirSe.pergunta` é qualquer pergunta removida, incluindo as sub-perguntas de blocos removidos). Ordem de aparição no questionário.
  - `remover(q: Questionario, r: Remocao): Questionario` — remove o item e **apaga o `exibirSe`** de cada dependente.

- [ ] **Step 1: Testes que falham** (acrescentar a `testes/edicao.mts`):
  - `dependentes de pergunta`: `dependentesDe(Q, {tipo:"pergunta", id:"q4_10"}).map(d=>d.id)` deepEqual `["q4_10_1","q4_10_2","q4_10_3"]`; `…id:"q4_14"` → `["q4_15"]`; `…id:"q2_8_1"` → `[]`.
  - `dependentes de alternativa`: `{tipo:"opcao", perguntaId:"q2_8", opcaoId:"o2"}` → `["q2_8_1"]`; mesma pergunta com `o1` → `[]`.
  - `remover pergunta limpa regras`: `const r = remover(Q, {tipo:"pergunta", id:"q4_10"})`; `q4_10` não existe em `todasAsPerguntas(r)`; `q4_10_1`, `q4_10_2`, `q4_10_3` existem **sem** `exibirSe`; total de perguntas = total original − 1; `Q` intacto.
  - `remover alternativa`: `remover(Q, {tipo:"opcao", perguntaId:"q2_8", opcaoId:"o2"})` → `q2_8` fica só com `o1`; `q2_8_1` perde o `exibirSe`; as outras perguntas mantêm suas regras (`q4_15.exibirSe` ainda existe).
  - `remover alternativa mantém ids das demais`: ids restantes de `q4_14` após remover `o2` são `["o1","o3","o4"]` na ordem.
  - `dependentes entre seções e sub-perguntas` (questionário sintético montado no teste): seção `A` com pergunta `a1` (escolhaUnica, `o1`) e bloco `b` com sub-pergunta `b1`; seção `B` com pergunta `c1` com `exibirSe {pergunta:"b1", op:"preenchida"}` e `c2` com `exibirSe {pergunta:"a1", op:"igual", valor:"o1"}`. `dependentesDe(q,{tipo:"secao", id:"A"}).map(d=>d.id)` → `["c1","c2"]`; `remover` da seção `A` deixa `B` com `c1` e `c2` sem `exibirSe`; e uma pergunta dependente que está **dentro** da seção removida não aparece na lista.
- [ ] **Step 2: Rodar e ver falhar:** `node --experimental-strip-types --no-warnings testes/edicao.mts` → `dependentesDe is not a function` (ou similar).
- [ ] **Step 3: Implementar** `dependentesDe` e `remover`. Abordagem: calcular o conjunto de ids de perguntas removidas (`achatar` do que sai) e filtrar `todasAsPerguntas` pelas que ficam.
- [ ] **Step 4: Rodar até passar** (`ok`) e `npm run testar`.
- [ ] **Step 5: Commit** `git commit -am "Editor 3b-1: dependências de regras e remoção segura"`.

---

### Task 4: Funções de edição — conferência para publicar e renumeração

**Files:**
- Modify: `src/lib/questionario/edicao.ts`, `testes/edicao.mts`

**Interfaces:**
- Consumes: `todasAsPerguntas`, `achatar`.
- Produces:
  - `type Problema = { perguntaId?: string; secaoId?: string; mensagem: string }`
  - `conferirParaPublicar(q: Questionario): Problema[]` — `[]` quando pode publicar. Mensagens em português citando o número/enunciado. Problemas: questionário sem nenhuma pergunta; **seção sem perguntas**; título de seção vazio/espaços; enunciado vazio/espaços; escolha/ranking com menos de 2 alternativas; alternativa com `rotulo` vazio/espaços; `exibirSe` para pergunta inexistente, ou com `valor` que não é id de alternativa da pergunta-alvo (só quando `op` é `igual`/`diferente`/`contem`); ids de seção/pergunta repetidos no questionário; ids de alternativa repetidos **dentro da mesma pergunta**.
  - `renumerar(q: Questionario): Questionario` — pergunta de nível superior da seção *i* (1-based) na posição *j* recebe `numero = "i.j"`; sub-pergunta *k* de um bloco recebe `"i.j.k"`.

- [ ] **Step 1: Testes que falham:**
  - `Q inalterado do Confina 2026 passa`: `assert.deepEqual(conferirParaPublicar(Q), [])` (prova que ids de alternativa repetidos entre perguntas **não** são problema).
  - `questionarioVazio` → 1 problema (sem pergunta); depois de `adicionarPergunta(…, "texto")` com `enunciado ""` → problema de enunciado vazio com `perguntaId` preenchido; com `enunciado: "   "` também.
  - Escolha com `rotulo ""` → problema; `escolhaUnica` com 1 alternativa → problema.
  - Seção com `titulo ""` → problema com `secaoId`; seção sem perguntas dentro de questionário que tem perguntas em outra → problema.
  - Regra apontando para pergunta que não existe → problema; regra `{pergunta:"q2_8", op:"igual", valor:"o9"}` → problema; regra `op:"preenchida"` sem `valor` apontando para pergunta existente → sem problema.
  - Duas perguntas com o mesmo id → problema; duas alternativas com o mesmo id na mesma pergunta → problema.
  - `renumerar`: no questionário sintético da Task 3, números ficam `1.1`, `1.2` (bloco), `1.2.1` (sub-pergunta `b1`), `2.1`, `2.2`; ids inalterados; `Q` original intacto.
- [ ] **Step 2: Rodar e ver falhar** (`conferirParaPublicar is not a function`).
- [ ] **Step 3: Implementar** as duas funções.
- [ ] **Step 4: Rodar até passar** e `npm run testar`.
- [ ] **Step 5: Commit** `git commit -am "Editor 3b-1: conferência para publicar e renumeração"`.

---

### Task 5: Peças compartilhadas — `CAMPO` e janela de confirmação

**Files:**
- Create: `src/components/campo.ts`, `src/components/confirmacao.tsx`
- Modify: `src/app/(app)/propriedades/formulario.tsx`, `src/app/(app)/usuarios/linha-usuario.tsx`, `src/components/questionario/controles.tsx`

**Interfaces:**
- Produces:
  - `export const CAMPO: string` em `campo.ts` — exatamente a string hoje repetida em `formulario.tsx` e `linha-usuario.tsx` (`min-h-14 rounded-xl border border-line bg-white px-4 text-lg font-normal focus:border-brand-600 focus:outline-2 focus:outline-brand-600 disabled:bg-surface disabled:text-ink-soft`).
  - `export function Confirmacao(props: { aberta: boolean; titulo: string; children?: React.ReactNode; textoConfirmar: string; perigo?: boolean; aoConfirmar: () => void; aoCancelar: () => void }): JSX.Element` — componente cliente sobre `<dialog>` nativo aberto com `showModal()`; Esc e “Cancelar” chamam `aoCancelar`; botões `min-h-14`; confirmar com `perigo` usa o estilo de botão de remover do checklist, sem `perigo` o botão principal.

- [ ] **Step 1: Criar `campo.ts`** e trocar as três constantes locais por import: `formulario.tsx` e `linha-usuario.tsx` importam `CAMPO` e apagam a própria; `controles.tsx` apaga a sua e define `const CAMPO_CHEIO = \`${CAMPO} w-full\`` (renomear os usos locais de `CAMPO` para `CAMPO_CHEIO`). O visual não pode mudar.
- [ ] **Step 2: Conferir que nenhuma cópia ficou:** `rg "min-h-14 (w-full )?rounded-xl border border-line bg-white px-4 text-lg font-normal" src` → só `campo.ts` (a variante do `login-form.tsx` não casa e não é tocada).
- [ ] **Step 3: Criar `confirmacao.tsx`** (textos exatos dos botões: “Cancelar” e o `textoConfirmar`; título em `<h2 className="text-xl font-semibold">`). Sem uso ainda.
- [ ] **Step 4: Verificar:** `npm run lint` sem erros novos; `npm run build` com variáveis de mentira (públicas): `NEXT_PUBLIC_SUPABASE_URL=https://exemplo.supabase.co NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=chave-de-teste npm run build` → build concluído.
- [ ] **Step 5: Commit** `git add src/components src/app && git commit -m "Peças compartilhadas: visual de campo e janela de confirmação"`.

---

### Task 6: Acesso ao banco — `repositorio.ts`

**Files:**
- Create: `src/lib/questionario/repositorio.ts`, `testes/repositorio.mts`
- Modify: `testes/todos.mts` (importar `./repositorio.mts`)

**Interfaces:**
- Consumes: `questionarioVazio`, `conferirParaPublicar` (Tasks 2 e 4); tipo `SupabaseClient` de `@supabase/supabase-js` (`import type`, para o teste rodar sem instalar nada).
- Produces:
  - `class ErroEdicao extends Error` — mensagem **em português, própria para mostrar ao usuário**.
  - `exigirLinhas(dados: unknown[] | null, minimo: number, mensagem: string): void` — lança `ErroEdicao(mensagem)` se `dados` for `null` ou tiver menos de `minimo` itens.
  - `criarQuestionario(sb: SupabaseClient, dados: { nome: string; descricao?: string }): Promise<{ versaoId: string }>` — nome com `trim()` vazio lança `ErroEdicao("Informe o nome do questionário.")`; cria o questionário e a versão 1 em rascunho com `questionarioVazio()`.
  - `duplicarQuestionario(sb, origemId: string, nome: string): Promise<{ versaoId: string }>` — copia (cópia profunda com `structuredClone`) a definição da última versão **publicada** da origem, senão da de maior número; cria novo questionário + versão 1 rascunho.
  - `criarNovaVersao(sb, questionarioId: string): Promise<{ versaoId: string }>` — se já existe rascunho lança `ErroEdicao("Já existe um rascunho deste questionário.")`; copia a última versão publicada; `numero` = maior + 1.
  - `salvarRascunho(sb, versaoId: string, definicao: Questionario): Promise<void>` — `update … .eq("id", versaoId).eq("publicada", false).select("id")` + `exigirLinhas(…, 1, "Não foi possível salvar: a versão não é mais um rascunho ou você não tem permissão.")`.
  - `publicarVersao(sb, versaoId: string): Promise<void>` — `update({ publicada: true, publicada_em: <agora ISO> }).eq("id").eq("publicada", false).select("id")` + `exigirLinhas(…, 1, "Esta versão já foi publicada ou não pode ser publicada.")`. **Não** confere o conteúdo (a conferência é da tela, chamando `conferirParaPublicar` sobre o que foi salvo).
  - `excluirRascunho(sb, versaoId: string): Promise<void>` — `delete … .eq("publicada", false).select("id")` + `exigirLinhas`.
  - `excluirQuestionario(sb, id: string): Promise<void>` — recusa antes (`ErroEdicao("Este questionário tem versão publicada e não pode ser excluído.")`) se alguma versão estiver publicada; senão `delete … .select("id")` + `exigirLinhas`.
  - `renomearQuestionario(sb, id: string, dados: { nome: string; descricao?: string }): Promise<void>` — mesma regra de nome vazio.

- [ ] **Step 1: Teste que falha** em `testes/repositorio.mts`: `exigirLinhas([{id:"x"}], 1, "m")` não lança; `exigirLinhas([], 1, "m")` e `exigirLinhas(null, 1, "m")` lançam `ErroEdicao` com `.message === "m"`; `criarQuestionario` com cliente falso `{} as never` e `nome: "   "` rejeita com `ErroEdicao` e mensagem `Informe o nome do questionário.` **antes** de usar o cliente.
- [ ] **Step 2: Rodar e ver falhar:** `node --experimental-strip-types --no-warnings testes/repositorio.mts` → módulo não encontrado.
- [ ] **Step 3: Implementar** o arquivo. Nome-do-banco: tabelas `questionarios` (`nome`, `descricao`) e `questionario_versoes` (`questionario_id`, `numero`, `definicao`, `publicada`, `publicada_em`). Erros inesperados do Supabase sobem como estão (a tela mostra mensagem genérica).
- [ ] **Step 4: Rodar até passar**, `npm run testar`, `npm run lint`.
- [ ] **Step 5: Commit** `git add src/lib/questionario/repositorio.ts testes && git commit -m "Editor 3b-1: acesso ao banco (criar, duplicar, versionar, salvar, publicar, excluir)"`.

---

### Task 7: Lista de questionários — novo, duplicar, nova versão, editar, excluir

**Files:**
- Modify: `src/app/(app)/questionarios/page.tsx`
- Create: `src/app/(app)/questionarios/novo-questionario.tsx`, `acoes-versao.tsx`, `acoes-questionario.tsx` (mesma pasta)

**Interfaces:**
- Consumes: `repositorio.ts` (Task 6), `Confirmacao` (Task 5), `CAMPO` (Task 5), `createClient` de `@/lib/supabase/client`.
- Produces: componentes cliente
  - `NovoQuestionario(props: { existentes: { id: string; nome: string }[] })` — cartão com nome (obrigatório), descrição, escolha “Em branco” ou “Copiar de: [select]”; ao concluir `router.push(\`/questionarios/${versaoId}/editar\`)`.
  - `AcoesVersao(props: { versaoId: string; questionarioId: string; publicada: boolean; haRascunho: boolean })` — rascunho: **Editar** (link), **Testar** (link), **Excluir rascunho** (com `Confirmacao`); publicada: **Ver / Testar** (link para `/testar`, como hoje “Abrir para teste”) e, só na versão mais recente publicada quando `!haRascunho`, **Criar nova versão** (vai para o editor). Versão publicada **nunca** mostra excluir.
  - `AcoesQuestionario(props: { id: string; nome: string; descricao: string | null; temPublicada: boolean })` — **Renomear** (nome/descrição em linha) e **Excluir questionário** (só quando `!temPublicada`, com `Confirmacao`).
- `page.tsx` passa a buscar também `descricao` e, para cada versão, `publicada`; calcula `haRascunho`, `temPublicada` e a versão publicada mais recente; mostra `NovoQuestionario` no topo **sempre** (e o `CarregarModelo` continua aparecendo só quando não há nenhum questionário).

- [ ] **Step 1: Seguir o checklist visual** (cartão `p-5`, botões principal/secundário/remover como escritos nele; erros `role="alert"`; `disabled` + “Salvando...”/“Criando...” enquanto ocupado, para o clique duplo).
- [ ] **Step 2: Implementar** os três componentes e a página.
- [ ] **Step 3: Verificar:** `npm run lint`; `npm run build` (com as variáveis de mentira da Task 5) → sem erros. (Conferência com dados reais é do usuário: ver Task 10.)
- [ ] **Step 4: Commit** `git add src/app && git commit -m "Editor 3b-1: lista de questionários com novo, duplicar, nova versão e excluir"`.

---

### Task 8: Página do editor — barra, seções, salvar, testar, publicar

**Files:**
- Create: `src/app/(app)/questionarios/[versaoId]/editar/page.tsx`, `editor.tsx`, `secao-editor.tsx` (mesma pasta)
- Modify: `src/app/(app)/questionarios/[versaoId]/testar/page.tsx` (para rascunho: link “Voltar ao editor” ao lado de “Voltar”; buscar também `publicada`)

**Interfaces:**
- Consumes: Tasks 2–6; `Confirmacao`, `CAMPO`.
- Produces:
  - `page.tsx` (servidor): `export default async function EditarVersao({ params }: PageProps<"/questionarios/[versaoId]/editar">)` — só admin (`redirect("/")` como as outras); `notFound()` se não existir; **se a versão já é publicada, `redirect` para `/questionarios/${versaoId}/testar`** (a tela de teste é a leitura da versão publicada; decisão do plano); renderiza `<h1>` do checklist e `<Editor … />`.
  - `Editor(props: { versaoId: string; nomeQuestionario: string; numero: number; inicial: Questionario })` (cliente): estado `q`, `ocupado`, `erro`, `aviso`; `sujo` = `JSON.stringify(q)` diferente do último salvo; `beforeunload` enquanto `sujo`; barra fixa com **Salvar**, **Testar** (salva e vai para `/testar`), **Renumerar** (com `Confirmacao`), **Publicar**, e o estado “Salvo” / “Alterações não salvas”; **Voltar** pede confirmação se `sujo`; **Publicar**: salva, roda `conferirParaPublicar`; se houver problemas, lista (em `role="alert"`) cada `mensagem` e não publica; se não houver, `Confirmacao` “Depois de publicada, esta versão não pode mais ser alterada nem excluída.” e então `publicarVersao`, e `router.push("/questionarios")`.
  - `SecaoEditor(props: { secao: Secao; indice: number; total: number; q: Questionario; aoMudar: (q: Questionario) => void })`: título e descrição (campos `CAMPO`), ↑/↓ da seção (`moverItem`), **Remover seção** (usa `dependentesDe` e mostra as perguntas afetadas na `Confirmacao`; confirmar chama `remover`), lista das perguntas (cada uma por `PerguntaEditor` — Task 9; **nesta tarefa, um cartão-resumo** com `numero · enunciado · ROTULO_TIPO`, ↑/↓ e Remover com a mesma confirmação), **Adicionar pergunta** (um `<select>` de `TIPOS_CRIAVEIS` + botão) e, no editor, **Adicionar seção**. O rótulo da aba de seção usa o texto antes de “ – ” (dica exibida sob o título: “Dica: o que vem antes de ‘ – ’ aparece na aba do tablet.”).

- [ ] **Step 1: Seguir o checklist** (título, barra, botões, cartão, `<details>` onde couber, janela de confirmação). Estado ocupado desabilita todos os botões da barra.
- [ ] **Step 2: Implementar** `page.tsx`, `editor.tsx`, `secao-editor.tsx` e o ajuste do `testar`.
- [ ] **Step 3: Verificar:** `npm run testar`, `npm run lint`, `npm run build` → sem erros. Se houver ambiente com Supabase de teste, abrir o editor com um rascunho e conferir salvar/recarregar; senão, deixar o roteiro da Task 10 para o usuário.
- [ ] **Step 4: Commit** `git add src/app && git commit -m "Editor 3b-1: página do editor com seções, salvar, testar e publicar"`.

---

### Task 9: Edição de perguntas e alternativas

**Files:**
- Create: `src/app/(app)/questionarios/[versaoId]/editar/pergunta-editor.tsx`, `opcoes-editor.tsx`
- Modify: `secao-editor.tsx` (usar `PerguntaEditor` no lugar do cartão-resumo)

**Interfaces:**
- Consumes: `alterarPergunta`, `criarOpcao`, `moverItem`, `dependentesDe`, `remover`, `ROTULO_TIPO`, `Confirmacao`, `CAMPO`.
- Produces:
  - `PerguntaEditor(props: { p: Pergunta; q: Questionario; indice: number; total: number; aoMudar: (q: Questionario) => void; aoMover: (direcao: -1 | 1) => void })` — `<details>` com resumo `numero · enunciado (ou “(sem enunciado)”) · tipo · “obrigatória”`; dentro: **Enunciado** (textarea), **Ajuda**, **Número exibido**, **Obrigatória** (caixa; **não** aparece em `bloco`), **Unidade** (só `numero|percentual|moeda|ano`), tipo **somente leitura** (“O tipo não pode ser alterado; para outro tipo, remova e crie uma nova pergunta.”), `OpcoesEditor` para `escolhaUnica|multiplaEscolha|ranking`, e, só no `ranking`, **Quantas posições** (número entre 1 e a quantidade de alternativas, vazio = sem limite) e **Com percentual** (caixa). Para `tabela|escala|campos|bloco`: aviso “A estrutura interna deste tipo poderá ser editada na próxima etapa.”; os campos comuns continuam editáveis e a estrutura interna **não é tocada**. **Remover** com `Confirmacao` listando `dependentesDe`.
  - `OpcoesEditor(props: { opcoes: Opcao[]; tipo: "escolhaUnica" | "multiplaEscolha" | "ranking"; aoMudar: (opcoes: Opcao[]) => void })` — por alternativa: texto, **Pede texto** (+ campo “Texto do campo” quando marcado), **Desmarca as outras** (só `multiplaEscolha`), ↑/↓, **Remover** (não confirma por si: o `PerguntaEditor` intercepta para listar regras que usam a alternativa via `dependentesDe({tipo:"opcao"…})`), e **Adicionar alternativa** (usa `criarOpcao`). Reordenar e editar texto **nunca** alteram `id`. Dica fixa sob a lista: “Mudar o sentido de uma alternativa já usada mistura respostas antigas e novas. Nesse caso, remova e crie outra.”

- [ ] **Step 1: Teste do que é puro** (acrescentar a `testes/edicao.mts`): editar `enunciado`, `ajuda`, `numero` e `obrigatoria` de `q4_10` (escolhaUnica) via `alterarPergunta` mantém `id`, `tipo` e `opcoes` (deepEqual) e não toca outras perguntas; editar o enunciado de uma `tabela` (`q4_21_tabela`), de uma `escala` (`q5_11`) e de um `campos` (`q1_5`) mantém `linhas`/`colunas`/`afirmacoes` iguais (Review Focus 1). Rodar: deve **passar** já (a função existe) — serve de trava de regressão.
- [ ] **Step 2: Implementar** os dois componentes e ligar no `secao-editor.tsx`.
- [ ] **Step 3: Verificar:** `npm run testar`, `npm run lint`, `npm run build`.
- [ ] **Step 4: Commit** `git add src/app testes && git commit -m "Editor 3b-1: edição de perguntas e alternativas"`.

---

### Task 10: Fechamento — documentação do projeto e roteiro de teste

**Files:**
- Modify: `CLAUDE.md` (seção “Estado atual” e “Estrutura do código”)
- Create: `docs/superpowers/plans/2026-12-15-roteiro-de-teste-3b1.md`

- [ ] **Step 1: Atualizar o `CLAUDE.md`:** Etapa 3b-1 ✔ (3b-2: tabelas, escalas, campos, blocos e regras — pendente); SQL `0004` a aplicar; novas pastas/arquivos (`edicao.ts`, `repositorio.ts`, `src/components/campo.ts`, `confirmacao.tsx`, rota `editar`); remover a frase “Há classes de campo repetidas… (planejado na 3b)” (resolvida, menos o `login-form`, que mantém variante própria).
- [ ] **Step 2: Escrever o roteiro de teste para o usuário** (passo a passo, em português simples): rodar `0004` e o teste do `rollback`; criar questionário em branco; adicionar seção, perguntas de 3 tipos, alternativas, reordenar e conferir que a ordem muda e (mostrando o JSON técnico na tela de teste) os códigos das alternativas antigas não; criar nova versão do Confina 2026; excluir uma pergunta usada em regra (`q4_10`) e ler o aviso; tentar publicar com enunciado vazio (deve bloquear); publicar; confirmar que a versão publicada não tem botão de excluir; duplicar o questionário.
- [ ] **Step 3: Rodada final:** `npm run testar`, `npm run lint`, `npm run build` — todos sem erro; `git status` limpo.
- [ ] **Step 4: Commit e push** `git add CLAUDE.md docs && git commit -m "Etapa 3b-1: documentação e roteiro de teste" && git push -u origin claude/vibrant-tesla-73ov9r`. Não abrir PR sem o usuário pedir.
