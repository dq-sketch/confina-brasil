# Roteiro de teste — Etapa 1b (identidade Scot, menu e expedições)

Este roteiro é para **você** fazer, depois que o código novo estiver publicado na Vercel (precisa chegar à `main`).
Eu testei as telas com dados de exemplo, não com o seu Supabase de verdade; este roteiro é a prova final.
Anote tudo que não acontecer como descrito e me conte. Não precisa rodar nenhum SQL novo (o `0005` você já executou).

## Como entrar
Use um usuário **admin** para tudo. Na parte E, entre também com um **técnico**.

## A. Visual e login
1. Abra o sistema sem estar logado: aparece o logo da **Scot Consultoria**, o título **Scot Expedições** e o fundo bege claro. Entre.
2. O cabeçalho é branco, com o símbolo da Scot, o nome **Scot Expedições** e o menu **Início · Propriedades · Expedições · Administração**.
   O item da página em que você está tem uma **linha dourada** embaixo e fica em negrito.

## B. Início
1. A tela mostra os cartões **Propriedades**, **Expedições** e **Administração** (esta só para admin), cada um com uma linha dourada no topo.
2. Clique em cada cartão: abre a página certa.

## C. Expedições
1. **Expedições**: três cartões — **Confina Brasil** (verde), **Circuito Cria** (cinza-escuro), **Ordenha Brasil** (roxo), cada um com seu logo
   e o resumo das edições (ex.: “7 edições · desde 2020”).
2. Abra cada uma: faixa com o logo e a cor da expedição, as edições (anos), “Visitas registradas”, os questionários ligados e atalhos “Em breve”
   (sem clique, é normal).
3. Digite na barra do navegador um endereço que não existe, como `/expedicoes/xyz`: deve aparecer a página “não encontrada”, nunca uma tela de erro.

## D. Administração e questionários
1. **Administração**: cartões **Questionários** e **Usuários**. Ao abrir um deles (ou o editor de um questionário), o menu continua mostrando
   **Administração** acesa.
2. Em **Questionários**, o formulário “Novo questionário” tem o campo **Expedição**. Crie um questionário escolhendo **Circuito Cria**: no
   cartão da lista aparece o selo **Circuito Cria**.
3. O questionário Confina que já existia deve aparecer com o selo **Confina Brasil** (o `0005` ligou os existentes à Confina).
   Um questionário sem expedição mostraria “Sem expedição”.

## E. Técnico
1. Entre com um técnico: o menu **não** tem Administração, e abrir `/administracao`, `/questionarios` ou `/usuarios` volta para o Início.
2. Ele consegue ver Propriedades e Expedições normalmente.

## F. Tablet
1. No tablet, abra o sistema no Chrome e use **Adicionar à tela inicial**. O ícone deve ser o **símbolo da Scot em fundo claro**
   e o nome **Scot Expedições**. (Se ainda aparecer o ícone antigo, apague o atalho antigo e adicione de novo.)
2. Em pé e deitado, o cabeçalho cabe sem cortar nada e os botões são fáceis de tocar.

Se algo falhar, me diga o número do passo (ex.: “D2”) e o que apareceu.
