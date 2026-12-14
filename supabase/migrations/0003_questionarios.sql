-- =====================================================================
-- Confina Brasil — Etapa 3: questionários e versões
-- Como usar: Supabase > SQL Editor > New query (vazia) > colar tudo > Run.
-- Pode ser executado uma única vez.
-- =====================================================================

create table public.questionarios (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null,
  descricao  text,
  ativo      boolean not null default true,
  criado_em  timestamptz not null default now()
);

-- Cada edição publicada vira uma nova versão. As visitas ficam ligadas à versão
-- usada, então mudar perguntas depois nunca altera respostas já coletadas.
create table public.questionario_versoes (
  id               uuid primary key default gen_random_uuid(),
  questionario_id  uuid not null references public.questionarios (id) on delete cascade,
  numero           integer not null,
  definicao        jsonb not null,
  publicada        boolean not null default false,
  publicada_em     timestamptz,
  criado_por       uuid default auth.uid() references public.perfis (id),
  criado_em        timestamptz not null default now(),
  unique (questionario_id, numero)
);

-- Uma versão publicada não pode mais ser alterada.
create or replace function public.bloquear_edicao_versao_publicada()
returns trigger
language plpgsql
as $$
begin
  if old.publicada then
    raise exception 'Versao publicada nao pode ser alterada. Crie uma nova versao.';
  end if;
  return new;
end;
$$;

create trigger versao_publicada_imutavel
  before update on public.questionario_versoes
  for each row execute function public.bloquear_edicao_versao_publicada();

alter table public.questionarios enable row level security;
alter table public.questionario_versoes enable row level security;

create policy "questionarios: ler"
  on public.questionarios for select to authenticated
  using (public.eh_ativo());

create policy "questionarios: admin escreve"
  on public.questionarios for all to authenticated
  using (public.eh_admin())
  with check (public.eh_admin());

-- Técnicos enxergam apenas versões publicadas; o administrador enxerga todas.
create policy "versoes: ler"
  on public.questionario_versoes for select to authenticated
  using (public.eh_admin() or (public.eh_ativo() and publicada));

create policy "versoes: admin escreve"
  on public.questionario_versoes for all to authenticated
  using (public.eh_admin())
  with check (public.eh_admin());

grant select, insert, update, delete on public.questionarios to authenticated;
grant select, insert, update, delete on public.questionario_versoes to authenticated;
