-- =====================================================================
-- Confina Brasil — Etapa 3b: versão publicada não pode ser excluída
-- Como usar: Supabase > SQL Editor > New query (vazia) > colar tudo > Run.
-- Pode ser executado uma única vez.
--
-- O que faz: o 0003 já impede ALTERAR uma versão publicada. Este arquivo
-- impede também EXCLUIR. Vale para todo mundo (inclusive administrador) e
-- também quando a exclusão vem em cascata, ou seja, um questionário que tem
-- alguma versão publicada não pode ser excluído. Rascunhos continuam podendo
-- ser excluídos.
-- =====================================================================

create or replace function public.bloquear_exclusao_versao_publicada()
returns trigger
language plpgsql
as $$
begin
  if old.publicada then
    raise exception 'Versao publicada nao pode ser excluida.';
  end if;
  return old;
end;
$$;

create trigger versao_publicada_nao_exclui
  before delete on public.questionario_versoes
  for each row execute function public.bloquear_exclusao_versao_publicada();

-- ---------------------------------------------------------------------
-- Como conferir (depois de executar o arquivo acima), em outra query:
--
--   begin;
--   delete from public.questionario_versoes where publicada;
--   rollback;
--
-- Deve aparecer o erro "Versao publicada nao pode ser excluida." e nada é
-- apagado. Se aparecer "DELETE 0" (nenhuma versão publicada) também não há
-- problema: significa apenas que não existe versão publicada para testar.
-- ---------------------------------------------------------------------
