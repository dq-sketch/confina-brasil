@AGENTS.md

# Confina Brasil — contexto do projeto (leia antes de qualquer tarefa)

## Quem é o usuário e como trabalhar com ele
- Não é programador. Responda sempre em **português do Brasil**, em linguagem simples.
- Conduza **passo a passo**, explicando o que está fazendo e o que ele precisa fazer.
- Desenvolvimento **por etapas, validando cada uma** antes de avançar. Não gere tudo de uma vez.
- Custo não é o fator principal, desde que justificado. Os dados das propriedades são **insubstituíveis**.
- Mudanças no banco são feitas por ele, colando SQL no *SQL Editor* do Supabase. Entregue o SQL
  como arquivo novo em `supabase/migrations/` e explique como executar (uma vez, em query vazia).

## O que é a plataforma
Plataforma web interna (PWA) para técnicos da expedição **Confina Brasil** coletarem dados em
visitas a propriedades rurais, em **tablets Android**, **sem depender de internet**. Também é
usada em computador pelo escritório. Futuramente deve virar um **hub do Confina Brasil**
(relatórios, painéis, áreas por perfil, outras edições), então a arquitetura precisa crescer.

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
- Tablets Android + Chrome. Offline é requisito central: guardar rascunhos no tablet (IndexedDB), sincronizar ao voltar a internet,
  nunca duplicar dados no reenvio (ids gerados no cliente).

## Estado atual
- Etapa 1 (fundação, login, PWA) ✔
- Etapa 2 (propriedades com localização, planilha geral, usuários com iniciais) ✔
- Etapa 3a (modelo de perguntas, tela de preenchimento por seções, questionário Confina 2026 com 85 perguntas, só teste/admin) ✔
- Etapa 3b-1 (editor administrativo: textos, ordem, obrigatórias, alternativas, adicionar/remover perguntas e seções, criar questionário
  do zero ou copiando outro, nova versão, publicar) ✔ — código pronto; **falta o usuário aplicar `0004` e rodar o roteiro de teste**
  (`docs/superpowers/plans/2026-12-15-roteiro-de-teste-3b1.md`).
- SQL aplicado no Supabase: `0001_base.sql`, `0002_iniciais.sql`, `0003_questionarios.sql`.
  **A aplicar:** `0004_proteger_versoes_publicadas.sql` (impede excluir versão publicada).
- Pendente (ordem recomendada): **3b-2 editor de tabelas, escalas, campos, blocos e regras "mostrar só se..."** →
  **4 visitas offline + sincronização + Excel/WhatsApp**
  → 5 consulta geral e exportação completa → importação das ~700 propriedades → 6 publicação com domínio próprio e teste de campo
  (tablets reais, modo avião) → pagos (Vercel/Supabase) → integração SharePoint.

## Estrutura do código
- `src/app/login` login; `src/app/(app)/` telas autenticadas (início, `propriedades`, `usuarios`, `questionarios`); `src/proxy.ts` protege rotas.
- `src/lib/supabase/{client,server}.ts` acesso ao banco; `src/lib/perfil.ts` perfil logado.
- `src/lib/questionario/` `tipos.ts` (modelo), `logica.ts` (condições, validação, somas), `modelo-confina-2026.ts` (questionário inicial).
- `src/lib/questionario/edicao.ts` (funções puras do editor: ids, criar, mover, remover, dependências de regras, conferir para publicar, renumerar)
  e `repositorio.ts` (gravação no Supabase: criar, copiar, nova versão, salvar rascunho, publicar, excluir).
  Ids novos são `p_/s_/o_` + 8 hex, nunca reutilizados nem alterados; ids de alternativa são únicos só dentro da pergunta.
- `src/components/questionario/` `controles.tsx` (campos para tablet) e `preenchimento.tsx` (seções, conferência).
- `src/components/campo.ts` (`CAMPO`, visual de campo compartilhado) e `src/components/confirmacao.tsx` (janela de confirmação).
- `src/app/(app)/questionarios/[versaoId]/editar/` editor (admin; versão publicada redireciona para `/testar`).
- `testes/` testes de lógica: `npm run testar`. Rode antes de enviar mudanças. Use também `npm run lint` e `npm run build`.

## Convenções
- Nomes de domínio em português (`propriedades`, `perfis`, `questionario_versoes`). Textos da interface em português.
- Telas para tablet: alvos de toque grandes (`min-h-14`), texto grande, alto contraste. Valores visuais em `src/app/globals.css` (`@theme`).
- Classe de campo compartilhada: `CAMPO` em `src/components/campo.ts`. `login-form.tsx` e a busca de `propriedades/lista.tsx` mantêm variantes próprias.
- Mudou o banco? Novo arquivo em `supabase/migrations/`, nunca editar os já executados.
- Segurança vem das regras RLS do banco; toda tabela nova precisa de RLS e `grant` explícito.
