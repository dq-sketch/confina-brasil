# Roteiro de teste — Etapa 3 (visitas e coleta)

Este roteiro é para **você** fazer. Eu testei o SQL em um PostgreSQL de verdade e as telas com dados inventados, mas só você tem o seu Supabase e a sua planilha.
**Faça com calma e na ordem.** Anote tudo que não acontecer como descrito e me conte. Esta etapa ainda **exige internet** (o modo offline é a Etapa 4).

## A. Executar o SQL (uma vez)
1. No Supabase, **SQL Editor → New query** (vazia). Abra `supabase/migrations/0007_visitas_e_respostas.sql`, copie **todo** o conteúdo, cole e clique em **Run** (deve terminar com “Success”).
   Se você rodar duas vezes, a segunda dá erro de “já existe”: é normal, a primeira valeu.
2. Em outra query vazia, confirme:
   `select proname from pg_proc where proname in ('cadastrar_propriedade_de_campo','retomar_visita_historica','edicao_de_campo');` → **3 linhas**
   e `select to_regclass('public.respostas_visita');` → mostra `respostas_visita`.

## B. Escolher o questionário que vai para o campo (admin)
1. **Administração → Questionários**: cada cartão tem o interruptor **Usar no campo**, todos desligados.
2. Ligue **só** o questionário de verdade (Confina Brasil 2026). Cópias de teste ficam desligadas.

## C. Fazenda nova (como técnico)
1. Menu **Coletar** (ou o cartão “Coletar visita” no Início): aparece a **Confina Brasil** (só aparece a expedição que tem questionário ligado).
2. Toque na expedição → **Fazenda nova**: preencha nome, cidade, UF, nome e celular do contato. Teste também deixar o nome vazio (mensagem clara) e digitar o nome de uma fazenda que já existe (aviso “Já existe uma fazenda parecida”).
3. **Cadastrar e iniciar visita**: abre a visita com a lista de questionários. Em **Propriedades**, a fazenda nova aparece com um código novo (**762** se for a primeira).

## D. Fazenda já visitada em 2026 (retomar)
1. **Coletar → Confina Brasil**, busque uma fazenda que a planilha marca como visitada em 2026. Deve aparecer: “Esta fazenda já consta como visitada em Confina Brasil 2026 (planilha)”.
2. **Preencher os questionários desta visita**: abre a mesma visita (não cria outra). Na página da fazenda, em **Visitas**, continua **uma** visita de 2026.

## E. Preencher e salvar
1. Abra o questionário: o cabeçalho (nome, cidade, UF, telefone, e-mail, fazenda, entrevistador, data) já vem preenchido. Digite uma resposta: aparece **Salvo** depois de alguns segundos.
2. Tire a internet (Wi-Fi) e digite mais: aparece **“Não foi possível salvar. Verifique a conexão. Suas respostas continuam na tela.”**. Volte a internet: ele salva sozinho e volta a **Salvo** (ou toque em **Próxima seção**).
3. Com a internet desligada e respostas não salvas, tente sair de **todos** os jeitos: botão **← Voltar à visita**, gesto/botão **Voltar** do tablet, os links **Campo** e **Voltar ao sistema** e o botão **Sair**. Em todos, o sistema pergunta antes se quer sair sem salvar.
4. Preencha tudo que é obrigatório e toque em **Concluir questionário**; depois **Reabrir para corrigir** (pede confirmação) e conclua de novo.
5. Em **Voltar à visita**, com todos os questionários concluídos, **Concluir visita** fica ativo. Conclua: depois disso não dá para alterar.

## F. Outro técnico e admin
1. Entre com **outro técnico**: ele não consegue abrir a visita nem a ficha do primeiro (página “não encontrada”) e, na mesma fazenda, vê “Esta visita já está sendo preenchida por outro técnico” (o nome do outro técnico só aparece para o administrador).
2. Como **admin**: consegue abrir a ficha de uma visita já concluída e corrigi-la (toque em **Reabrir para corrigir**); o técnico, não.

## Antes de publicar
**Execute o SQL (parte A) antes de fazer o merge no GitHub.** A Vercel publica o código assim que o merge é feito, e a tela Administração → Questionários mostra erro até o `0007` estar no Supabase.

## Se algo der errado
Cada gravação é segura para repetir: tocar de novo não cria outra visita, outra ficha nem outra fazenda. Se uma tela mostrar erro de “SQL 0007”, o passo A não foi feito.
