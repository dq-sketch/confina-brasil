# Etapa 1b — menu novo, páginas de expedições e identidade visual (desenho)

Referência: `docs/visao-da-plataforma.md` (seções 3, 4 e 9). Banco da Etapa 1a (`0005`) já executado pelo usuário.
Aprovado pelo usuário em 2026-12-15 (prévia visual `paleta`/`telas` + "Sim, pode seguir").

## Intenção
A plataforma passa a se chamar **Scot Expedições** e a ter a identidade da Scot, com a cor e a logo de cada expedição dentro da sua
área. O menu reflete o conceito novo (Início · Propriedades · Expedições · Administração) e cada expedição ganha sua página.

## Objetivos
- Trocar o visual de **todas** as telas de uma vez, mudando só os valores do tema (`@theme` em `globals.css`).
- Cabeçalho branco com logo/nome, menu com item ativo marcado por linha ouro; "Administração" só para admin.
- Páginas `/expedicoes` (lista com logo, nº de edições e ano inicial) e `/expedicoes/[slug]` (faixa na cor da expedição, edições,
  questionários da expedição, atalhos "em breve").
- Página `/administracao` (atalhos para Questionários e Usuários, que mantêm suas URLs).
- Criação/cópia de questionário passa a pedir a **expedição**; a lista de questionários mostra a expedição.
- Login com a logo da Scot; ícone do tablet com o símbolo da Scot; nome e cores no manifesto.

## Fora do escopo (anti-objetivos)
- Mapa, indicadores, visitas, coleta, offline (etapas seguintes). Nenhum link para tela inexistente: atalhos futuros aparecem como "Em breve", sem clique.
- Nenhuma mudança de banco (sem SQL novo). Cor e logo das expedições vivem no código (registro por slug); expedição nova sem registro
  usa o visual neutro da Scot e mostra só o nome.
- Painel para o admin enviar logos/cores: não agora.

## Decisões de visual (medidas nas logos; contraste calculado)
- Base Scot: preto `#10110e` (botões principais, texto), cinza `#4d4945`, ouro `#efb663` (destaque: linha do menu ativo, faixa no topo
  dos cartões), azul `#2f7e9b` (links/avisos). Ouro escuro `#b87a1d` para bordas de foco/hover (precisa de 3:1 contra branco).
- Expedições: Confina verde `#1f4836` + dourado `#d39136`; Circuito Cria carvão `#333333` + bege `#cfc1aa`; Ordenha roxo `#4a2679` + rosa `#f2a7a8`.
- **Regra de acessibilidade:** ouro, bege e rosa nunca são cor de texto sobre fundo claro (contraste 1,7–2,6:1); servem de faixa, linha, selo ou fundo,
  com texto escuro por cima. Texto/botão com cor forte da expedição precisa de ≥ 4,5:1 contra branco (testado automaticamente).
- Logos sempre sobre fundo branco (as logos foram feitas assim; o bege do Circuito Cria some sobre fundo bege).
- O símbolo da Scot enviado traz o texto em branco (para fundo escuro): usar só a figura do vaqueiro.

## Como as expedições são identificadas
Registro no código, por **slug** derivado do nome (`Confina Brasil` → `confina-brasil`), com rótulo, logo e cores. A URL usa o slug.
Cores chegam às telas por variáveis CSS (`--exp-forte`, `--exp-suave`, `--exp-destaque`) definidas num contêiner `data-expedicao="…"`.

## Abordagens consideradas
1. **Remapear os tokens existentes (`brand-*`) para a paleta Scot** (escolhida): 112 usos mudam de visual sem editar tela por tela; custo: o nome
   "brand" passa a significar Scot e o antigo verde some. Papéis hoje: 700 = botão/ênfase, 800 = hover, 600 = foco/borda, 50/100 = fundo suave.
2. Criar tokens novos (`scot-*`) e trocar tela por tela: nomes mais claros, mas 112 edições e risco de esquecer telas.
3. Tema por usuário/expedição trocando tudo: excesso para o que se pediu.

## Verificação
- Testes automáticos: registro de expedições (slug, fallback) e contraste das cores (lidas do próprio `globals.css`).
- Navegador (Playwright) com páginas provisórias: login, início, expedições, expedição, administração, lista de questionários, em computador e tablet.
- O banco real do usuário não é acessível daqui: o roteiro de teste do usuário cobre as páginas com dados.
