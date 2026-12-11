-- Contract types (decision of 11/12/2026, as in Factorial):
--   · three come with the OS: permanent, fixed_term, uncertain_term;
--   · the administrator adds others (contract_types); the person keeps the id.
-- Internship and service provider are no longer offered (nobody had them).

create table public.contract_types (id uuid primary key default gen_random_uuid(), name text not null);
select gioco.prepare_table('contract_types', 'people');
create unique index contract_types_name on public.contract_types (company_id, lower(name)) where voided_at is null;
do $f$ begin
  revoke insert, update on public.contract_types from authenticated;
  drop policy if exists can_insert on public.contract_types;
  drop policy if exists can_update on public.contract_types;
end $f$;

alter table public.member_details drop constraint if exists member_details_contract_type_check;

create or replace function gioco.builtin_contracts() returns text[] language sql immutable as $$
  select array['permanent', 'fixed_term', 'uncertain_term']
$$;

create or replace function gioco.company_contracts(p_company uuid) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name) order by c.created_at, c.id), '[]'::jsonb)
    from public.contract_types c where c.company_id = p_company and c.voided_at is null
$$;

-- A contract type of the company, or one of the three.
create or replace function gioco.valid_contract(p_company uuid, v text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select v = any (gioco.builtin_contracts())
      or (v ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          and exists (select 1 from public.contract_types where id = v::uuid and company_id = p_company and voided_at is null))
$$;

-- Create or rename. Only administrators.
create or replace function public.save_contract_type(p_company uuid, p_type uuid, p_name text) returns uuid
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare v_id uuid := p_type; v_name text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
begin
  perform gioco.must_be_admin(p_company);
  if v_name = '' or length(v_name) > 60 then raise exception 'invalid_contract_name'; end if;
  if exists (select 1 from public.contract_types where company_id = p_company and lower(name) = lower(v_name) and voided_at is null
               and id is distinct from v_id) then raise exception 'contract_name_taken'; end if;
  if v_id is null then
    insert into public.contract_types (company_id, name) values (p_company, v_name) returning id into v_id;
  else
    update public.contract_types set name = v_name where id = v_id and company_id = p_company and voided_at is null;
    if not found then raise exception 'not_found'; end if;
  end if;
  return v_id;
end $$;

-- ------------------------------------------------- what already existed
do $f$
declare d text; n text;
  fix text[][] := array[
    -- the check without the company: the format; save_details checks the company
    ['gioco.clean_detail(text, text)', 'v not in (''permanent'', ''fixed_term'', ''uncertain_term'', ''internship'', ''service_provider'')',
     'not (v = any (gioco.builtin_contracts()) or v ~ ''^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'')'],
    ['gioco.save_details(uuid, jsonb)', 'if v = ''{}''::jsonb then return; end if;',
     'if v = ''{}''::jsonb then return; end if;
  if v ->> ''contract_type'' is not null and not gioco.valid_contract((select company_id from public.members where id = p_member), v ->> ''contract_type'') then
    raise exception ''invalid_contract_type'';
  end if;'],
    ['public.person_page(uuid, uuid)', '''custom_fields'', case when', '''contract_types'', gioco.company_contracts(p_company),
    ''custom_fields'', case when'],
    ['public.people_table(uuid, uuid[])', 'jsonb_build_object(''custom_fields'', gioco.company_fields(p_company),',
     'jsonb_build_object(''contract_types'', gioco.company_contracts(p_company), ''custom_fields'', gioco.company_fields(p_company),'],
    ['public.access_overview(uuid)', '''custom_fields'', (select', '''contract_types'', gioco.company_contracts(p_company),
    ''custom_fields'', (select']];
  x text[];
begin
  foreach x slice 1 in array fix loop
    d := pg_get_functiondef(x[1]::regprocedure);
    n := replace(d, x[2], x[3]);
    if n = d then raise exception '% changed', x[1]; end if;
    execute n;
  end loop;
end $f$;

-- ------------------------------------------------------------------ grants
revoke all on function public.save_contract_type(uuid, uuid, text) from public, anon;
grant execute on function public.save_contract_type(uuid, uuid, text) to authenticated;
revoke all on function gioco.company_contracts(uuid) from public;
revoke all on function gioco.valid_contract(uuid, text) from public;
