# Roteiro de teste — Etapa 2 (importação da base histórica)

Este roteiro é para **você** fazer. Eu testei o SQL em um PostgreSQL de verdade e as telas com dados inventados, mas só você tem a planilha real
e o seu Supabase. **Faça com calma e na ordem.** Anote qualquer coisa diferente do descrito e me conte.
Entre sempre com um usuário **admin** (exceto na parte G).

## A. Executar o SQL (uma vez)
1. No Supabase, abra **SQL Editor** → **New query** (uma query vazia).
2. Abra o arquivo `supabase/migrations/0006_importacao_historica.sql` (no GitHub, na `main` ou na branch indicada), copie **todo** o conteúdo,
   cole e clique em **Run**. Deve terminar com “Success”.
3. Em outra query vazia, rode:
   `select proname from pg_proc where proname in ('importar_lote_historico','situacao_dos_codigos','resolver_visita_a_confirmar');`
   Devem aparecer **3 linhas**. Se não aparecerem, me avise antes de seguir.

## B. Backup
1. Entre em **Propriedades** e clique em **Baixar planilha geral (Excel)**. Guarde o arquivo (é o seu backup antes de importar).

## C. Prévia (nada é gravado)
1. **Administração → Importar base histórica**.
2. Escolha a planilha `250930_Base_IDs_Propriedades_def.xlsx` e clique em **Ler planilha**.
3. Confira: **751** propriedades na planilha; **Em conflito = 0**. Se aparecer conflito, a tela lista o código e o nome: apague essa propriedade
   em Supabase → Table Editor → propriedades e leia a planilha de novo.
4. Veja a tabela de visitas por expedição e ano, abra **Visitas a confirmar** (≈ 29 visitas, de cerca de 24 fazendas) e **Avisos** (propriedade sem nome, marcas estranhas, etc.).
5. Teste um arquivo errado (por exemplo um `.pdf` ou uma planilha sem a coluna “Bairro”): a tela deve recusar com uma mensagem clara e **não gravar nada**.

## D. Importar
1. Com a planilha certa, clique em **Importar agora** e espere a barra chegar ao fim (não feche a aba).
2. No relatório: **751 propriedades criadas**; “O próximo código novo será **762**”.
3. Em **Propriedades**, confira: códigos de 1 a 761, **sem** 689 a 698. Abra uma fazenda que você conhece e confira nome, contato, telefone e cidade.

## E. Repetir é seguro
1. Volte a **Importar base histórica**, leia a mesma planilha de novo: a prévia deve dizer **751 já existem**, **0 a criar**, e o botão **Importar agora**
   fica desabilitado. Nada duplicou (confira que **Propriedades** continua com 751).

## F. Visitas a confirmar
1. **Administração → Visitas a confirmar**: devem aparecer ≈ 29 pendências (visitas de cerca de 24 fazendas).
2. Resolva duas: uma como **Confina Brasil** e uma como **Ambas**. Elas somem da lista.
3. Abra **Expedições → Confina Brasil** (e **Circuito Cria**): o número de visitas registradas aumentou.

## G. Técnico
1. Entre com um **técnico**. Em **Administração**, **Importar base histórica** e **Visitas a confirmar** (digitando o endereço): ele deve ser levado
   de volta ao início. Ele continua vendo e criando propriedades normalmente.

## Se algo der errado no meio da importação
Não entre em pânico: cada lote de 50 é gravado por inteiro ou nada. A tela diz em qual lote parou e tem o botão **Tentar de novo**; repetir não duplica.
