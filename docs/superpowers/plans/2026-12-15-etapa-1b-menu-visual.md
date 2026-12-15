# Etapa 1b — menu novo, páginas de expedições e identidade visual — Plano de implementação

> **Para quem executar:** usar superpowers:executing-plans (execução direta, como o usuário escolheu na 3b-1). Passos com `- [ ]`.

**Goal:** Trocar a identidade visual para Scot Expedições (cores e logos medidas nas logos do usuário), criar o menu novo
(Início · Propriedades · Expedições · Administração), as páginas de expedições e ligar questionários a uma expedição.

**Architecture:** O visual muda no tema (`@theme` em `src/app/globals.css`) remapeando os tokens `brand-*`; cor e logo de cada expedição ficam num
registro por *slug* (logo em `src/lib/expedicoes.ts`, cores só no CSS, em blocos `[data-expedicao="slug"]`). Componentes de tela são separados em
peças de apresentação (sem consulta ao banco) para poderem ser vistos no navegador sem o Supabase. Nenhum SQL novo.

**Tech Stack:** Next.js 16.5 (App Router, `PageProps<"/rota">`), React 19, Tailwind 4, Supabase, testes `node --experimental-strip-types` (`npm run testar`).

**Spec:** `docs/superpowers/specs/2026-12-15-etapa-1b-menu-visual-design.md` (e `docs/visao-da-plataforma.md`).

## Global Constraints
- Responder/escrever textos da interface em **português do Brasil**; alvos de toque `min-h-12`/`min-h-14`; valores visuais só pelo tema (`@theme`), nunca hex solto em `.tsx`.
- Tema (valores exatos): `brand-50 #fdf6e8`, `brand-100 #f9e8c6`, `brand-600 #b87a1d`, `brand-700 #10110e`, `brand-800 #2b2a26`, `ink #10110e`, `ink-soft #4d4945`, `line #ddd8d0`, `surface #faf8f5`, `danger`/`danger-soft` inalterados, novos `scot-ouro #efb663`, `scot-azul #2f7e9b`.
- Expedições: Confina `forte #1f4836 / suave #e7efe9 / destaque #d39136`; Circuito Cria `#333333 / #f4efe6 / #cfc1aa`; Ordenha Brasil `#4a2679 / #f1edf8 / #f2a7a8`.
- **Ouro, bege e rosa nunca são cor de texto sobre fundo claro**; cor forte como texto/botão: ≥ 4,5:1 contra branco; bordas/foco: ≥ 3:1.
- Logos sempre sobre fundo branco; símbolo da Scot só a figura (sem o texto branco). Imagens com `next/image` + `unoptimized`.
- Nome da plataforma: **Scot Expedições**. Sem SQL novo. Nada de link para tela inexistente ("Em breve" sem clique).
- Next 16: `params` é `Promise` (`PageProps<"/expedicoes/[slug]">`); conferir `node_modules/next/dist/docs/` se duvidar de API.
- Dados pessoais nunca no repositório. Importações em testes usam extensão `.ts`. Rodar `npm run testar`, `npm run lint`, `npm run build` (com as variáveis de mentira usadas na 3b-1) antes de concluir.

## Review Focus
1. **Expedição criada no banco sem registro no código** (nova expedição): páginas não quebram; mostram o nome e o visual neutro da Scot, sem logo. → Task 1 (fallback) e Task 4.
2. **URL de expedição inexistente ou com slug parecido** (`/expedicoes/xyz`, maiúsculas, acentos): `notFound()`, nunca erro 500. → Task 1 (slug) e Task 4.
3. **Banco sem o `0005` executado** (tabelas ausentes): mensagem amigável em `role="alert"` como as outras páginas, nunca tela quebrada. → Task 4.
4. **Contraste do tema novo** (texto sobre ouro/bege/rosa, foco, links): testado automaticamente lendo o próprio `globals.css`. → Task 2.
5. **Item de menu ativo em rotas internas** (`/questionarios/…/editar` acende Administração; `/expedicoes/confina-brasil` acende Expedições; `/` só no início). → Task 3.

## Checklist visual (ui-consistency)
Páginas de atalhos/lista da área autenticada (`Início`, `Administração`, `Expedições`, `Expedição`) contra as páginas de lista existentes
(`propriedades`, `usuarios`, `questionarios`; o `Início` é a referência dos cartões de atalho) — lido em 2026-12-15, 4 páginas em `src/app/(app)`, tema em `src/app/globals.css` (sem `DESIGN.md`).
- [ ] page holder — o `<main>` do layout autenticado (`mx-auto w-full max-w-5xl flex-1 px-6 py-10`); páginas devolvem só fragmento, sem `<main>` próprio — 4 de 4 páginas, 4 arquivos
- [ ] título — `<h1 className="text-3xl font-bold">` como primeiro filho; subtítulo/explicação `mt-2 text-lg text-ink-soft` — 4 ocorrências (a faixa da expedição troca o título por `text-exp-forte`: cor da expedição, regra de contraste)
- [ ] cartão de atalho — `<Link>` (um `<a>`) com `rounded-2xl border border-line bg-white p-6 hover:border-brand-600`, título `h2 text-xl font-semibold`, texto `mt-2 text-lg text-ink-soft` — 3 de 3 no Início (a linha ouro no topo é a única adição)
- [ ] seção/cartão informativo — `rounded-2xl border border-line bg-white p-5` ou `p-6`, `h2 text-xl font-semibold` — 5 usos
- [ ] lista — `<ul className="mt-6 flex flex-col gap-4">` com `<li>` cartão — usuarios e questionarios
- [ ] botão principal em link — `flex min-h-14 items-center rounded-xl bg-brand-700 px-6 text-lg font-semibold text-white hover:bg-brand-800`; secundário com `border border-line bg-white … hover:border-brand-600` — como nas páginas de propriedades/questionários
- [ ] falha de consulta — `<p role="alert" className="mt-6 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">` — 3 de 3 páginas de lista
- [ ] consulta no servidor — `createClient` de `@/lib/supabase/server`, `getPerfilAtual`, `redirect("/")` quando exige admin — 6 arquivos
- [ ] menu — `<nav aria-label="Principal">`, links `min-h-12`, `aria-current="page"` no ativo — o do layout atual
- [ ] cores/espaços pelo tema; cor da expedição só por `exp-forte|exp-suave|exp-destaque`; nenhum hex em `.tsx`
- [ ] não copiado: o cabeçalho verde escuro atual, o rótulo "Confina Brasil" fixo, os cartões "Questionários"/"Usuários" no Início (passam para Administração)

---

### Task 1: Registro de expedições e cálculo de contraste (lógica pura)
**Files:** Create `src/lib/cores.ts`, `src/lib/expedicoes.ts`, `testes/expedicoes.mts`; Modify `testes/todos.mts`.
**Interfaces — Produces:**
- `contraste(a: string, b: string): number` em `cores.ts` — hex `#rrggbb`, fórmula WCAG de luminância relativa, resultado ≥ 1, simétrico.
- `slugDeNome(nome: string): string` — minúsculas, sem acentos, não alfanuméricos viram `-`, sem `-` nas pontas (`"Circuito Cria "` → `circuito-cria`; `"Ordenha Brasil"` → `ordenha-brasil`; `"Expedição Teste"` → `expedicao-teste`).
- `type MarcaExpedicao = { slug: string; rotulo: string; logo: string | null }`
- `EXPEDICOES_COM_MARCA: readonly string[]` — slugs `confina-brasil`, `circuito-cria`, `ordenha-brasil`.
- `marcaDaExpedicao(nome: string): MarcaExpedicao` — logos `/marcas/confina-horizontal.png`, `/marcas/cria-completa.png`, `/marcas/ordenha-horizontal.png`; sem registro: `logo: null`, `rotulo` = nome sem espaços nas pontas.
- `textoEdicoes(anos: number[]): string` — `[]` → `"Nenhuma edição ainda"`; um ano → `"1 edição · 2026"`; vários → `"7 edições · desde 2020"` (menor ano).
- [ ] **Step 1: Teste (vermelho)** `testes/expedicoes.mts`: asserções exatas acima para `contraste` (`#000000` × `#ffffff` = 21; igual = 1; simétrico), `slugDeNome` (3 exemplos + entrada com espaços/maiúsculas/acentos repetidos), `marcaDaExpedicao` (3 conhecidas; uma desconhecida "Nova Expedição" → `slug "nova-expedicao"`, `logo null`), `textoEdicoes` (3 casos). Registrar em `todos.mts`.
- [ ] **Step 2:** `npm run testar` → falha (módulos inexistentes).
- [ ] **Step 3:** Implementar os dois módulos (sem dependência de React/Supabase; só `import type`).
- [ ] **Step 4:** `npm run testar` → "Todos os testes passaram."
- [ ] **Step 5: Commit** `git add src/lib testes && git commit -m "Etapa 1b: registro de expedições e contraste"`.

### Task 2: Tema Scot, marcas, ícones e manifesto
**Files:** Modify `src/app/globals.css`, `src/app/manifest.ts`, `src/app/layout.tsx`; Create `testes/tema.mts`, `public/marcas/{scot-simbolo,scot-horizontal,confina-horizontal,cria-completa,ordenha-horizontal}.png`; Replace `public/icons/{icon-192,icon-512,icon-maskable-512,apple-touch-icon}.png`; Modify `testes/todos.mts`.
**Interfaces — Consumes:** `contraste`, `EXPEDICOES_COM_MARCA` (Task 1). **Produces:** classes `bg-/text-/border-exp-forte|exp-suave|exp-destaque`, `scot-ouro`, `scot-azul`; contêiner `data-expedicao="<slug>"`.
- [ ] **Step 1: Teste (vermelho)** `testes/tema.mts` lê `src/app/globals.css` (`node:fs`) e extrai `--color-*: #hex` do `@theme` e `--exp-forte/--exp-suave/--exp-destaque` de cada bloco `[data-expedicao="slug"]`. Asserções: para cada slug de `EXPEDICOES_COM_MARCA` o bloco existe com as 3 variáveis, `contraste(forte,'#ffffff') ≥ 4.5`, `contraste(forte, suave) ≥ 4.5`, `contraste(ink, destaque) ≥ 4.5`; tema: `contraste(ink, surface) ≥ 7`, `contraste(brand-700,'#ffffff') ≥ 7`, `contraste(brand-600,'#ffffff') ≥ 3`, `contraste(ink-soft,'#ffffff') ≥ 4.5`, `contraste(brand-800, brand-100) ≥ 4.5`, `contraste(danger, danger-soft) ≥ 4.5`; e `--color-scot-ouro`/`--color-scot-azul` definidos. Registrar em `todos.mts`.
- [ ] **Step 2:** `npm run testar` → falha (sem blocos de expedição / tokens novos).
- [ ] **Step 3:** Em `globals.css`: aplicar os valores do tema (Global Constraints), acrescentar `:root{--exp-forte:#10110e;--exp-suave:#f4f2ee;--exp-destaque:#efb663}`, os três blocos `[data-expedicao="…"]`, e `@theme inline { --color-exp-forte: var(--exp-forte); … }`. Copiar as logos recortadas (em `/tmp/claude-0/s/769468585394/scratchpad/marcas/`) para `public/marcas/`. Gerar os ícones do app (192, 512, maskable 512 com a figura ocupando ≤ 60% do lado, apple-touch 180→mantém nome do arquivo atual) a partir de `scot-simbolo.png` sobre fundo `#faf8f5`, com Pillow. `manifest.ts`: `name "Scot Expedições"`, `short_name "Scot Expedições"`, descrição da plataforma, `background_color "#faf8f5"`, `theme_color "#10110e"`. `layout.tsx`: título/descrição/`appleWebApp.title` "Scot Expedições", `themeColor "#10110e"`.
- [ ] **Step 4:** `npm run testar` → passa; `npm run lint` limpo.
- [ ] **Step 5: Commit** `git add -A src public testes && git commit -m "Etapa 1b: tema Scot, marcas e ícones"`.

### Task 3: Cabeçalho, menu, Início, Administração e Login
**Files:** Create `src/lib/menu.ts`, `src/app/(app)/cabecalho.tsx`, `src/app/(app)/administracao/page.tsx`, `testes/menu.mts`; Modify `src/app/(app)/layout.tsx`, `src/app/(app)/menu.tsx`, `src/app/(app)/page.tsx`, `src/app/login/page.tsx`, `testes/todos.mts`.
**Interfaces — Produces:**
- `itemAtivo(caminho: string, href: string, tambem?: readonly string[]): boolean` em `menu.ts` — `/` só ativa em `/`; demais por segmento (`/propriedades` ativa `/propriedades/x`, não `/propriedades-x`); `tambem` são prefixos que também ativam o item.
- `Cabecalho({ itens, mostrarMenu }: { itens: ItemMenu[]; mostrarMenu: boolean })` (servidor, sem consulta): logo-símbolo + "Scot Expedições" linkando para `/`, `Menu`, botão Sair (`sair` de `../actions`). `type ItemMenu = { href: string; texto: string; tambem?: string[] }`.
- [ ] **Step 1: Teste (vermelho)** `testes/menu.mts`: `itemAtivo("/", "/")` true; `itemAtivo("/propriedades", "/")` false; `("/expedicoes/confina-brasil","/expedicoes")` true; `("/propriedades-x","/propriedades")` false; `("/questionarios/abc/editar","/administracao",["/questionarios","/usuarios"])` true; `("/usuarios","/administracao",["/questionarios","/usuarios"])` true; `("/propriedades","/administracao",["/questionarios","/usuarios"])` false. Registrar.
- [ ] **Step 2:** `npm run testar` → falha. **Step 3:** implementar `menu.ts`.
- [ ] **Step 4:** Itens do layout: Início `/`, Propriedades `/propriedades`, Expedições `/expedicoes`, e para admin Administração `/administracao` (`tambem: ["/questionarios","/usuarios"]`). `Cabecalho`: fundo branco, `border-b border-line`, sem cor verde; link ativo `border-b-4 border-scot-ouro font-bold text-ink`, inativo `text-ink-soft`; `min-h-12`; quebra de linha em telas estreitas (tablet 834 px cabe numa linha). Imagens com `next/image` + `unoptimized`. `Início`: cartões Propriedades, Expedições e (admin) Administração, com `border-t-4 border-scot-ouro`; manter o restante do conteúdo atual que não é navegação. `Administração` (só admin, `redirect("/")` senão): cartões para `/questionarios` ("Criar, editar e publicar os questionários.") e `/usuarios` ("Nomes, iniciais e acessos."). `Login`: logo horizontal da Scot, título "Scot Expedições", fundo `bg-surface`, sem `text-brand-700` no título.
- [ ] **Step 5:** `npm run testar`, `npm run lint`, `npm run build` (variáveis de mentira) → sem erro.
- [ ] **Step 6: Commit** `git add -A src testes && git commit -m "Etapa 1b: cabeçalho, menu, início, administração e login"`.

### Task 4: Páginas de expedições
**Files:** Create `src/components/expedicoes.tsx`, `src/app/(app)/expedicoes/page.tsx`, `src/app/(app)/expedicoes/[slug]/page.tsx`.
**Interfaces — Consumes:** `marcaDaExpedicao`, `slugDeNome`, `textoEdicoes` (Task 1); tema (Task 2). **Produces (apresentação, sem banco):**
- `CartaoExpedicao({ marca, resumo }: { marca: MarcaExpedicao; resumo: string })` — `<Link href={`/expedicoes/${marca.slug}`}>` em contêiner `data-expedicao`, faixa superior `border-t-8 border-exp-forte`, logo (ou o nome, se `logo` nulo) sobre branco, `h2` com o rótulo, `resumo`.
- `FaixaExpedicao({ marca, edicaoAtual }: { marca: MarcaExpedicao; edicaoAtual: number | null })` — cartão branco com `border-l-[10px] border-exp-forte`, logo, `h1 text-exp-forte`, selo `bg-exp-forte text-white` "Edição {ano}" quando há.
- `AtalhoEmBreve({ titulo }: { titulo: string })` — cartão não clicável, `aria-disabled`, selo "Em breve".
- [ ] **Step 1:** `/expedicoes` (servidor): `from("expedicoes").select("id, nome, ordem, ativa, edicoes(ano)").eq("ativa", true).order("ordem")`; falha → `role="alert"` com "Não foi possível carregar as expedições. Confira se o SQL da Etapa 1 (0005) foi executado no Supabase."; grade `sm:grid-cols-3`.
- [ ] **Step 2:** `/expedicoes/[slug]` (`PageProps<"/expedicoes/[slug]">`): carrega todas as expedições ativas, acha a de `slugDeNome(nome) === slug`, senão `notFound()`; consulta edições (`ano`, `nome`, `ativa`, ordem decrescente), questionários com `expedicao_id` igual, e contagem de visitas das edições (`count: "exact", head: true`). Mostra `FaixaExpedicao`, seção "Edições" (selos), seção "Questionários" (nome + link `/questionarios` só para admin; vazio → "Nenhum questionário ligado a esta expedição ainda."), "Visitas registradas: N", e `AtalhoEmBreve` para Propriedades, Visitas, Coletar, Dados e Análises. Envolve tudo em `data-expedicao={marca.slug}`. Falhas de consulta → mesmo `role="alert"`.
- [ ] **Step 3:** `npm run testar`, `npm run lint`, `npm run build` → sem erro; rota `/expedicoes/[slug]` listada.
- [ ] **Step 4: Commit** `git add -A src && git commit -m "Etapa 1b: páginas de expedições"`.

### Task 5: Questionário pertence a uma expedição
**Files:** Modify `src/lib/questionario/repositorio.ts`, `testes/repositorio.mts`, `src/app/(app)/questionarios/novo-questionario.tsx`, `src/app/(app)/questionarios/page.tsx`, `src/app/(app)/questionarios/carregar-modelo.tsx`.
**Interfaces — Produces:** `camposNovoQuestionario(dados: { nome: string; descricao?: string; expedicaoId: string }): { nome: string; descricao: string | null; expedicao_id: string }` (nome com `trim` e obrigatório como já é; `expedicaoId` vazio → `ErroEdicao("Escolha a expedição do questionário.")`). `criarQuestionario(sb, dados: { nome; descricao?; expedicaoId })` e `duplicarQuestionario(sb, origemId, nome, expedicaoId)` passam `expedicao_id` no insert (`criarComPrimeiraVersao` recebe `expedicao_id` em `campos`).
- [ ] **Step 1: Teste (vermelho)** em `testes/repositorio.mts`: `camposNovoQuestionario` devolve os campos aparados; lança com `expedicaoId` vazio/espaços; lança com nome vazio (mensagem já existente).
- [ ] **Step 2:** `npm run testar` → falha. **Step 3:** implementar e ajustar os dois chamadores de criação.
- [ ] **Step 4:** `NovoQuestionario` ganha um `<select>` "Expedição" (campo `CAMPO`, obrigatório; opções vindas por prop `expedicoes: { id; nome }[]`, padrão a primeira). `page.tsx` consulta `expedicoes` (ativas) e `questionarios.expedicao_id` e mostra, em cada cartão, um selo com o nome da expedição (`bg-exp-suave text-ink` dentro de `data-expedicao`, borda `border-exp-forte`); questionário sem expedição mostra "Sem expedição". `CarregarModelo` grava `expedicao_id` da expedição "Confina Brasil" (consulta por nome; se não achar, erro amigável).
- [ ] **Step 5:** `npm run testar`, `npm run lint`, `npm run build` → sem erro. **Step 6: Commit** `git add -A src testes && git commit -m "Etapa 1b: questionário pertence a uma expedição"`.

### Task 6: Verificação visual, documentos e fechamento
**Files:** Modify `CLAUDE.md`, `docs/visao-da-plataforma.md` (nota de data na seção 9), Create `docs/superpowers/plans/2026-12-15-roteiro-de-teste-1b.md`; provisórios (não commitar): `src/app/harness/**`, linha em `src/proxy.ts`.
- [ ] **Step 1:** Páginas provisórias em `/harness` renderizando `Cabecalho`, `CartaoExpedicao`, `FaixaExpedicao`, `AtalhoEmBreve`, o Início/Administração/Login com dados de exemplo (sem Supabase); `proxy.ts` ignora `/harness` (linha marcada `TEMPORARIO-HARNESS`).
- [ ] **Step 2:** Playwright em 1280 px e 834 px: login, início, expedições, expedição (3 identidades), administração, lista de questionários (com selos), editor. Conferir: nada abaixo de 48 px de altura (exceto o botão de ferramentas do Next em desenvolvimento), sem rolagem horizontal, logos legíveis, menu ativo com linha ouro, texto nunca em ouro/bege/rosa. Mostrar as imagens ao usuário (`SendUserFile`).
- [ ] **Step 3:** Desfazer o provisório (apagar `src/app/harness`, `git checkout -- src/proxy.ts`), parar o servidor iniciado. `git status` limpo.
- [ ] **Step 4:** `CLAUDE.md`: Etapa 1a/1b ✔ no "Estado atual" (SQL `0005` aplicado pelo usuário), nome Scot Expedições, nova estrutura (`expedicoes.ts`, `cores.ts`, `menu.ts`, `components/expedicoes.tsx`, `public/marcas`, rotas `/expedicoes`, `/administracao`), regra de cores/contraste do tema; remover "Confina Brasil" como nome da plataforma. Roteiro de teste do usuário: entrar, ver o novo menu, abrir Expedições e cada expedição, ver Administração só como admin, criar questionário escolhendo expedição, conferir ícone no tablet.
- [ ] **Step 5:** `npm run testar`, `npm run lint`, `npm run build` → sem erro. Commit `git add -A CLAUDE.md docs && git commit -m "Etapa 1b: documentação e roteiro de teste"` e `git push -u origin claude/vibrant-tesla-73ov9r` (sem Pull Request).

## Fechamento (após as tarefas)
Revisão final do branch por um revisor novo (modelo mais capaz), com este plano, a spec e o Review Focus; ajustes Críticos/Importantes em uma rodada com teste vermelho→verde; Menores na mensagem final.
