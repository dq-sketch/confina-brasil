-- =====================================================================
-- Etapa 3: fecha a brecha de permissão nas visitas (regra criada no 0005)
-- Execute UMA vez, em uma query vazia do SQL Editor do Supabase, DEPOIS do 0007.
--
-- O que muda para quem NÃO é administrador:
--   * não pode trocar fazenda, edição, ano, origem, modalidade ou "a confirmar" de uma visita;
--   * só cria visita em andamento e na edição em coleta (a de maior ano entre as ativas).
-- O administrador e o SQL Editor continuam podendo corrigir tudo. Não altera nenhum dado.
--
-- Por que um gatilho: as regras de acesso (RLS) dizem QUAIS visitas o técnico altera,
-- mas não conseguem comparar o valor antigo com o novo de cada coluna.
-- =====================================================================

create or replace function public.visitas_protege_campos()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  -- Sem usuário logado = manutenção pelo SQL Editor (o visitante anônimo não passa das regras de acesso).
  if auth.uid() is null or public.eh_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- Reenvio de uma visita que já existe (mesmo id): deixa o "on conflict" do banco ignorar.
    if exists (select 1 from public.visitas where id = new.id) then
      return new;
    end if;
    if new.status is distinct from 'em_andamento'
       or new.expedicao_a_confirmar
       or new.edicao_id is distinct from public.edicao_de_campo(
            (select expedicao_id from public.edicoes where id = new.edicao_id)) then
      raise exception 'Uma visita nova precisa estar em andamento e na edição em coleta.'
        using errcode = '42501';
    end if;
  elsif new.id is distinct from old.id
     or new.propriedade_id is distinct from old.propriedade_id
     or new.edicao_id is distinct from old.edicao_id
     or new.ano is distinct from old.ano
     or new.origem is distinct from old.origem
     or new.modalidade is distinct from old.modalidade
     or new.expedicao_a_confirmar is distinct from old.expedicao_a_confirmar
     or new.criado_em is distinct from old.criado_em then
    raise exception 'Somente o administrador pode mudar a fazenda, a edição ou a origem de uma visita.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger visitas_protege_campos
  before insert or update on public.visitas
  for each row execute function public.visitas_protege_campos();

-- ---------------------------------------------------------------------
-- Como conferir, em outra query (deve voltar 1 linha):
--
--   select tgname from pg_trigger where tgname = 'visitas_protege_campos';
-- ---------------------------------------------------------------------
