# Roteiro de teste — Etapa 3b-1 (editor de questionários)

Este roteiro é para **você** fazer, com calma, depois que o código novo estiver publicado na Vercel.
Eu não consegui testar contra o seu Supabase de verdade (não tenho acesso a ele), então este roteiro é a prova final.
Anote qualquer coisa que não aconteça como descrito e me conte.

> Entre com um usuário **admin**. O editor não abre para técnicos.

## Parte A — Proteção no banco (SQL `0004`)

1. Supabase → **SQL Editor** → **New query** (uma consulta vazia).
2. Abra o arquivo `supabase/migrations/0004_proteger_versoes_publicadas.sql` no GitHub, copie **tudo** e cole.
3. Clique **Run**. Deve aparecer "Success. No rows returned". Rode **uma vez só**.
4. Teste de segurança (não apaga nada, porque termina em `rollback`). Em outra consulta vazia, cole e rode:

```sql
begin;
delete from public.questionario_versoes where publicada;
rollback;
```

**Esperado:** erro `Versao publicada nao pode ser excluida.` (ou `DELETE 0`, se ainda não houver versão publicada). Nenhum dado some.

## Parte B — Criar um questionário do zero

1. Menu **Questionários**. No bloco **Novo questionário**, escreva o nome `Teste do editor`, deixe **Em branco** e clique **Criar e abrir o editor**.
2. **Esperado:** abre o editor com uma seção vazia e a barra de cima (Salvar, Testar, Renumerar, Publicar, Voltar) com "Tudo salvo".
3. Mude o título da seção. **Esperado:** aparece "Alterações não salvas". Clique **Salvar**: volta para "Tudo salvo".
4. **Adicionar pergunta**: escolha "Escolha uma opção" e adicione. Abra a pergunta (clique nela), escreva o enunciado e crie 3 alternativas: A, B, C.
5. Adicione também uma pergunta "Texto curto" e uma "Número". Marque uma como **Resposta obrigatória**.
6. Clique **Salvar**, recarregue a página (F5). **Esperado:** tudo continua igual.

## Parte C — Os códigos internos das alternativas não mudam

1. No editor, com a pergunta de alternativas A, B, C, clique **Salvar** e depois **Testar**.
2. Na tela de teste, clique em **Ver respostas em formato técnico** e responda a pergunta escolhendo **B**. Anote o código que aparece (algo como `o2`).
3. Volte ao editor (**Voltar ao editor**). Suba a alternativa **C** para o topo (↑), mude o texto de **B** para `B (novo texto)`, salve e teste de novo.
4. Escolha `B (novo texto)` e confira o formato técnico. **Esperado:** o código de B é **o mesmo** de antes (`o2`), mesmo tendo mudado de lugar e de texto.

5. Teste do botão Voltar do navegador: no editor, mude o enunciado de uma pergunta, clique **Testar**, e na tela de teste use o botão **Voltar do navegador** (ou do Android). **Esperado:** o editor reabre **com a sua mudança** (não com o texto antigo).

## Parte D — Nova versão do Confina Brasil 2026 e aviso de regras

1. Em **Questionários**, no Confina Brasil 2026, clique **Criar nova versão**. **Esperado:** nasce a "Versão 2 · rascunho" (a Versão 1 publicada continua intacta).
2. Clique **Editar** no rascunho. Procure a pergunta **4.10** (seção de nutrição/coprodutos) e abra-a.
3. Clique **Remover** na pergunta 4.10. **Esperado:** janela de confirmação avisando que **4.10.1, 4.10.2 e 4.10.3** usam essa pergunta em uma regra "mostrar só se...", e que, se continuar, elas passarão a aparecer sempre.
4. Clique **Cancelar** (ou aperte Esc). **Esperado:** nada é removido.
5. Faça o mesmo ao remover uma **alternativa** de 4.10: o aviso também deve aparecer.

## Parte E — Publicar

1. No rascunho "Teste do editor", deixe uma pergunta **sem enunciado** e clique **Publicar**.
   **Esperado:** o sistema **não publica** e mostra o que está errado (por exemplo, "pergunta sem enunciado").
2. Corrija, clique **Publicar** de novo e confirme na janela. **Esperado:** volta à lista; a versão aparece como **publicada** com data.
3. **Esperado:** a versão publicada **não tem** botão de excluir e **não tem** botão Editar — só **Ver e testar** e **Criar nova versão**.
4. Tente abrir o endereço `/questionarios/<id>/editar` de uma versão publicada. **Esperado:** é levado à tela de teste (leitura).

## Parte F — Copiar outro questionário

1. Em **Novo questionário**, escreva `Cópia do Confina`, marque **Copiar as perguntas de outro questionário**, escolha o Confina Brasil 2026 e crie.
2. **Esperado:** abre o editor com as 85 perguntas já preenchidas, como rascunho. O original não muda.
3. Em **Questionários**, use **Excluir questionário** nesse questionário de cópia (se ainda não tiver versão publicada). **Esperado:** pede confirmação e depois some. O Confina Brasil 2026 continua lá.

## Limitações conhecidas (não são defeitos)

- Se você clicar num item do **menu de cima** com alterações não salvas, o sistema **não avisa** (só avisa ao fechar a aba e nos botões do editor). Salve antes de sair.
- Tabelas, escalas, grupos de campos e regras "mostrar só se..." ainda **não** são editáveis: aparece um aviso e o conteúdo interno fica intacto. Isso é a próxima fatia (3b-2).
- O tipo de uma pergunta não muda depois de criada: remova e crie outra.
- O que vem antes de " – " no título da seção é o nome da aba no tablet.
