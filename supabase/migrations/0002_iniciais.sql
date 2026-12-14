-- =====================================================================
-- Confina Brasil — Etapa 2: iniciais do técnico (usadas no nome dos arquivos Excel)
-- Como usar: Supabase > SQL Editor > New query > colar tudo > Run.
-- Pode ser executado uma única vez.
-- =====================================================================

alter table public.perfis
  add column iniciais text
  check (iniciais is null or iniciais ~ '^[a-z]{1,4}$');

comment on column public.perfis.iniciais is
  'Iniciais em minusculas (ex.: dq). Se vazio, o sistema deriva do nome.';
