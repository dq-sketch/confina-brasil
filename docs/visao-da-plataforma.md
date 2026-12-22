# Visão da plataforma — referência permanente

> Este documento reúne a visão completa da plataforma (definida pelo usuário em 2026-12-15), a arquitetura
> aprovada e as decisões de importação. Todas as funcionalidades aqui descritas fazem parte de **um único projeto**,
> mesmo que sejam construídas por etapas. Em caso de dúvida sobre "para onde vamos", vale este documento.
> Mudanças de rumo devem ser registradas aqui, com data.

## 1. Conceito
A plataforma deixou de ser só "ferramenta de coleta do Confina Brasil". Passa a ser um **CRM interno e ambiente de
inteligência de dados das expedições da empresa**:

- banco **centralizado** de todas as propriedades já mapeadas, de qualquer expedição, com todo o histórico de relacionamento;
- gestão das **expedições** (hoje: Confina Brasil, Circuito Cria, Ordenha Brasil; novas devem entrar sem reconstruir nada);
- **coleta de dados em campo**, em tablets, mesmo sem internet;
- transformação automática das respostas em **indicadores e análises**, atualizados conforme os dados sincronizam;
- **exportação** em Excel (dados brutos e resultados consolidados).

Meta: plataforma institucional de longo prazo, que cresça sem ser refeita.

## 2. Prioridades e restrições (em ordem)
1. **Estabilidade e segurança da coleta em campo** (prioridade absoluta). Dados das propriedades são insubstituíveis.
2. Funcionamento offline na coleta, sem perda nem duplicação de respostas.
3. Segurança e controle de acesso (RLS no banco; só admin altera questionários).
4. Baixo custo de desenvolvimento e manutenção; facilidade de uso; boa experiência em computador e tablet.
5. Acesso simultâneo de vários usuários.
6. Facilidade para criar novos questionários e indicadores; capacidade de expansão.

## 3. Conceitos do banco (nunca misturar)
```
Expedição (Confina Brasil, Circuito Cria, Ordenha Brasil, …)
   └── Edição (Confina 2026, Circuito Cria 2025, …)
            └── Visita ──── Propriedade (cadastro ÚNICO, compartilhado)
                  │              ├── Contatos (principal, secundário, terciário…)
                  │              └── Responsável pelo relacionamento (funcionário da empresa, com histórico)
                  ├── Técnico que fez a visita
                  ├── modalidade: presencial | remoto
                  └── Questionário(s) preenchido(s), cada um ligado à sua versão
```
- Uma propriedade tem **um cadastro só**; "participou da edição X da expedição Y" **não é cadastro**, é derivado das visitas.
- Técnico que sai da empresa fica **inativo**, nunca é apagado (preserva o histórico).
- O campo "responsável" antigo da propriedade é contato na fazenda; "responsável pelo relacionamento" é funcionário da empresa.

## 4. Navegação (proposta aprovada)
```
Início (visão geral + mapa) │ Propriedades │ Expedições ▸ Confina Brasil / Circuito Cria / Ordenha Brasil
    dentro de cada expedição: Propriedades · Visitas · Coletar · Dados · Análises
Administração (usuários, questionários, expedições)
```
- **Início:** total de propriedades visitadas, mapa do Brasil, distribuição por expedição, filtro por expedição, indicadores gerais do histórico.
- **Propriedades:** cadastro geral e histórico (informações, localização, visitas, expedições e edições em que participou, técnico de cada visita, responsável atual pelo relacionamento).
- **Análises:** ficam dentro de cada expedição; comparativo entre expedições só se fizer falta.

## 5. Duas áreas, um só projeto
- **Administrativa** (completa, precisa de internet; computador e, se possível, tablet): visão geral, mapa, cadastro, histórico,
  usuários e responsáveis, expedições, criação/edição de questionários, consulta e exportação, painéis.
- **Campo** (`/campo`, tablets): leve e focada em preencher questionários, **offline-first**. Não carrega mapa, gráficos nem planilhas pesadas.
- Alternativas descartadas: tudo offline num só app (pesado, ameaça a estabilidade) e dois aplicativos separados (duplica manutenção).

### Como funciona o offline
- **Preparar o tablet** (com internet): baixa propriedades, questionários publicados e perfil.
- Cada resposta é salva no tablet na hora. Estados: não iniciado · em andamento · concluído · aguardando sincronização · sincronizado.
- **Sincronização:** ids criados no tablet (visita, resposta, propriedade nova) → reenviar nunca duplica. O tablet só apaga a cópia local depois da confirmação do servidor.
- **Sem conflitos por desenho:** uma visita pertence a um tablet; depois de concluída, só o admin corrige, no servidor.
- Riscos a testar em **tablet real, modo avião**: Android limpar dados se faltar espaço (pedir armazenamento persistente + Excel por WhatsApp como 2ª camada); login que precisa de internet para renovar (preparar o tablet antes da viagem).
- Excel de cada visita é gerado no tablet (já decidido em `CLAUDE.md`).

## 6. Indicadores e análises
- Respostas ficam guardadas **exatamente como dadas** (JSON). Ao sincronizar, o banco grava também uma **cópia organizada** (uma linha por item respondido: visita, pergunta, alternativa, valor) que alimenta as análises.
- Indicadores **automáticos por tipo de pergunta**, sem programar um a um:
  - escolha única/múltipla: nº de respondentes, nº de propriedades por alternativa, citações, %;
  - números/moeda/percentual: n válido, média, mediana, mínimo, máximo;
  - tabelas (ex.: GMD de machos e fêmeas): o mesmo, por coluna/linha;
  - sim/não: %.
  Sempre com filtros de expedição, edição, estado e outros.
- **Regras de cálculo (obrigatórias):**
  - percentuais usam como denominador as propriedades que **responderam aquela pergunta** (pergunta visível pela regra e com resposta), não o total visitado;
  - médias usam só valores válidos informados;
  - distinguir sempre: **nº de propriedades que responderam**, **nº que apresentam a característica**, **nº de citações** (milho+soja = 1 respondente, 2 citações);
  - sempre mostrar o **n** ao lado do resultado.
- Estratificação: média geral da expedição e por estado (MT, GO, SP…).
- **"Tempo real"** = cada abertura de página consulta o banco; o resultado aparece segundos após a sincronização do tablet, sem "compilar". Só conta o que já sincronizou. Não é preciso tecnologia de transmissão ao vivo (volume de centenas a poucos milhares de visitas).
- Cuidados: limites mínimo/máximo nas perguntas numéricas (alerta na digitação) e sinalização de valores fora do comum, porque médias sofrem com erro de digitação.
- Indicadores **calculados** (ex.: custo por arroba = custo ÷ peso) exigem fórmulas: fase posterior.
- Visualização: gráficos, tabelas e indicadores visuais. O admin escolhe pergunta + tipo de cálculo e o painel fica salvo.
- **Exportações em Excel:** (1) dados brutos — uma linha por visita, uma coluna por pergunta/alternativa (+ aba em formato longo); (2) resultados consolidados — indicadores, percentuais, médias, tabelas, com "n", por estado.
- **Mapa:** Leaflet + OpenStreetMap (sem custo), pontos agrupados, filtro por expedição/edição, abre a propriedade ao clicar. Localização é dado sensível: só para usuários logados.

## 7. Base histórica de propriedades (planilha de IDs, 2026-12-15)
Arquivo original **fora do repositório** (contém dados pessoais; nunca versionar). Conteúdo analisado:

- Aba **Base geral**: 751 propriedades, IDs únicos de 1 a 761 (faltam 689–698; **próximo código = 762**). Colunas: anos 2020–2026
  (`X` = visita presencial, `Remoto` = entrevista remota, `CC`/`CB & CC` = expedição em 2025/2026), Expedição, ID, dados da pessoa de
  contato (nome, idade, sexo, cargo, escolaridade, celular, fixo, e-mail, "Contato da fazenda") e da propriedade (nome, endereço,
  complemento, bairro, CEP, cidade, UF, link do mapa, observação, atividades, capacidade estática, nº de matrizes).
- Abas "Confina Brasil", "Circuito Cria" e "Ordenha Brasil" são recortes da Base geral (nada a importar).
- Aba **Indicações Confina** (859 propriedades indicadas por empresas parceiras, ainda não visitadas): futuro módulo de **indicações/prospecção**.
- Aba oculta **Questionário geral (2)** (respostas de 2025, 1.810 colunas): **adiada**. As respostas de anos anteriores ficam para depois
  (arquivos soltos e IDs que mudaram ao longo dos anos). Daqui em diante, as respostas entram na plataforma.

### Identificação e duplicatas
- **ID da planilha = `codigo` oficial** (importado com `overriding system value`; depois a sequência vai para o maior + 1).
- Nenhum outro campo identifica sozinho: nomes repetem em cidades diferentes (17 de 19 nomes repetidos são fazendas distintas),
  celular e e-mail se repetem porque a mesma pessoa cuida de várias fazendas; link do mapa é bom, mas 103 linhas não têm.
- Cadastro novo: o sistema **avisa sem bloquear** (nome parecido na mesma cidade, mesmo celular normalizado, localização muito próxima).
  A lista vive no tablet, então funciona offline. Futuro: ação do admin "unir propriedades", preservando o histórico.

### Organização no banco
- **Propriedade** única: nome, endereço, bairro, CEP, cidade, UF, link do mapa e (depois) coordenadas; atividades como lista normalizada
  (cria, recria, engorda/terminação, ciclo completo, leite, estação pré-embarque) **mais** o texto original; capacidade estática e matrizes
  como número **mais** o texto original.
- **Contatos** em tabela própria, ligados à propriedade com **ordem**: 1 = principal, 2 = secundário, 3 = terciário… Uma pessoa pode estar
  ligada a várias propriedades. Telefones/e-mails múltiplos viram itens separados (texto original preservado).
- **Visita histórica**: uma por ano marcado, com expedição, edição, modalidade (presencial/remoto), sem técnico e sem data por enquanto.
  As respostas antigas, quando vierem, se ligam a essas mesmas visitas.
- **Códigos antigos**: tabela "ID antigo → propriedade" para as trocas de ID do passado.
- **Camada bruta**: cada linha da planilha é guardada inteira e sem alteração (número da linha, data da importação). Nada é "limpo" no
  lugar; versões tratadas (telefone só com dígitos, atividades em lista) ficam em campos separados.
- **Responsável pelo relacionamento**: não existe na planilha; começa vazio e é preenchido na plataforma.

### Regras de atribuição do histórico (confirmadas pelo usuário)
- Expedição "Confina Brasil" → todas as marcas de ano são do Confina Brasil. "Circuito Cria" → do Circuito Cria; "Ordenha Brasil" → 2026.
- O Circuito Cria só existe a partir de **2024**. Propriedades "CB & CC" (26): anos até 2023 = Confina Brasil; de 2024 em diante, sem
  indicação de qual expedição = **"expedição a confirmar"**, com lista curta para o usuário resolver.
- `X` = visita presencial; `Remoto` = entrevista à distância.

### Contato atual e melhor contato
- A pessoa de cada linha da planilha é o **melhor contato conhecido** hoje (contato principal, ordem 1).
- **Ao preencher um questionário**, haverá uma caixa para marcar que a pessoa que está respondendo é o **melhor contato** da propriedade.
  Marcada, ela passa a ser o contato principal e o anterior desce para secundário, o seguinte para terciário, e assim por diante —
  **ninguém é descartado**, e cada mudança guarda a data (histórico). Pessoa nova é criada como contato; pessoa já existente é reaproveitada.
  Regra para dois tablets promovendo contatos diferentes: vale o mais recente pela data da visita (o histórico mostra ambos).
- O cabeçalho de identificação do questionário vem pré-preenchido com a propriedade e o contato principal (editável).

### Como importar (segurança)
Tela **dentro da plataforma, só para admin** (não um arquivo SQL, para os dados pessoais não irem ao GitHub):
1. backup antes (botão da planilha geral);
2. leitura do arquivo e **prévia sem gravar nada** (o que será criado, casos que pedem decisão, lista "CB & CC");
3. confirmação; importação **idempotente** (o ID é a chave; rodar duas vezes não duplica).

### Localização / mapa
A planilha só tem links curtos do Google Maps (646) e nenhuma coordenada pronta; ~125 propriedades têm coordenadas ou *plus code* na
coluna de endereço (convertíveis). O resto exige abrir cada link para ler a coordenada: **etapa própria, antes do mapa**, testada em
produção (o ambiente de desenvolvimento do Claude não alcança o Google). Até lá, as propriedades entram sem ponto no mapa.

## 8. Etapas (cada uma validada antes da próxima)
1. **Base nova do banco** (expedições, edições, visitas, contatos, relacionamento, perfis por expedição) e menu novo.
2. **Importação** da base histórica (tela do admin, com prévia).
3. **Visitas e coleta** na área de campo (primeiro com internet; ids criados no tablet).
4. **Offline e sincronização**, testados em tablet real em modo avião — só avança se passar.
5. **Localização**: converter links em coordenadas. **Tela inicial com mapa.**
6. **Indicadores, Análises e exportações.**
7. **Editor 3b-2** (tabelas, escalas, campos, blocos e regras "mostrar só se…") — entra quando for preciso criar os questionários do Circuito Cria e da Ordenha Brasil.
8. **Publicação em produção** (domínio próprio, Vercel e Supabase pagos, teste de campo) e integração SharePoint.
Depois: módulo de Indicações (prospecção), indicadores calculados, respostas de anos anteriores.

Observação: a ordem das etapas 2 e 3 pode se inverter conforme a data da próxima expedição.

## 9. Já entregue
Login e perfis; cadastro de propriedades com localização e planilha geral; modelo de questionário versionado (JSON), tela de
preenchimento e editor administrativo 3b-1 (só admin altera; técnico lê versões publicadas). O que foi construído é aproveitado;
nada é descartado.

Atualização 2026-12-15: base do banco da visão (`0005`) e Etapa 1b (identidade Scot, menu novo, páginas de expedições, questionário ligado a uma
expedição) entregues; ver `CLAUDE.md` → Estado atual.

Atualização 2026-12-15 (2): Etapa 2 (importação da base histórica) com código pronto: `supabase/migrations/0006_importacao_historica.sql` e telas de
administração "Importar base histórica" e "Visitas a confirmar". Falta o usuário executar o `0006` e rodar o roteiro de teste da Etapa 2.

Atualização 2026-12-16: Etapa 3 (visitas e coleta, com internet) com código pronto: `supabase/migrations/0007_visitas_e_respostas.sql` e a área `/campo`
(escolher fazenda ou cadastrar fazenda nova, iniciar ou retomar a visita, preencher e concluir questionários, respostas gravadas por ficha). Falta o usuário executar o `0007` e rodar o roteiro de teste da Etapa 3.

Atualização 2026-12-22: `0006` e `0007` aplicados e base importada. Criado o `0008` (proteção das visitas contra alteração por quem não é admin), ainda a executar; a Etapa 3 só vai para uso real depois dele e do roteiro de teste.
