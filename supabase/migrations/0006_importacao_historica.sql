-- =====================================================================
-- Etapa 2: importação da base histórica de propriedades
-- Execute UMA vez, em uma query vazia do SQL Editor do Supabase.
--
-- O que este arquivo cria:
--   * contatos.nome_normalizado  -> ajuda a reconhecer a mesma pessoa em várias fazendas
--   * importacao_linhas          -> guarda cada linha da planilha, inteira e sem alteração
--   * situacao_dos_codigos       -> a tela de importação pergunta quais códigos já existem
--   * importar_lote_historico    -> grava um lote de propriedades, contatos e visitas históricas
--   * resolver_visita_a_confirmar-> o admin diz de qual expedição foi uma visita "a confirmar"
--
-- Por que funções no banco: o código da propriedade é gerado pelo banco e só aceita um
-- valor informado de fora com "overriding system value". Só o administrador executa as funções.
-- =====================================================================

-- ---------- Contatos: nome comparável (sem acento, minúsculas) ----------
alter table public.contatos add column nome_normalizado text;
create index contatos_nome_normalizado on public.contatos (nome_normalizado);

-- ---------- Camada bruta: a linha da planilha exatamente como veio ----------
create table public.importacao_linhas (
  id             uuid primary key default gen_random_uuid(),
  origem         text    not null,    -- nome do arquivo importado
  linha_planilha integer not null,
  codigo         bigint  not null,    -- ID da planilha = código da propriedade
  conteudo       jsonb   not null,    -- a linha inteira, sem alteração
  importado_em   timestamptz not null default now(),
  importado_por  uuid default auth.uid() references public.perfis (id),
  -- Mais de um arquivo pode trazer o mesmo código (planilha corrigida); cada versão fica guardada.
  unique (origem, codigo)
);
create index importacao_linhas_codigo on public.importacao_linhas (codigo);

alter table public.importacao_linhas enable row level security;

create policy "importacao_linhas: admin le" on public.importacao_linhas for select to authenticated
  using (public.eh_admin());

-- Só leitura: ninguém grava, altera ou apaga por fora das funções (nem o administrador).
revoke all on public.importacao_linhas from authenticated;
grant select on public.importacao_linhas to authenticated;

-- ---------- Quais códigos já existem (e se vieram da importação) ----------
create or replace function public.situacao_dos_codigos(p_codigos bigint[])
returns table (codigo bigint, nome text, veio_da_importacao boolean)
language plpgsql stable security definer set search_path = public
as $$
#variable_conflict use_column
begin
  if not public.eh_admin() then
    raise exception 'Apenas administradores podem consultar a importação.' using errcode = '42501';
  end if;
  return query
    select p.codigo, p.nome,
           exists (select 1 from public.importacao_linhas i where i.codigo = p.codigo)
    from public.propriedades p
    where p.codigo = any (p_codigos)
    order by p.codigo;
end;
$$;

-- ---------- Edição de uma expedição em um ano (uso interno) ----------
create or replace function public.edicao_da_expedicao(p_expedicao text, p_ano integer)
returns uuid
language sql stable security definer set search_path = public
as $$
  select e.id
  from public.edicoes e
  join public.expedicoes x on x.id = e.expedicao_id
  where x.nome = p_expedicao and e.ano = p_ano;
$$;

-- ---------- Importa um lote de linhas (uma transação: ou entra tudo, ou nada) ----------
-- Cada elemento de p_linhas tem o formato montado pela tela (propriedade, contato, meios, visitas, bruto).
create or replace function public.importar_lote_historico(p_origem text, p_linhas jsonb)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  l              jsonb;
  prop           jsonb;
  ct             jsonb;
  m              jsonb;
  v              jsonb;
  v_codigo       bigint;
  v_prop_id      uuid;
  v_contato_id   uuid;
  v_nome_ocupante text;
  v_edicao_id    uuid;
  v_modalidade   public.modalidade_visita;
  v_ano          integer;
  v_linhas       integer;
  v_criadas      integer := 0;
  v_ja_existiam  integer := 0;
  v_visitas      integer := 0;
  v_a_confirmar  integer := 0;
  v_contatos_novos integer := 0;
  v_contatos_reaproveitados integer := 0;
  v_seq          text;
  v_max          bigint;
  v_atual        bigint;
begin
  if not public.eh_admin() then
    raise exception 'Apenas administradores podem importar a base histórica.' using errcode = '42501';
  end if;

  for l in select * from jsonb_array_elements(p_linhas) loop
    v_codigo := (l->>'codigo')::bigint;
    prop := l->'propriedade';
    ct := l->'contato';

    select id, nome into v_prop_id, v_nome_ocupante from public.propriedades where codigo = v_codigo;

    if found then
      -- O código já existe. Só é aceito se veio de uma importação; senão é outra propriedade (ex.: cadastro de teste).
      if not exists (select 1 from public.importacao_linhas where codigo = v_codigo) then
        raise exception 'O código % já está em uso pela propriedade "%", que não veio da importação. Nada foi gravado neste lote.',
          v_codigo, v_nome_ocupante;
      end if;
      v_ja_existiam := v_ja_existiam + 1;
    else
      insert into public.propriedades (
        codigo, nome, responsavel, telefone, celular, email, cidade, uf, observacoes, criado_por,
        endereco, complemento, bairro, cep, telefone_fazenda, link_localizacao,
        atividades, atividades_original,
        capacidade_estatica, capacidade_estatica_original, numero_matrizes, numero_matrizes_original
      ) overriding system value
      values (
        v_codigo, prop->>'nome', prop->>'responsavel', prop->>'telefone', prop->>'celular', prop->>'email',
        prop->>'cidade', prop->>'uf', prop->>'observacoes', auth.uid(),
        prop->>'endereco', prop->>'complemento', prop->>'bairro', prop->>'cep',
        prop->>'telefone_fazenda', prop->>'link_localizacao',
        coalesce(array(select jsonb_array_elements_text(coalesce(prop->'atividades', '[]'::jsonb))), '{}'),
        prop->>'atividades_original',
        nullif(prop->>'capacidade_estatica', '')::numeric, prop->>'capacidade_estatica_original',
        nullif(prop->>'numero_matrizes', '')::numeric, prop->>'numero_matrizes_original'
      )
      returning id into v_prop_id;
      v_criadas := v_criadas + 1;

      -- Contato principal (ordem 1). A mesma pessoa em outra fazenda é reaproveitada: mesmo nome
      -- normalizado E mesmo celular ou e-mail normalizado.
      if ct is not null and jsonb_typeof(ct) = 'object' then
        select c.id into v_contato_id
        from public.contatos c
        where c.nome_normalizado = ct->>'chave'
          and exists (
            select 1
            from public.contato_meios cm
            join jsonb_array_elements(coalesce(l->'meios', '[]'::jsonb)) x
              on x->>'tipo' = cm.tipo and x->>'valor_normalizado' = cm.valor_normalizado
            where cm.contato_id = c.id and cm.tipo in ('celular', 'email')
          )
        limit 1;

        if v_contato_id is null then
          insert into public.contatos (nome, cargo, sexo, idade, idade_ano, escolaridade, nome_normalizado)
          values (ct->>'nome', ct->>'cargo', ct->>'sexo', nullif(ct->>'idade', '')::integer,
                  nullif(ct->>'idade_ano', '')::integer, ct->>'escolaridade', ct->>'chave')
          returning id into v_contato_id;
          for m in select * from jsonb_array_elements(coalesce(l->'meios', '[]'::jsonb)) loop
            insert into public.contato_meios (contato_id, tipo, valor, valor_normalizado, ordem)
            values (v_contato_id, m->>'tipo', m->>'valor', m->>'valor_normalizado', coalesce((m->>'ordem')::integer, 1));
          end loop;
          v_contatos_novos := v_contatos_novos + 1;
        else
          v_contatos_reaproveitados := v_contatos_reaproveitados + 1;
        end if;

        insert into public.propriedade_contatos (propriedade_id, contato_id, ordem)
        values (v_prop_id, v_contato_id, 1);
        v_contato_id := null;
      end if;
    end if;

    -- Visitas históricas (também completa o que faltar numa propriedade já importada).
    for v in select * from jsonb_array_elements(coalesce(l->'visitas', '[]'::jsonb)) loop
      v_ano := (v->>'ano')::integer;
      v_modalidade := (v->>'modalidade')::public.modalidade_visita;

      if v->>'expedicao' is null then
        -- "A confirmar": só se a propriedade ainda não tem visita histórica nesse ano
        -- (assim, repetir a importação não recria o que o admin já resolveu).
        if not exists (select 1 from public.visitas
                       where propriedade_id = v_prop_id and ano = v_ano and origem = 'historica') then
          insert into public.visitas (propriedade_id, ano, expedicao_a_confirmar, modalidade, origem, status)
          values (v_prop_id, v_ano, true, v_modalidade, 'historica', 'concluida');
          v_visitas := v_visitas + 1;
          v_a_confirmar := v_a_confirmar + 1;
        end if;
      else
        v_edicao_id := public.edicao_da_expedicao(v->>'expedicao', v_ano);
        if v_edicao_id is not null then
          insert into public.visitas (propriedade_id, edicao_id, ano, modalidade, origem, status)
          values (v_prop_id, v_edicao_id, v_ano, v_modalidade, 'historica', 'concluida')
          on conflict do nothing;
          get diagnostics v_linhas = row_count;
          v_visitas := v_visitas + v_linhas;
        end if;
      end if;
    end loop;

    -- Camada bruta: a linha exatamente como veio.
    insert into public.importacao_linhas (origem, linha_planilha, codigo, conteudo)
    values (p_origem, (l->>'linha_planilha')::integer, v_codigo, coalesce(l->'bruto', '{}'::jsonb))
    on conflict (origem, codigo) do nothing;
  end loop;

  -- O próximo código novo passa a ser o maior + 1 (a sequência nunca volta atrás).
  v_seq := pg_get_serial_sequence('public.propriedades', 'codigo');
  select max(codigo) into v_max from public.propriedades;
  if v_max is not null then
    select coalesce(last_value, 0) into v_atual from pg_sequences
      where schemaname = 'public' and sequencename = replace(v_seq, 'public.', '');
    perform setval(v_seq, greatest(v_max, coalesce(v_atual, 0)));
  end if;

  return jsonb_build_object(
    'criadas', v_criadas,
    'ja_existiam', v_ja_existiam,
    'visitas_criadas', v_visitas,
    'contatos_criados', v_contatos_novos,
    'contatos_reaproveitados', v_contatos_reaproveitados,
    'visitas_a_confirmar', v_a_confirmar
  );
end;
$$;

-- ---------- Resolver uma visita "a confirmar" ----------
-- p_escolha: 'confina', 'circuito_cria' ou 'ambas' (cria também a visita da outra expedição).
create or replace function public.resolver_visita_a_confirmar(p_visita uuid, p_escolha text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  vis        public.visitas%rowtype;
  v_confina  uuid;
  v_cria     uuid;
begin
  if not public.eh_admin() then
    raise exception 'Apenas administradores podem resolver visitas.' using errcode = '42501';
  end if;
  if p_escolha not in ('confina', 'circuito_cria', 'ambas') then
    raise exception 'Escolha inválida: use confina, circuito_cria ou ambas.';
  end if;

  select * into vis from public.visitas where id = p_visita for update;
  if not found or not vis.expedicao_a_confirmar or vis.edicao_id is not null then
    raise exception 'Esta visita não está pendente de confirmação.';
  end if;

  v_confina := public.edicao_da_expedicao('Confina Brasil', vis.ano);
  v_cria := public.edicao_da_expedicao('Circuito Cria', vis.ano);
  if p_escolha in ('confina', 'ambas') and v_confina is null then
    raise exception 'A Confina Brasil não tem edição cadastrada em %.', vis.ano;
  end if;
  if p_escolha in ('circuito_cria', 'ambas') and v_cria is null then
    raise exception 'O Circuito Cria não tem edição cadastrada em %.', vis.ano;
  end if;

  begin
    update public.visitas
       set edicao_id = case when p_escolha = 'circuito_cria' then v_cria else v_confina end,
           expedicao_a_confirmar = false
     where id = p_visita;
    if p_escolha = 'ambas' then
      insert into public.visitas (propriedade_id, edicao_id, ano, modalidade, origem, status)
      values (vis.propriedade_id, v_cria, vis.ano, vis.modalidade, 'historica', 'concluida');
    end if;
  exception when unique_violation then
    raise exception 'Esta propriedade já tem uma visita histórica nessa edição; nada foi alterado.';
  end;
end;
$$;

-- ---------- Permissões: só usuários logados chamam; a função confere se é admin ----------
revoke all on function public.situacao_dos_codigos(bigint[]) from public;
revoke all on function public.edicao_da_expedicao(text, integer) from public;
revoke all on function public.importar_lote_historico(text, jsonb) from public;
revoke all on function public.resolver_visita_a_confirmar(uuid, text) from public;
grant execute on function public.situacao_dos_codigos(bigint[]) to authenticated;
grant execute on function public.importar_lote_historico(text, jsonb) to authenticated;
grant execute on function public.resolver_visita_a_confirmar(uuid, text) to authenticated;

-- No Supabase, o papel "anon" recebe permissão de execução por padrão: retirar também dele.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function public.situacao_dos_codigos(bigint[]) from anon;
    revoke all on function public.edicao_da_expedicao(text, integer) from anon;
    revoke all on function public.importar_lote_historico(text, jsonb) from anon;
    revoke all on function public.resolver_visita_a_confirmar(uuid, text) from anon;
  end if;
end $$;
