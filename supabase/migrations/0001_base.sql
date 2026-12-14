-- =====================================================================
-- Confina Brasil — Etapa 1: perfis de usuário e propriedades
-- Como usar: Supabase > SQL Editor > New query > colar tudo > Run.
-- Pode ser executado uma única vez.
-- =====================================================================

-- ---------- Perfis (um por usuário que faz login) ----------
create type public.papel_usuario as enum ('admin', 'tecnico');

create table public.perfis (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text,
  nome       text not null default '',
  papel      public.papel_usuario not null default 'tecnico',
  ativo      boolean not null default true,
  criado_em  timestamptz not null default now()
);

-- Funções auxiliares usadas nas regras de segurança.
create or replace function public.eh_ativo()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.perfis where id = auth.uid() and ativo);
$$;

create or replace function public.eh_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.perfis
    where id = auth.uid() and ativo and papel = 'admin'
  );
$$;

-- Todo usuário novo criado no Supabase ganha um perfil de técnico automaticamente.
create or replace function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.perfis (id, email, nome)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'nome', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil_novo_usuario();

-- Segurança: cada um enxerga o próprio perfil; admin enxerga e altera todos.
alter table public.perfis enable row level security;

create policy "perfis: ler o proprio ou admin"
  on public.perfis for select to authenticated
  using (id = auth.uid() or public.eh_admin());

create policy "perfis: admin altera"
  on public.perfis for update to authenticated
  using (public.eh_admin())
  with check (public.eh_admin());

grant select, update on public.perfis to authenticated;

-- ---------- Propriedades ----------
create table public.propriedades (
  -- id: gerado no próprio tablet (permite cadastrar sem internet).
  id            uuid primary key default gen_random_uuid(),
  -- codigo: número oficial (100, 101, ...), gerado pelo servidor ao sincronizar.
  codigo        bigint generated always as identity unique,
  nome          text not null,
  responsavel   text,
  telefone      text,
  celular       text,
  email         text,
  cidade        text,
  uf            char(2) check (uf is null or uf = upper(uf)),
  latitude      double precision,
  longitude     double precision,
  observacoes   text,
  criado_por    uuid not null default auth.uid() references public.perfis (id),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create or replace function public.atualizar_data_alteracao()
returns trigger
language plpgsql
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

create trigger propriedades_atualizado_em
  before update on public.propriedades
  for each row execute function public.atualizar_data_alteracao();

alter table public.propriedades enable row level security;

-- Todos os usuários ativos veem todas as propriedades (para escolher a que vão visitar).
create policy "propriedades: ler"
  on public.propriedades for select to authenticated
  using (public.eh_ativo());

create policy "propriedades: cadastrar"
  on public.propriedades for insert to authenticated
  with check (public.eh_ativo() and criado_por = auth.uid());

-- Quem cadastrou (ou o admin) pode corrigir os dados.
create policy "propriedades: alterar"
  on public.propriedades for update to authenticated
  using (public.eh_admin() or (public.eh_ativo() and criado_por = auth.uid()))
  with check (public.eh_admin() or (public.eh_ativo() and criado_por = auth.uid()));

create policy "propriedades: admin exclui"
  on public.propriedades for delete to authenticated
  using (public.eh_admin());

grant select, insert, update, delete on public.propriedades to authenticated;

-- =====================================================================
-- DEPOIS de criar seu usuário em Authentication > Users, torne-o administrador
-- (troque o e-mail e execute só esta linha):
--
--   update public.perfis set papel = 'admin', nome = 'Seu Nome'
--   where email = 'seu-email@empresa.com.br';
-- =====================================================================
