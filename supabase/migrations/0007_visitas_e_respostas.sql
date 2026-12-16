-- =====================================================================
-- Etapa 3: visitas e coleta (fichas de respostas, "usar no campo", fazenda nova, retomar visita)
-- Execute UMA vez, em uma query vazia do SQL Editor do Supabase.
--
-- O que este arquivo cria:
--   * questionarios.em_campo      -> o administrador marca quais questionários aparecem para o técnico
--   * respostas_visita            -> a "ficha": as respostas de UM questionário de UMA visita
--   * edicao_de_campo             -> qual edição recebe as visitas novas (a de maior ano entre as ativas)
--   * cadastrar_propriedade_de_campo -> o técnico cadastra uma fazenda nova (com o contato) numa operação só
--   * retomar_visita_historica    -> o técnico preenche os questionários de uma visita que já consta da planilha
-- =====================================================================

-- ---------- Quais questionários vão para o campo ----------
-- Começa desligado em todos: o administrador liga só os questionários de verdade
-- (assim cópias de teste nunca aparecem para o técnico).
alter table public.questionarios add column em_campo boolean not null default false;

-- ---------- A ficha: respostas de um questionário numa visita ----------
create table public.respostas_visita (
  -- id gerado no próprio tablet: reenviar a mesma ficha nunca duplica.
  id           uuid primary key default gen_random_uuid(),
  visita_id    uuid not null references public.visitas (id) on delete restrict,
  -- A versão usada fica gravada e não muda, mesmo que outra seja publicada depois.
  versao_id    uuid not null references public.questionario_versoes (id) on delete restrict,
  respostas    jsonb not null default '{}'::jsonb,
  status       text not null default 'em_andamento' check (status in ('em_andamento', 'concluida')),
  criado_por   uuid not null default auth.uid() references public.perfis (id),
  criado_em    timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  concluida_em timestamptz,
  -- Um questionário (versão) por visita: reenviar com outro id não cria uma segunda ficha.
  unique (visita_id, versao_id)
);

create index respostas_visita_visita on public.respostas_visita (visita_id);

create or replace function public.respostas_visita_regras()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    if not exists (select 1 from public.questionario_versoes where id = new.versao_id and publicada) then
      raise exception 'Só é possível responder uma versão publicada do questionário.';
    end if;
  else
    if new.visita_id is distinct from old.visita_id
       or new.versao_id is distinct from old.versao_id
       or new.criado_por is distinct from old.criado_por then
      raise exception 'A visita, a versão e o autor de uma ficha não podem ser alterados.';
    end if;
  end if;

  new.atualizado_em := now();
  if new.status = 'concluida' then
    if tg_op = 'INSERT' or old.status is distinct from 'concluida' then
      new.concluida_em := now();
    end if;
  else
    new.concluida_em := null;
  end if;
  return new;
end;
$$;

create trigger respostas_visita_regras
  before insert or update on public.respostas_visita
  for each row execute function public.respostas_visita_regras();

alter table public.respostas_visita enable row level security;

-- O técnico lê só as fichas das próprias visitas; o administrador lê todas.
create policy "fichas: ler" on public.respostas_visita for select to authenticated
  using (
    public.eh_admin()
    or (public.eh_ativo() and exists (
      select 1 from public.visitas v where v.id = visita_id and v.tecnico_id = auth.uid()))
  );

-- Cria e altera só na própria visita e só enquanto ela está em andamento
-- (concluída a visita, só o administrador corrige).
create policy "fichas: cadastrar" on public.respostas_visita for insert to authenticated
  with check (
    public.eh_admin()
    or (public.eh_ativo() and criado_por = auth.uid() and exists (
      select 1 from public.visitas v
      where v.id = visita_id and v.tecnico_id = auth.uid() and v.status = 'em_andamento'))
  );

create policy "fichas: alterar" on public.respostas_visita for update to authenticated
  using (
    public.eh_admin()
    or (public.eh_ativo() and exists (
      select 1 from public.visitas v
      where v.id = visita_id and v.tecnico_id = auth.uid() and v.status = 'em_andamento'))
  )
  with check (
    public.eh_admin()
    or (public.eh_ativo() and exists (
      select 1 from public.visitas v
      where v.id = visita_id and v.tecnico_id = auth.uid() and v.status = 'em_andamento'))
  );

create policy "fichas: admin apaga" on public.respostas_visita for delete to authenticated
  using (public.eh_admin());

revoke all on public.respostas_visita from public;
grant select, insert, update, delete on public.respostas_visita to authenticated;

-- ---------- Edição que recebe as visitas novas: a de maior ano entre as ativas ----------
create or replace function public.edicao_de_campo(p_expedicao uuid)
returns uuid
language sql stable
as $$
  select id from public.edicoes where expedicao_id = p_expedicao and ativa order by ano desc limit 1;
$$;

-- ---------- Fazenda nova de campo: fazenda + contato principal, tudo ou nada ----------
-- Os ids vêm do tablet: repetir a chamada (por falha de rede, por exemplo) devolve o mesmo código
-- e não cria nada de novo. Roda com as permissões de quem chama (RLS vale).
create or replace function public.cadastrar_propriedade_de_campo(
  p_id uuid, p_contato_id uuid, p_nome text, p_cidade text, p_uf text,
  p_contato_nome text, p_contato_celular text
) returns bigint
language plpgsql
as $$
declare
  v_codigo  bigint;
  v_nome    text := btrim(coalesce(p_nome, ''));
  v_cidade  text := nullif(btrim(coalesce(p_cidade, '')), '');
  v_uf      text := nullif(btrim(coalesce(p_uf, '')), '');
  v_contato text := btrim(coalesce(p_contato_nome, ''));
  v_cel     text := nullif(btrim(coalesce(p_contato_celular, '')), '');
begin
  if auth.uid() is null or not public.eh_ativo() then
    raise exception 'Apenas usuários ativos podem cadastrar fazendas.' using errcode = '42501';
  end if;

  -- Já cadastrada por esta mesma pessoa (reenvio): devolve o código e não mexe em nada.
  select codigo into v_codigo from public.propriedades where id = p_id and criado_por = auth.uid();
  if found then return v_codigo; end if;
  if exists (select 1 from public.propriedades where id = p_id) then
    raise exception 'Este cadastro pertence a outra fazenda.';
  end if;

  if v_nome = '' then raise exception 'Informe o nome da fazenda.'; end if;
  if v_contato = '' then raise exception 'Informe o nome do contato.'; end if;
  if v_uf is not null and v_uf !~ '^[A-Za-z]{2}$' then raise exception 'A UF deve ter 2 letras.'; end if;
  if v_cel is not null and (v_cel !~ '^[0-9()+. -]+$' or length(regexp_replace(v_cel, '\D', '', 'g')) < 8) then
    raise exception 'O celular informado não é válido.';
  end if;

  insert into public.propriedades (id, nome, cidade, uf, responsavel, celular, criado_por)
  values (p_id, v_nome, v_cidade, upper(v_uf), v_contato, v_cel, auth.uid())
  returning codigo into v_codigo;

  insert into public.contatos (id, nome) values (p_contato_id, v_contato);
  if v_cel is not null then
    insert into public.contato_meios (contato_id, tipo, valor, valor_normalizado, ordem)
    values (p_contato_id, 'celular', v_cel, regexp_replace(v_cel, '\D', '', 'g'), 1);
  end if;
  insert into public.propriedade_contatos (propriedade_id, contato_id, ordem) values (p_id, p_contato_id, 1);

  return v_codigo;
end;
$$;

-- ---------- Retomar a visita histórica da edição de campo ----------
-- Fazendas que a planilha já marca como visitadas na edição em coleta: em vez de criar uma
-- segunda visita, o técnico assume a existente (ela volta a "em andamento" no nome dele).
-- É a única forma de o técnico mexer numa visita histórica; por isso roda como administrador do banco
-- (security definer) e confere tudo aqui dentro.
create or replace function public.retomar_visita_historica(p_visita uuid)
returns void
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v     public.visitas%rowtype;
  v_exp uuid;
  v_nome text;
begin
  if auth.uid() is null or not public.eh_ativo() then
    raise exception 'Apenas usuários ativos podem retomar visitas.' using errcode = '42501';
  end if;

  select * into v from public.visitas where id = p_visita for update;
  if not found then raise exception 'Visita não encontrada.'; end if;
  if v.origem <> 'historica' then
    raise exception 'Só visitas vindas da planilha podem ser retomadas.';
  end if;
  if v.edicao_id is null then
    raise exception 'Esta visita ainda está com a expedição a confirmar. Peça ao administrador para resolvê-la.';
  end if;
  select expedicao_id into v_exp from public.edicoes where id = v.edicao_id;
  if public.edicao_de_campo(v_exp) is distinct from v.edicao_id then
    raise exception 'Esta visita não é da edição em coleta.';
  end if;

  if v.tecnico_id is not null and v.tecnico_id <> auth.uid() then
    select nome into v_nome from public.perfis where id = v.tecnico_id;
    raise exception 'Esta visita já está sendo preenchida por %.', coalesce(nullif(v_nome, ''), 'outro técnico');
  end if;
  if v.tecnico_id = auth.uid() then
    if v.status = 'concluida' then raise exception 'Esta visita já foi concluída.'; end if;
    return; -- já é dele e está em andamento: repetir não muda nada
  end if;

  update public.visitas
     set tecnico_id = auth.uid(), status = 'em_andamento', data_visita = (now() at time zone 'America/Sao_Paulo')::date
   where id = p_visita;
end;
$$;

-- ---------- Permissões: só usuários logados chamam ----------
revoke all on function public.edicao_de_campo(uuid) from public;
revoke all on function public.cadastrar_propriedade_de_campo(uuid, uuid, text, text, text, text, text) from public;
revoke all on function public.retomar_visita_historica(uuid) from public;
grant execute on function public.edicao_de_campo(uuid) to authenticated;
grant execute on function public.cadastrar_propriedade_de_campo(uuid, uuid, text, text, text, text, text) to authenticated;
grant execute on function public.retomar_visita_historica(uuid) to authenticated;

-- No Supabase, o papel "anon" recebe permissão por padrão em objetos novos: retirar também dele.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function public.edicao_de_campo(uuid) from anon;
    revoke all on function public.cadastrar_propriedade_de_campo(uuid, uuid, text, text, text, text, text) from anon;
    revoke all on function public.retomar_visita_historica(uuid) from anon;
    revoke all on public.respostas_visita from anon;
  end if;
end $$;
