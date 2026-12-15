# Etapa 3b-1 — Editor administrativo de questionários (fatia 1)

Data: 2026-12-15 · Status: aguardando aprovação do usuário (não técnico, responde em português)

## Intenção e porquê

A plataforma nasce para o Confina Brasil e depois receberá outras expedições. O admin precisa
**alterar perguntas quando quiser, de forma fácil e intuitiva**, sem depender de programador.
O questionário carregado (Confina 2026) é provisório. Cada visita terá **2 questionários**
e o segundo ainda não existe, então o editor também precisa **criar um questionário do zero
ou duplicar outro e adaptar**.

Hoje o admin só consegue "Abrir para teste". Qualquer mudança exige mexer no código
(`src/lib/questionario/modelo-confina-2026.ts`).

## Objetivos (fatia 1)

1. Criar questionário do zero; duplicar um questionário existente (vira outro questionário, versão 1 em rascunho).
2. Criar **nova versão em rascunho** a partir da última versão de um questionário.
3. Editar o rascunho: seções (título, descrição, ordem, adicionar, remover) e perguntas
   (enunciado, ajuda, número exibido, obrigatória, ordem, adicionar, remover) e alternativas
   (texto, excludente, "pede texto", ordem, adicionar, remover).
4. Testar o rascunho (tela de teste que já existe) e **publicar**.
5. Renomear questionário; excluir rascunho; excluir questionário que nunca foi publicado.
6. SQL pequeno: **proibir exclusão de versão publicada**.

## Fora do escopo (fatia 2 ou depois)

- Editar o interior de **tabela**, **escala**, **campos**, **bloco** e as regras **"mostrar só se..."**.
  Na fatia 1 uma pergunta desses tipos aparece na lista e pode ter enunciado, ajuda e obrigatória
  alterados, ser reordenada e removida, mas não ter a estrutura interna editada nem ser criada.
- Mover pergunta entre seções; duplicar pergunta; arrastar-e-soltar (só botões ↑ ↓).
- Ligar questionário a "edição/expedição" (vem na Etapa 4, com as visitas).
- Arquivar (`ativo`), histórico/diferenças entre versões, edição simultânea por duas pessoas.
- Funcionar offline: o editor é do admin, no computador do escritório, com internet.

Anti-objetivo: qualquer caminho que **altere ou apague uma versão publicada**, ou que faça uma
resposta já coletada passar a significar outra coisa.

## Restrições

- Next.js 16 (App Router) — ler `node_modules/next/dist/docs/` antes de codar. React 19, Tailwind 4, Supabase (RLS).
- Questionário é JSON em `questionario_versoes.definicao`; modelo em `src/lib/questionario/tipos.ts`. Versão publicada é imutável (trigger já existe, bloqueia UPDATE).
- Admin-only (RLS já exige `eh_admin()` para escrever). Textos em português; alvos de toque grandes (`min-h-12`/`min-h-14`), padrões visuais já usados em `questionarios/page.tsx`.
- Banco só muda por arquivo novo em `supabase/migrations/` (usuário cola no SQL Editor). Não editar os antigos.
- Respostas são guardadas por **id da pergunta** (`respostas[p.id]`) e, dentro de cada resposta, por **id da alternativa**.

## Abordagens consideradas (para *como* construir — escolha minha, usuário trata de resultados)

- **A. Formulário visual, rascunho inteiro no navegador, botão "Salvar" grava o JSON.** *(escolhida)*
  Simples, permite desfazer ao sair sem salvar, regras de integridade rodam sobre o questionário inteiro de uma vez.
  Custo: se o navegador fechar sem salvar, perde-se o que não foi salvo (mitigado com aviso ao sair e botão Salvar sempre visível).
- B. Gravar no banco a cada campo editado. Nunca perde trabalho, mas cada clique vira uma ida ao servidor, regras de integridade ficam espalhadas, e há estados intermediários inválidos gravados.
- C. Caixa de texto com o JSON. Menor esforço, mas inaceitável: um erro de digitação quebra o questionário e o usuário não é programador.

A divisão em duas fatias foi **escolhida pelo usuário**.

## Decisões do usuário (como ele disse)

- Duas fatias; a fatia 1 cobre textos, ordem, obrigatórias, alternativas, adicionar/remover perguntas e criar/duplicar questionário.
- Reordenar/adicionar/remover alternativas **nunca muda o código interno das existentes** (regras e respostas dependem dele).
- Excluir uma pergunta usada em regra de outra **deve avisar**.
- SQL pequeno que impeça excluir versões publicadas.

## Decisões minhas (a confirmar na leitura)

1. **Códigos internos.** Pergunta, seção e alternativa novas recebem id aleatório curto com prefixo
   (`p_8f3a21c4`, `s_…`, `o_…`). **Escopo de unicidade (conferido no Confina 2026):** ids de seções e de
   perguntas (inclusive sub-perguntas de bloco) são únicos no questionário inteiro; ids de alternativas
   (`o1`, `o2`…) **repetem entre perguntas** e só precisam ser únicos dentro da própria pergunta (idem
   campos, linhas e colunas). Uma alternativa só é identificada pelo par (id da pergunta, id da alternativa),
   que é exatamente o que as regras `exibirSe` guardam (`{pergunta, valor}`). Nunca derivado de texto ou
   posição e **nunca reaproveitado** dentro da pergunta (apagar a alternativa `o3` e criar outra não gera `o3` de novo).
   Editar texto, número exibido ou ordem não altera id. Duplicar mantém os ids (outro questionário/versão, sem conflito).
2. **Tipo da pergunta é travado** depois de criada (mudar de "escolha única" para "texto" corromperia o formato das respostas antigas). Para outro tipo: remover e criar nova.
3. **Aviso ao excluir.** Excluir pergunta, seção ou alternativa referenciada por `exibirSe` de outra pergunta mostra: "Estas perguntas usam esta em uma regra: …". Se o usuário confirmar, **a regra dessas perguntas é removida** (elas passam a aparecer sempre). Motivo: regra apontando para algo que não existe esconde a pergunta para sempre; e na fatia 1 não dá para editar regras, então bloquear a exclusão deixaria o usuário sem saída. Exclusão de seção/bloco considera todas as perguntas dentro dela.
4. **Conferência antes de publicar** (impede publicar): questionário sem pergunta; enunciado ou título de seção vazio; escolha/ranking com menos de 2 alternativas ou alternativa sem texto; regra apontando para pergunta/alternativa inexistente (conferindo o par pergunta+alternativa); ids repetidos **dentro do seu escopo** (ver 1). Ao publicar: confirmação "depois de publicada não pode ser alterada nem excluída".
5. **Uma versão rascunho por questionário** de cada vez (regra na tela; não vira regra de banco). Número da nova versão = maior número + 1.
6. **Duplicar questionário** copia a **última versão publicada** (se não houver, a mais recente).
7. **Número exibido** (`numero`, ex.: "2.9") é texto livre e opcional, separado do id. Botão "Renumerar" (com confirmação) refaz como seção.pergunta (1.1, 1.2, 2.1…) para quem monta do zero ou reordena muito.
8. **Salvar manual** + aviso ao sair com mudanças + botão **Testar** que salva e abre a tela de teste existente (`/questionarios/[versaoId]/testar`).
9. **Dica no editor:** mudar o *sentido* de uma alternativa de versão já usada mistura respostas antigas e novas; nesse caso, remover e criar outra.
10. Tipos criáveis na fatia 1: texto, texto longo, data, telefone, e-mail, UF, sim/não, número, percentual, moeda, ano (com unidade), escolha única, múltipla escolha, ranking (alternativas, posições, com percentual).
11. Centralizar as classes de campo repetidas (`CAMPO`, hoje em `controles.tsx`, `propriedades/formulario.tsx`, `usuarios/linha-usuario.tsx`) — já planejado no CLAUDE.md para a 3b.
12. Lógica de edição em funções puras (`src/lib/questionario/edicao.ts`) com testes em `testes/` (`npm run testar`), escritas antes da tela: gerar id, mover, remover com dependentes, achar referências, validar para publicar, renumerar, duplicar.

## Telas

- **/questionarios** (existente, ampliada): botões *Novo questionário* e *Duplicar*; por versão: rascunho → *Editar*, *Testar*, *Excluir rascunho*; publicada → *Ver/Testar* e *Criar nova versão* (se não há rascunho). Publicada nunca mostra botão de excluir.
- **/questionarios/[versaoId]/editar** (nova): barra fixa com estado ("Salvo"/"Alterações não salvas"), *Salvar*, *Testar*, *Publicar*, *Renumerar*. Abaixo, seções em sanfona; dentro, perguntas em cartões (número · enunciado · tipo · obrigatória) que abrem para edição, com ↑ ↓ e *Remover*; no fim, *Adicionar pergunta* (escolhe o tipo) e *Adicionar seção*. Versão publicada abre somente leitura.

## SQL (arquivo `supabase/migrations/0004_proteger_versoes_publicadas.sql`)

Gatilho `BEFORE DELETE` em `questionario_versoes` que levanta erro se `old.publicada`. Como a exclusão em
cascata também dispara o gatilho, apagar um questionário com versão publicada também fica proibido.
Rascunhos continuam podendo ser excluídos. Executado uma vez, em query vazia.
Consequência: a versão 1 de teste do Confina 2026, **já publicada**, nunca mais poderá ser excluída (só
substituída por uma versão 2). **Pergunta aberta ao usuário** (se quiser apagá-la, isso precisa acontecer
antes de executar o 0004, ou com um passo deliberado de desligar o gatilho). Recomendação: manter.

## Verificação

`npm run testar`, `npm run lint`, `npm run build`. A tela exige login no Supabase do usuário, que não está acessível
daqui; a conferência visual/funcional com dados reais será feita pelo usuário após cada passo, com roteiro curto de teste.

## Deixado ao construtor

Estrutura de componentes e arquivos, textos exatos dos avisos, aparência dos cartões, detalhes de acessibilidade,
mensagens de erro de rede ao salvar.
