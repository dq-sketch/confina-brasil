-- =====================================================================
-- Confina Brasil — Etapa 1: expedições, edições, visitas, contatos e responsáveis
-- Como usar: Supabase > SQL Editor > New query (VAZIA) > colar tudo > Run.
-- Pode ser executado uma única vez. Não apaga nem altera nenhum dado existente:
-- só cria tabelas novas e acrescenta colunas opcionais.
-- Visão geral do projeto: docs/visao-da-plataforma.md
-- =====================================================================

-- ---------- Expedições (Confina Brasil, Circuito Cria, Ordenha Brasil, ...) ----------
create table public.expedicoes (
  id        uuid primary key default gen_random_uuid(),
  nome      text not null unique,
  ativa     boolean not null default true,
  ordem     integer not null default 0,
  criado_em timestamptz not null default now()
);

-- ---------- Edições (Confina Brasil 2026, Circuito Cria 2025, ...) ----------
create table public.edicoes (
  id           uuid primary key default gen_random_uuid(),
  -- "restrict": não é possível apagar uma expedição que já tem edições.
  expedicao_id uuid not null references public.expedicoes (id) on delete restrict,
  ano          integer not null check (ano between 2000 and 2100),
  nome         text not null,
  ativa        boolean not null default true,
  criado_em    timestamptz not null default now(),
  unique (expedicao_id, ano)
);

insert into public.expedicoes (nome, ordem) values
  ('Confina Brasil', 1),
  ('Circuito Cria', 2),
  ('Ordenha Brasil', 3);

-- Confina Brasil: 2020 a 2026. Circuito Cria: 2024 a 2026. Ordenha Brasil: 2026.
insert into public.edicoes (expedicao_id, ano, nome)
select x.id, a.ano, x.nome || ' ' || a.ano
from public.expedicoes x
join (values
  ('Confina Brasil', 2020), ('Confina Brasil', 2021), ('Confina Brasil', 2022),
  ('Confina Brasil', 2023), ('Confina Brasil', 2024), ('Confina Brasil', 2025),
  ('Confina Brasil', 2026),
  ('Circuito Cria', 2024), ('Circuito Cria', 2025), ('Circuito Cria', 2026),
  ('Ordenha Brasil', 2026)
) as a (expedicao, ano) on a.expedicao = x.nome;

alter table public.expedicoes enable row level security;
alter table public.edicoes enable row level security;

create policy "expedicoes: ler" on public.expedicoes for select to authenticated
  using (public.eh_ativo());
create policy "expedicoes: admin escreve" on public.expedicoes for all to authenticated
  using (public.eh_admin()) with check (public.eh_admin());

create policy "edicoes: ler" on public.edicoes for select to authenticated
  using (public.eh_ativo());
create policy "edicoes: admin escreve" on public.edicoes for all to authenticated
  using (public.eh_admin()) with check (public.eh_admin());

grant select, insert, update, delete on public.expedicoes to authenticated;
grant select, insert, update, delete on public.edicoes to authenticated;

-- ---------- Questionários passam a pertencer a uma expedição ----------
-- Opcional por enquanto (o aplicativo atual ainda não informa a expedição ao criar).
alter table public.questionarios
  add column expedicao_id uuid references public.expedicoes (id) on delete restrict;

-- Tudo o que existe hoje é do Confina Brasil.
update public.questionarios
set expedicao_id = (select id from public.expedicoes where nome = 'Confina Brasil')
where expedicao_id is null;

-- ---------- Propriedades: colunas novas (todas opcionais) ----------
-- Os campos "..._original" guardam o texto exatamente como veio da planilha;
-- as colunas tratadas ficam ao lado, para análises.
alter table public.propriedades
  add column endereco                    text,
  add column complemento                 text,
  add column bairro                      text,
  add column cep                         text,
  add column telefone_fazenda            text,
  add column link_localizacao            text,
  add column atividades                  text[] not null default '{}',
  add column atividades_original         text,
  add column capacidade_estatica         numeric,
  add column capacidade_estatica_original text,
  add column numero_matrizes             numeric,
  add column numero_matrizes_original    text,
  add column situacao                    text not null default 'ativa'
    check (situacao in ('ativa', 'vendida', 'inativa'));

-- ---------- Contatos (pessoas) ----------
-- Uma pessoa pode ser contato de várias propriedades; uma propriedade troca de
-- contato sem perder os anteriores.
create table public.contatos (
  id            uuid primary key default gen_random_uuid(),
  nome          text not null,
  cargo         text,
  sexo          text check (sexo is null or sexo in ('M', 'F')),
  idade         integer check (idade is null or idade between 0 and 130),
  idade_ano     integer,        -- ano em que a idade foi informada
  escolaridade  text,
  observacoes   text,
  criado_por    uuid default auth.uid() references public.perfis (id),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create trigger contatos_atualizado_em
  before update on public.contatos
  for each row execute function public.atualizar_data_alteracao();

-- Telefones e e-mails de um contato (pode haver vários de cada).
create table public.contato_meios (
  id                uuid primary key default gen_random_uuid(),
  contato_id        uuid not null references public.contatos (id) on delete cascade,
  tipo              text not null check (tipo in ('celular', 'fixo', 'email')),
  valor             text not null,   -- exatamente como foi informado
  valor_normalizado text,            -- só dígitos (telefone) ou minúsculas (e-mail): serve para achar duplicatas
  ordem             integer not null default 1
);

create index contato_meios_contato on public.contato_meios (contato_id);
create index contato_meios_normalizado on public.contato_meios (valor_normalizado);

-- Quem é o contato de cada propriedade, em ordem: 1 = melhor contato (principal),
-- 2 = secundário, 3 = terciário...
create table public.propriedade_contatos (
  propriedade_id uuid not null references public.propriedades (id) on delete cascade,
  contato_id     uuid not null references public.contatos (id) on delete cascade,
  ordem          integer not null check (ordem >= 1),
  vinculado_em   timestamptz not null default now(),
  primary key (propriedade_id, contato_id),
  -- "deferrable": permite trocar várias ordens de uma vez dentro da mesma operação.
  constraint propriedade_contatos_ordem_unica unique (propriedade_id, ordem) deferrable initially deferred
);

-- Histórico de todas as mudanças de ordem (ninguém é descartado; cada mudança guarda data e autor).
create table public.contatos_historico (
  id              uuid primary key default gen_random_uuid(),
  propriedade_id  uuid not null,
  contato_id      uuid not null,
  ordem_anterior  integer,
  ordem_nova      integer,
  alterado_em     timestamptz not null default now(),
  alterado_por    uuid default auth.uid()
);

create index contatos_historico_propriedade on public.contatos_historico (propriedade_id, alterado_em);

create or replace function public.registrar_historico_contato()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.contatos_historico (propriedade_id, contato_id, ordem_anterior, ordem_nova)
    values (new.propriedade_id, new.contato_id, null, new.ordem);
  elsif tg_op = 'UPDATE' then
    if new.ordem is distinct from old.ordem then
      insert into public.contatos_historico (propriedade_id, contato_id, ordem_anterior, ordem_nova)
      values (new.propriedade_id, new.contato_id, old.ordem, new.ordem);
    end if;
  else
    insert into public.contatos_historico (propriedade_id, contato_id, ordem_anterior, ordem_nova)
    values (old.propriedade_id, old.contato_id, old.ordem, null);
  end if;
  return null;
end;
$$;

create trigger propriedade_contatos_historico
  after insert or update or delete on public.propriedade_contatos
  for each row execute function public.registrar_historico_contato();

-- Define o "melhor contato" de uma propriedade: a pessoa vira a ordem 1 e as que
-- estavam acima dela descem uma posição. Se a pessoa ainda não era contato da
-- propriedade, é vinculada e todas as outras descem uma posição.
create or replace function public.definir_melhor_contato(p_propriedade uuid, p_contato uuid)
returns void
language plpgsql
as $$
declare
  v_ordem integer;
begin
  -- Evita que dois tablets reordenem a mesma propriedade ao mesmo tempo.
  perform pg_advisory_xact_lock(hashtext(p_propriedade::text));

  select ordem into v_ordem
  from public.propriedade_contatos
  where propriedade_id = p_propriedade and contato_id = p_contato;

  if v_ordem = 1 then
    return;
  elsif v_ordem is null then
    update public.propriedade_contatos set ordem = ordem + 1
    where propriedade_id = p_propriedade;
    insert into public.propriedade_contatos (propriedade_id, contato_id, ordem)
    values (p_propriedade, p_contato, 1);
  else
    update public.propriedade_contatos set ordem = ordem + 1
    where propriedade_id = p_propriedade and ordem < v_ordem;
    update public.propriedade_contatos set ordem = 1
    where propriedade_id = p_propriedade and contato_id = p_contato;
  end if;
end;
$$;

alter table public.contatos enable row level security;
alter table public.contato_meios enable row level security;
alter table public.propriedade_contatos enable row level security;
alter table public.contatos_historico enable row level security;

-- Contatos são dados de campo: qualquer usuário ativo cadastra e corrige;
-- só o administrador apaga uma pessoa (telefones/e-mails errados podem ser removidos por qualquer um).
create policy "contatos: ler" on public.contatos for select to authenticated
  using (public.eh_ativo());
create policy "contatos: cadastrar" on public.contatos for insert to authenticated
  with check (public.eh_ativo());
create policy "contatos: corrigir" on public.contatos for update to authenticated
  using (public.eh_ativo()) with check (public.eh_ativo());
create policy "contatos: admin apaga" on public.contatos for delete to authenticated
  using (public.eh_admin());

create policy "meios: ler" on public.contato_meios for select to authenticated
  using (public.eh_ativo());
create policy "meios: cadastrar" on public.contato_meios for insert to authenticated
  with check (public.eh_ativo());
create policy "meios: corrigir" on public.contato_meios for update to authenticated
  using (public.eh_ativo()) with check (public.eh_ativo());
create policy "meios: apagar" on public.contato_meios for delete to authenticated
  using (public.eh_ativo());

create policy "vinculos: ler" on public.propriedade_contatos for select to authenticated
  using (public.eh_ativo());
create policy "vinculos: cadastrar" on public.propriedade_contatos for insert to authenticated
  with check (public.eh_ativo());
create policy "vinculos: reordenar" on public.propriedade_contatos for update to authenticated
  using (public.eh_ativo()) with check (public.eh_ativo());
create policy "vinculos: admin apaga" on public.propriedade_contatos for delete to authenticated
  using (public.eh_admin());

-- Histórico: qualquer usuário ativo lê e registra; ninguém altera nem apaga.
create policy "historico: ler" on public.contatos_historico for select to authenticated
  using (public.eh_ativo());
create policy "historico: registrar" on public.contatos_historico for insert to authenticated
  with check (public.eh_ativo());

grant select, insert, update, delete on public.contatos to authenticated;
grant select, insert, update, delete on public.contato_meios to authenticated;
grant select, insert, update, delete on public.propriedade_contatos to authenticated;
grant select, insert on public.contatos_historico to authenticated;

-- ---------- Responsável pelo relacionamento (funcionário da empresa, com histórico) ----------
create table public.responsaveis_relacionamento (
  id             uuid primary key default gen_random_uuid(),
  propriedade_id uuid not null references public.propriedades (id) on delete cascade,
  perfil_id      uuid not null references public.perfis (id),
  desde          date not null default current_date,
  ate            date,           -- vazio = responsável atual
  observacao     text,
  criado_em      timestamptz not null default now(),
  check (ate is null or ate >= desde)
);

-- Só pode haver um responsável atual (sem data final) por propriedade.
create unique index responsavel_atual_unico
  on public.responsaveis_relacionamento (propriedade_id) where ate is null;

alter table public.responsaveis_relacionamento enable row level security;

create policy "responsaveis: ler" on public.responsaveis_relacionamento for select to authenticated
  using (public.eh_ativo());
create policy "responsaveis: admin escreve" on public.responsaveis_relacionamento for all to authenticated
  using (public.eh_admin()) with check (public.eh_admin());

grant select, insert, update, delete on public.responsaveis_relacionamento to authenticated;

-- ---------- Visitas ----------
create type public.modalidade_visita as enum ('presencial', 'remoto');
create type public.origem_visita as enum ('historica', 'campo');

create table public.visitas (
  -- id gerado no próprio tablet: reenviar a mesma visita nunca duplica.
  id                    uuid primary key default gen_random_uuid(),
  -- "restrict": uma propriedade que já tem visitas não pode ser apagada.
  propriedade_id        uuid not null references public.propriedades (id) on delete restrict,
  edicao_id             uuid references public.edicoes (id) on delete restrict,
  ano                   integer not null check (ano between 2000 and 2100),
  expedicao_a_confirmar boolean not null default false,
  modalidade            public.modalidade_visita not null default 'presencial',
  origem                public.origem_visita not null default 'campo',
  status                text not null default 'em_andamento'
    check (status in ('em_andamento', 'concluida')),
  tecnico_id            uuid references public.perfis (id),   -- vazio nas visitas históricas
  data_visita           date,
  observacoes           text,
  criado_em             timestamptz not null default now(),
  atualizado_em         timestamptz not null default now(),
  -- Sem edição só é aceito quando a expedição ainda está "a confirmar".
  check (edicao_id is not null or expedicao_a_confirmar)
);

create index visitas_propriedade on public.visitas (propriedade_id);
create index visitas_edicao on public.visitas (edicao_id);

-- Impede importar a mesma visita histórica duas vezes (a importação pode ser repetida sem duplicar).
create unique index visita_historica_unica
  on public.visitas (propriedade_id, edicao_id) where origem = 'historica' and edicao_id is not null;
create unique index visita_historica_a_confirmar_unica
  on public.visitas (propriedade_id, ano) where origem = 'historica' and edicao_id is null;

-- Quando há edição, o ano é sempre o da edição (evita ano contraditório).
create or replace function public.visita_ano_da_edicao()
returns trigger
language plpgsql
as $$
begin
  if new.edicao_id is not null then
    new.ano := (select ano from public.edicoes where id = new.edicao_id);
  end if;
  return new;
end;
$$;

create trigger visitas_ano_da_edicao
  before insert or update on public.visitas
  for each row execute function public.visita_ano_da_edicao();

create trigger visitas_atualizado_em
  before update on public.visitas
  for each row execute function public.atualizar_data_alteracao();

alter table public.visitas enable row level security;

-- Todos veem todas as visitas (o cadastro é compartilhado entre as expedições).
create policy "visitas: ler" on public.visitas for select to authenticated
  using (public.eh_ativo());

-- O técnico cria visitas de campo em seu próprio nome; o histórico é só do admin.
create policy "visitas: cadastrar" on public.visitas for insert to authenticated
  with check (
    public.eh_admin()
    or (public.eh_ativo() and origem = 'campo' and tecnico_id = auth.uid())
  );

-- O técnico altera a própria visita enquanto está em andamento; depois de
-- concluída, só o administrador corrige.
create policy "visitas: alterar" on public.visitas for update to authenticated
  using (
    public.eh_admin()
    or (public.eh_ativo() and tecnico_id = auth.uid() and status = 'em_andamento')
  )
  with check (
    public.eh_admin()
    or (public.eh_ativo() and tecnico_id = auth.uid())
  );

create policy "visitas: admin apaga" on public.visitas for delete to authenticated
  using (public.eh_admin());

grant select, insert, update, delete on public.visitas to authenticated;
