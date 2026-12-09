-- =====================================================================
-- GIOCO OS — ficheiros (Supabase Storage)
-- Fotos e PDFs saem da base de dados. A tabela guarda só o caminho.
-- Caminho: {empresa_id}/{tabela}/{id}.{ext} — a 1.ª pasta é sempre a
-- empresa, e é isso que as regras de acesso verificam.
-- Sem política de apagar nem de substituir: nada se apaga.
-- =====================================================================

insert into storage.buckets (id, name, public)
values ('faturas', 'faturas', false), ('caixa', 'caixa', false), ('loja', 'loja', false)
on conflict (id) do nothing;

create or replace function gioco.area_do_bucket(p_bucket text) returns text
language sql immutable as $$
  select case p_bucket when 'faturas' then 'fornecedores'
                       when 'caixa' then 'caixa'
                       when 'loja' then 'loja' end
$$;

create or replace function gioco.empresa_do_caminho(p_nome text) returns uuid
language plpgsql immutable as $$
begin
  return split_part(p_nome, '/', 1)::uuid;
exception when others then
  return null;
end $$;

drop policy if exists gioco_ler on storage.objects;
create policy gioco_ler on storage.objects for select to authenticated
  using (gioco.area_do_bucket(bucket_id) is not null
         and gioco.pode(gioco.empresa_do_caminho(name), gioco.area_do_bucket(bucket_id), 'ler'));

drop policy if exists gioco_inserir on storage.objects;
create policy gioco_inserir on storage.objects for insert to authenticated
  with check (gioco.area_do_bucket(bucket_id) is not null
              and gioco.pode(gioco.empresa_do_caminho(name), gioco.area_do_bucket(bucket_id), 'escrever'));
