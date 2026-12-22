@AGENTS.md

# Scot Expedições (antes “Confina Brasil”) — contexto do projeto (leia antes de qualquer tarefa)

Nome provisório da plataforma: **Scot Expedições** (fácil de trocar: manifesto, `layout.tsx`, cabeçalho e login). “Confina Brasil” agora é só o nome de uma das expedições.

## Quem é o usuário e como trabalhar com ele
- Não é programador. Responda sempre em **português do Brasil**, em linguagem simples.
- Conduza **passo a passo**, explicando o que está fazendo e o que ele precisa fazer.
- Desenvolvimento **por etapas, validando cada uma** antes de avançar. Não gere tudo de uma vez.
- Custo não é o fator principal, desde que justificado. Os dados das propriedades são **insubstituíveis**.
- Mudanças no banco são feitas por ele, colando SQL no *SQL Editor* do Supabase. Entregue o SQL
  como arquivo novo em `supabase/migrations/` e explique como executar (uma vez, em query vazia).

## O que é a plataforma
**Leia `docs/visao-da-plataforma.md`: é a referência permanente da visão, da arquitetura e da importação.**
Em resumo: CRM interno e ambiente de inteligência de dados das expedições da empresa (Confina Brasil, Circuito Cria,
Ordenha Brasil e futuras). Cadastro **único** de propriedades; expedições, edições e visitas separadas; coleta em tablets
**offline** (área `/campo`, leve) e área administrativa completa (mapa, histórico, análises, exportações). Indicadores gerados
automaticamente a partir das respostas, atualizados conforme os tablets sincronizam. Prioridade absoluta: estabilidade e
segurança da coleta. Nenhuma funcionalidade do documento é "extra": tudo é um só projeto, entregue por etapas.

## Stack e serviços (todos de propriedade da empresa)
- Next.js (App Router, versão recente — leia `node_modules/next/dist/docs/` antes de usar APIs), React, Tailwind 4.
- Supabase (PostgreSQL + Auth + RLS). Variáveis: `NEXT_PUBLIC_SUPABASE_URL` e
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (públicas por desenho) em `.env.local` / Vercel.
  **Nunca** peça nem grave a chave `service_role`/secret nem a senha do banco no código ou no chat.
- Vercel (hospedagem, publica sozinha a cada push na `main`). Plano gratuito é só para testes;
  antes de produção migrar para plano pago (uso comercial) e Supabase Pro (backup diário).
- GitHub: `dq-sketch/confina-brasil`, branch `main`.

## Decisões já tomadas
- Login individual por e-mail/senha; **cadastro público desligado**; usuários criados pelo admin no painel do Supabase.
- Perfis: `admin` e `tecnico`. Técnico vê todas as propriedades, altera só as que criou; admin altera tudo.
- Propriedade: `id` (uuid gerado no tablet, permite cadastro offline) e `codigo` (número oficial gerado
  pelo servidor ao sincronizar). Haverá importação de ~700 propriedades existentes **com os códigos originais**
  (SQL com `overriding system value`, depois ajustar a sequência para o próximo código = maior + 1).
- Questionário: guardado como **JSON versionado** (`questionario_versoes.definicao`); versão publicada é imutável;
  visitas ficam ligadas à versão usada. São **2 questionários por visita**, preenchidos no mesmo tablet
  (o segundo ainda não foi enviado; suportar qualquer número por visita).
- O cabeçalho de identificação fica **dentro do questionário**; deve vir **pré-preenchido a partir do cadastro da propriedade** (editável).
- Excel de cada visita: gerado **no próprio tablet** (offline) e compartilhado pelo WhatsApp (Web Share API).
  Nome: `AAMMDD_Nomedafazenda_CBAA_iniciais.xlsx` (ex.: `261214_FazendaBoaVista_CB26_dq.xlsx`);
  iniciais = 1ª letra do primeiro nome + 1ª letra do último sobrenome, minúsculas (`perfis.iniciais` ou derivadas).
  Abas: dados da propriedade + uma aba por questionário.
- Planilha geral de propriedades: botão do admin (já existe). Futuro: integração com Excel/SharePoint (Power Automate ou Microsoft Graph).
- Camadas de proteção dos dados: tablet → servidor (backup diário) → Excel por visita → exportação geral.
- Conceito de **"edição"** (ex.: Confina Brasil 2026) deve ligar visitas e questionários, para permitir 2027 etc.
- **Separar sempre** propriedade (cadastro único) · expedição · edição · visita. "Participou da edição X" é derivado das visitas.
- **Contatos** em tabela própria, ligados à propriedade com ordem (1 principal, 2 secundário…); no questionário, caixa "este é o
  melhor contato" promove a pessoa e rebaixa as anteriores (nunca descarta; guarda datas). Responsável pelo relacionamento = funcionário
  da empresa (campo diferente do contato na fazenda). Técnico que sai fica inativo, nunca é apagado.
- **Indicadores**: denominador = propriedades que responderam a pergunta; médias só com valores válidos; distinguir respondentes,
  propriedades com a característica e citações; sempre mostrar o n. Detalhes no documento de visão.
- **Dados pessoais** (planilhas de propriedades/contatos) nunca vão para o repositório; importação por tela de admin, com prévia.
- Tablets Android + Chrome. Offline é requisito central: guardar rascunhos no tablet (IndexedDB), sincronizar ao voltar a internet,
  nunca duplicar dados no reenvio (ids gerados no cliente).

## Estado atual
- Etapa 1 (fundação, login, PWA) ✔
- Etapa antiga 2 (propriedades com localização, planilha geral, usuários com iniciais) ✔ (não confundir com a Etapa 2 da ordem nova, a importação)
- Etapa 3a (modelo de perguntas, tela de preenchimento por seções, questionário Confina 2026 com 85 perguntas, só teste/admin) ✔
- Etapa 3b-1 (editor administrativo: textos, ordem, obrigatórias, alternativas, adicionar/remover perguntas e seções, criar questionário
  do zero ou copiando outro, nova versão, publicar) ✔ — código pronto; **falta o usuário aplicar `0004` e rodar o roteiro de teste**
  (`docs/superpowers/plans/2026-12-15-roteiro-de-teste-3b1.md`).
- SQL aplicado no Supabase: `0001_base.sql`, `0002_iniciais.sql`, `0003_questionarios.sql`.
  `0004_proteger_versoes_publicadas.sql` (impede excluir versão publicada): o usuário informou que já executou (confirmar com `select tgname from pg_trigger where tgname = 'versao_publicada_nao_exclui';`).
  `0005_expedicoes_visitas_contatos.sql` (Etapa 1a: expedições, edições, visitas, contatos com ordem e histórico, responsável pelo
  relacionamento, colunas novas em propriedades): o usuário informou que já executou. Testado em PostgreSQL real com RLS.
  Decisão: **todos os usuários acessam todas as expedições** (sem restrição por expedição).
- Etapa 1a (base do banco, `0005`) ✔ · Etapa 1b (identidade visual Scot, menu novo Início · Propriedades · Expedições · Administração, páginas
  de expedições, questionário ligado a uma expedição) ✔ — código pronto; **falta o usuário rodar o roteiro**
  (`docs/superpowers/plans/2026-12-15-roteiro-de-teste-1b.md`) e conferir o ícone no tablet.
- **Etapa 2 da ordem nova — importação da base histórica** ✔ código pronto (`0006_importacao_historica.sql`, testado em PostgreSQL real; telas
  `administracao/importar-base` e `administracao/visitas-a-confirmar`); **falta o usuário executar o `0006`** (query vazia, uma vez; conferir com
  `select proname from pg_proc where proname in ('importar_lote_historico','situacao_dos_codigos','resolver_visita_a_confirmar');` → 3 linhas)
  e **rodar o roteiro** (`docs/superpowers/plans/2026-12-15-roteiro-de-teste-2.md`). A propriedade de teste que ele criou já foi apagada.
  Decisões: "CB & CC" na planilha = fazendas visitadas pelas duas expedições; anos até 2023 = Confina; 2024+ sem indicação = "a confirmar"
  (o admin resolve na tela); propriedades importadas têm `criado_por` = o admin que importou; importação é idempotente e nunca sobrescreve.
- **Etapa 3 — visitas e coleta (com internet)** ✔ código pronto (`0007_visitas_e_respostas.sql`, testado em PostgreSQL real; área `/campo`); **falta o usuário
  executar o `0007`** (query vazia, uma vez; conferir com `select proname from pg_proc where proname in ('cadastrar_propriedade_de_campo','retomar_visita_historica','edicao_de_campo');`
  → 3 linhas), **marcar o questionário de verdade como "Usar no campo"** (Administração → Questionários) e rodar o roteiro
  (`docs/superpowers/plans/2026-12-16-roteiro-de-teste-3.md`). Decisões: uma **ficha** (`respostas_visita`, JSON) por questionário da visita, com id criado no cliente;
  a visita de campo vai para a edição de **maior ano entre as ativas**; só questionários com `em_campo` aparecem (começam todos desligados); fazenda que a planilha já marca
  como visitada na edição é **retomada** (as fichas ligam à visita histórica, `retomar_visita_historica`), não duplicada; ficha concluída pode ser reaberta pelo técnico enquanto a visita
  está em andamento; técnico lê só as fichas das próprias visitas; o cabeçalho do questionário Confina 2026 vem pré-preenchido pelos ids `id_*`; fazenda nova de campo = fazenda + contato principal numa operação só
  (`cadastrar_propriedade_de_campo`). Próximo: Etapa 4 (offline e sincronização) e, depois, Excel por visita (tablet) e exportação/linha para a planilha de análises (Etapa 6; o usuário vai enviar o cabeçalho da planilha de análises).
- Visão ampliada aprovada em 2026-12-15 (ver `docs/visao-da-plataforma.md`). Base histórica: planilha com 751 propriedades (IDs 1–761,
  próximo código 762); respostas de anos anteriores adiadas.
- Pendente (ordem aprovada, cada etapa validada antes da próxima): ~~1 base nova do banco e menu novo~~ (feita) → ~~2 importação da base histórica~~ (código pronto, falta o usuário rodar `0006` e o roteiro) → ~~3 visitas e coleta~~ (código pronto, falta o usuário rodar `0007` e o roteiro)
  → **4 offline e sincronização** (teste em tablet real, modo avião) → **5 localização (links→coordenadas) e tela inicial com mapa**
  → **6 indicadores, análises e exportações** → **3b-2 editor de tabelas/regras** (quando for preciso criar os questionários do Circuito Cria
  e da Ordenha Brasil) → **publicação em produção** (domínio, Vercel e Supabase pagos, teste de campo) → SharePoint.

## Estrutura do código
- `src/app/login` login; `src/app/(app)/` telas autenticadas (início, `propriedades`, `expedicoes` e `expedicoes/[slug]`, `administracao` (admin; leva a
  `questionarios`, `usuarios`, `importar-base` e `visitas-a-confirmar`), `campo` (área do técnico, fora do menu administrativo)); `src/proxy.ts` protege rotas. `src/app/(app)/cabecalho.tsx` + `menu.tsx` = cabeçalho e menu (item ativo por `src/lib/menu.ts`).
- `src/lib/supabase/{client,server}.ts` acesso ao banco; `src/lib/perfil.ts` perfil logado.
- `src/lib/questionario/` `tipos.ts` (modelo), `logica.ts` (condições, validação, somas), `modelo-confina-2026.ts` (questionário inicial).
- `src/lib/questionario/edicao.ts` (funções puras do editor: ids, criar, mover, remover, dependências de regras, conferir para publicar, renumerar)
  e `repositorio.ts` (gravação no Supabase: criar, copiar, nova versão, salvar rascunho, publicar, excluir).
  Ids novos são `p_/s_/o_` + 8 hex, nunca reutilizados nem alterados; ids de alternativa são únicos só dentro da pergunta.
- `src/components/questionario/` `controles.tsx` (campos para tablet) e `preenchimento.tsx` (seções, conferência).
- `src/lib/expedicoes.ts` (`slugDeNome`, `marcaDaExpedicao`: logo por slug; expedição sem registro → visual neutro Scot e sem logo, nunca quebra),
  `src/lib/cores.ts` (`contraste`), `src/components/expedicoes.tsx` (`CartaoExpedicao`, `FaixaExpedicao`, `AtalhoEmBreve`), logos em `public/marcas/`.
- `src/lib/importacao/` importação da base histórica, em funções puras testadas com **dados inventados** (nunca com a planilha real): `normalizar.ts`
  (textos, números, atividades, telefones/e-mails), `planilha.ts` (lê o `.xlsx` no navegador com exceljs, colunas pelo nome), `montar.ts` (regras de
  visitas/contatos por linha), `previa.ts` (prévia, conflitos, lotes), `repositorio.ts` (chamadas `rpc` em lotes de 50). A gravação é só pelas funções
  `security definer` do `0006` (exigem `eh_admin()`); a linha da planilha fica inteira em `importacao_linhas` (só leitura).
- Teste do SQL do `0006`: PostgreSQL local em `.superpowers/pg` (ignorado pelo git); dados pessoais reais **nunca** entram em testes, docs ou commits.
- `src/lib/campo/` regras do campo em funções puras testadas com dados inventados: `regras.ts` (edição de campo, itens da visita, situação da fazenda na edição), `fazendaNova.ts`
  (validação e duplicatas), `cabecalho.ts` (pré-preenchimento do cabeçalho do questionário), `salvamento.ts` (salvador que nunca diz "salvo" se falhou), `repositorio.ts` (acesso ao banco).
  Telas em `src/app/(campo)/campo/` (layout próprio e leve; `[slug]` escolhe a fazenda, `visita/[id]` e `visita/[id]/[versaoId]` preenchem). `Preenchimento` tem modo teste (admin) e modo gravando (`gravacao`).
- Datas de calendário (coluna `date`): `dataBrDeDia`/`hojeBr` em `src/lib/datas.ts` (nunca `dataBr` num "AAAA-MM-DD", que volta um dia por causa do fuso).
- `src/components/campo.ts` (`CAMPO`, visual de campo compartilhado) e `src/components/confirmacao.tsx` (janela de confirmação).
- `src/app/(app)/questionarios/[versaoId]/editar/` editor (admin; versão publicada redireciona para `/testar`).
- `testes/` testes de lógica: `npm run testar`. Rode antes de enviar mudanças. Use também `npm run lint` e `npm run build`.

## Convenções
- Nomes de domínio em português (`propriedades`, `perfis`, `questionario_versoes`). Textos da interface em português.
- Telas para tablet: alvos de toque grandes (`min-h-14`), texto grande, alto contraste. Valores visuais em `src/app/globals.css` (`@theme`).
- **Cores e contraste** (testado por `testes/tema.mts`, que lê o próprio `globals.css`): `brand-*` = tons da Scot (preto/ouro); cada expedição tem cor
  só no CSS (`[data-expedicao="slug"]` → `exp-forte|exp-suave|exp-destaque`; nunca hex em `.tsx`). **Ouro, bege e rosa nunca são cor de texto sobre
  fundo claro** (contraste 1,7–2,6:1); cor forte como texto/botão ≥ 4,5:1 contra branco; bordas/foco ≥ 3:1. Logos sempre sobre fundo branco.
  Expedição nova: acrescentar slug em `src/lib/expedicoes.ts` (logo) e um bloco no CSS (cores) — sem isso ela usa o visual neutro.
- Classe de campo compartilhada: `CAMPO` em `src/components/campo.ts`. `login-form.tsx` e a busca de `propriedades/lista.tsx` mantêm variantes próprias.
- Mudou o banco? Novo arquivo em `supabase/migrations/`, nunca editar os já executados.
- Segurança vem das regras RLS do banco; toda tabela nova precisa de RLS e `grant` explícito.
