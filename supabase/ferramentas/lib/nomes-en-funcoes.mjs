// English bodies of the functions and views, used by gera-nomes-en.mjs.
// Same behaviour as the Portuguese originals (20261209120000…120400);
// only the names change. Error messages stay in Portuguese (people read them).

export const TRIGGER_FUNCTIONS = `
create or replace function gioco.is_privileged() returns boolean
language sql stable as $$
  select current_user in ('postgres', 'service_role', 'supabase_admin')
$$;

-- Trail: who and when created / changed / voided.
create or replace function gioco.t_trail() returns trigger
language plpgsql as $$
declare
  priv boolean := gioco.is_privileged();
begin
  if tg_op = 'INSERT' then
    if priv then
      -- the Firebase copy keeps the original dates
      new.created_at := coalesce(new.created_at, now());
    else
      new.created_at := now();
      new.created_by := auth.uid();
    end if;
    new.updated_at := coalesce(new.updated_at, new.created_at);
    new.updated_by := coalesce(new.updated_by, new.created_by);
    if new.voided_at is not null and new.voided_by is null and not priv then
      new.voided_by := auth.uid();
    end if;
  else
    new.created_at := old.created_at;
    new.created_by := old.created_by;
    if (to_jsonb(new) ->> 'company_id') is distinct from (to_jsonb(old) ->> 'company_id') then
      raise exception 'Não se muda a empresa de um registo.';
    end if;
    new.updated_at := now();
    if not priv then
      new.updated_by := auth.uid();
      if new.voided_at is not null and old.voided_at is null then
        new.voided_by := auth.uid();
      end if;
    end if;
  end if;
  return new;
end $$;

create or replace function gioco.t_block_delete() returns trigger
language plpgsql as $$
begin
  raise exception 'No GIOCO OS nada se apaga: anula-se (voided_at). Tabela %.', tg_table_name
    using errcode = '42501';
end $$;

create or replace function gioco.t_audit() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  j_new jsonb := to_jsonb(new);
  j_old jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) end;
begin
  -- The initial load from Firebase is not a "change": the copy turns this
  -- option on in its own session (only a privileged role can) and writes one
  -- summary of the import.
  if current_setting('gioco.skip_audit', true) = 'on'
     and (session_user in ('postgres', 'service_role', 'supabase_admin')) then
    return new;
  end if;
  if tg_op = 'UPDATE' and j_new = j_old then
    return new;
  end if;
  insert into public.audit_log (company_id, table_name, record_id, action, old_values, new_values, actor)
  values (
    case when tg_table_name = 'companies' then (j_new ->> 'id')::uuid
         else (j_new ->> 'company_id')::uuid end,
    tg_table_name, (j_new ->> 'id')::uuid, tg_op, j_old, j_new, auth.uid());
  return new;
end $$;
`;

export const FUNCTIONS = `
-- Default level of each role in each area: '' | 'read' | 'write' (write includes read).
-- The permissions table can change this per role or per member.
create or replace function gioco.default_permission(p_role text, p_area text)
returns text language sql immutable as $$
  select case p_role
    when 'admin' then 'write'
    when 'owner' then case p_area
        when 'personal' then ''
        when 'system' then 'read'
        else 'write' end
    when 'manager' then case p_area
        when 'suppliers' then 'write'
        when 'product' then 'write'
        when 'stock' then 'write'
        when 'cash' then 'write'
        when 'team' then 'write'
        when 'store' then 'write'
        when 'brand' then 'write'
        when 'sales' then 'read'
        when 'settings' then 'read'
        else '' end
    when 'staff' then case p_area
        when 'store' then 'write'
        when 'cash' then 'write'
        when 'stock' then 'write'
        when 'product' then 'read'
        when 'suppliers' then 'read'
        when 'team' then 'read'
        when 'settings' then 'read'
        else '' end
    else '' end
$$;

-- Role of the signed-in user in this company (null = not a member).
create or replace function gioco.my_role(p_company uuid) returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  return (select m.role from public.members m
           where m.company_id = p_company and m.user_id = auth.uid()
             and m.active and m.voided_at is null
           limit 1);
end $$;

-- Can the signed-in user read/write this area of this company?
-- Order: member override > role override > default. Admin can always do everything.
create or replace function gioco.can(p_company uuid, p_area text, p_action text)
returns boolean language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_role text;
  v_member uuid;
  v_level text;
begin
  select m.role, m.id into v_role, v_member from public.members m
   where m.company_id = p_company and m.user_id = auth.uid()
     and m.active and m.voided_at is null
   limit 1;
  if v_role is null then return false; end if;
  if v_role = 'admin' then return true; end if;

  select p.level into v_level from public.permissions p
   where p.company_id = p_company and p.member_id = v_member and p.area = p_area
     and p.page is null and p.voided_at is null
   order by p.updated_at desc limit 1;
  if v_level is null then
    select p.level into v_level from public.permissions p
     where p.company_id = p_company and p.role = v_role and p.area = p_area
       and p.page is null and p.voided_at is null
     order by p.updated_at desc limit 1;
  end if;
  v_level := coalesce(v_level, gioco.default_permission(v_role, p_area));

  return case p_action
    when 'read' then v_level in ('read', 'write')
    when 'write' then v_level = 'write'
    else false end;
end $$;
grant execute on function gioco.can(uuid, text, text) to authenticated;
grant execute on function gioco.my_role(uuid) to authenticated;

-- The "mould": prepares any business table.
create or replace function gioco.prepare_table_base(p_table text, p_area text, p_has_store boolean default false)
returns void language plpgsql as $$
declare
  t text := format('public.%I', p_table);
begin
  if p_table <> 'companies' then
    execute format('alter table %s add column if not exists company_id uuid not null references public.companies(id)', t);
    execute format('create index if not exists %I on %s (company_id)', p_table || '_company', t);
    -- source_key: where the record came from (e.g. its Firebase path).
    -- It is what makes the copy repeatable without duplicates.
    execute format('alter table %s add column if not exists source_key text', t);
    execute format('create unique index if not exists %I on %s (company_id, source_key)', p_table || '_source', t);
  end if;
  if p_has_store then
    execute format('alter table %s add column if not exists store_id uuid', t);
    execute format('alter table %s drop constraint if exists %I', t, p_table || '_store_same_company');
    -- the store must belong to the SAME company as the record
    execute format('alter table %s add constraint %I foreign key (company_id, store_id) references public.stores(company_id, id)',
                   t, p_table || '_store_same_company');
  end if;
  execute format('alter table %s add column if not exists voided_at timestamptz', t);
  execute format('alter table %s add column if not exists voided_by uuid', t);
  execute format('alter table %s add column if not exists created_at timestamptz not null default now()', t);
  execute format('alter table %s add column if not exists created_by uuid', t);
  execute format('alter table %s add column if not exists updated_at timestamptz not null default now()', t);
  execute format('alter table %s add column if not exists updated_by uuid', t);

  execute format('alter table %s enable row level security', t);
  execute format('revoke all on %s from anon, authenticated', t);
  execute format('grant select, insert, update on %s to authenticated', t);

  execute format('drop policy if exists can_read on %s', t);
  execute format('drop policy if exists can_insert on %s', t);
  execute format('drop policy if exists can_update on %s', t);
  if p_table = 'companies' then
    execute format('create policy can_read on %s for select to authenticated using (gioco.my_role(id) is not null)', t);
    execute format('create policy can_update on %s for update to authenticated using (gioco.can(id, %L, ''write'')) with check (gioco.can(id, %L, ''write''))', t, p_area, p_area);
  else
    execute format('create policy can_read on %s for select to authenticated using (gioco.can(company_id, %L, ''read''))', t, p_area);
    execute format('create policy can_insert on %s for insert to authenticated with check (gioco.can(company_id, %L, ''write''))', t, p_area);
    execute format('create policy can_update on %s for update to authenticated using (gioco.can(company_id, %L, ''write'')) with check (gioco.can(company_id, %L, ''write''))', t, p_area, p_area);
  end if;
  -- No DELETE policy: nobody deletes. The trigger stops even whoever bypasses RLS.

  execute format('drop trigger if exists trail on %s', t);
  execute format('create trigger trail before insert or update on %s for each row execute function gioco.t_trail()', t);
  execute format('drop trigger if exists audit on %s', t);
  execute format('create trigger audit after insert or update on %s for each row execute function gioco.t_audit()', t);
  execute format('drop trigger if exists block_delete on %s', t);
  execute format('create trigger block_delete before delete on %s for each row execute function gioco.t_block_delete()', t);
  execute format('drop trigger if exists block_truncate on %s', t);
  execute format('create trigger block_truncate before truncate on %s for each statement execute function gioco.t_block_delete()', t);

  insert into gioco.tables (table_name, area, has_store) values (p_table, p_area, p_has_store)
  on conflict (table_name) do update set area = excluded.area, has_store = excluded.has_store;
end $$;

-- Wrapper: external programs (service_role) read, insert and update; never delete.
create or replace function gioco.prepare_table(p_table text, p_area text, p_has_store boolean default false)
returns void language plpgsql as $$
begin
  perform gioco.prepare_table_base(p_table, p_area, p_has_store);
  execute format('revoke all on public.%I from service_role', p_table);
  execute format('grant select, insert, update on public.%I to service_role', p_table);
end $$;

-- Storage: area of each bucket. The Portuguese buckets stay mapped until
-- their files have been copied to the English ones.
create or replace function gioco.bucket_area(p_bucket text) returns text
language sql immutable as $$
  select case p_bucket when 'invoices' then 'suppliers'
                       when 'cash' then 'cash'
                       when 'store' then 'store'
                       when 'faturas' then 'suppliers'
                       when 'caixa' then 'cash'
                       when 'loja' then 'store' end
$$;

create or replace function gioco.company_from_path(p_name text) returns uuid
language plpgsql immutable as $$
begin
  return split_part(p_name, '/', 1)::uuid;
exception when others then
  return null;
end $$;

-- Text that goes into bcrypt (see 20261209120400): SHA-256("firebaseKey:PIN").
create or replace function gioco.pin_prehash(p_person uuid, p_pin text) returns text
language sql stable security definer set search_path = public, extensions as $$
  select encode(extensions.digest(
    coalesce((select substr(p.source_key, 9) from public.people p
              where p.id = p_person and p.source_key like 'pessoas/%'), p_person::text)
    || ':' || p_pin, 'sha256'), 'hex')
$$;
revoke all on function gioco.pin_prehash(uuid, text) from public;

create or replace function public.check_store_pin(p_person uuid, p_pin text) returns boolean
language plpgsql stable security definer set search_path = public, extensions as $$
declare
  h text; v_company uuid;
begin
  select company_id into v_company from public.people where id = p_person;
  if v_company is null or not gioco.can(v_company, 'store', 'read') then return false; end if;
  select pin_hash into h from public.store_pins
   where person_id = p_person and voided_at is null order by created_at desc limit 1;
  if h is null or p_pin !~ '^[0-9]{6}$' then return false; end if;
  return extensions.crypt(gioco.pin_prehash(p_person, p_pin), h) = h;
end $$;
revoke all on function public.check_store_pin(uuid, text) from public, anon;
grant execute on function public.check_store_pin(uuid, text) to authenticated;

create or replace function public.set_store_pin(p_person uuid, p_pin text) returns void
language plpgsql volatile security definer set search_path = public, extensions as $$
declare v_company uuid;
begin
  select company_id into v_company from public.people where id = p_person;
  if v_company is null or not gioco.can(v_company, 'team_sensitive', 'write') then
    raise exception 'Sem permissão para definir PINs.';
  end if;
  if p_pin !~ '^[0-9]{6}$' or p_pin in ('000000', '123456') or p_pin ~ '^(.)\\1{5}$' then
    raise exception 'PIN fraco ou inválido: têm de ser 6 dígitos, não sequenciais nem repetidos.';
  end if;
  update public.store_pins set voided_at = now() where person_id = p_person and voided_at is null;
  insert into public.store_pins (company_id, person_id, pin_hash, set_at)
  values (v_company, p_person, extensions.crypt(gioco.pin_prehash(p_person, p_pin), extensions.gen_salt('bf', 10)), now());
end $$;
revoke all on function public.set_store_pin(uuid, text) from public, anon;
grant execute on function public.set_store_pin(uuid, text) to authenticated;
`;

export const VIEWS = `
create view public.sales_by_day with (security_invoker = true) as
select company_id, store_id, business_day,
       sum(total_cents)::bigint as total_cents,
       count(*)::integer        as document_count
from public.sales_documents
where voided_at is null
group by company_id, store_id, business_day;

create view public.sales_by_month with (security_invoker = true) as
select company_id, store_id, to_char(business_day, 'YYYY-MM') as month,
       sum(total_cents)::bigint as total_cents,
       count(*)::integer        as document_count,
       count(distinct business_day)::integer as days
from public.sales_documents
where voided_at is null
group by company_id, store_id, to_char(business_day, 'YYYY-MM');

create view public.sales_by_week with (security_invoker = true) as
select company_id, store_id, date_trunc('week', business_day)::date as week_start,
       sum(total_cents)::bigint as total_cents, count(*)::integer as document_count
from public.sales_documents
where voided_at is null
group by company_id, store_id, date_trunc('week', business_day);

-- By hour and by shift only from documents that carry the closing time
-- (issued_at). The Firebase history does not have it per receipt: for that
-- period the by-hour figures live in sales_days.summary.
create view public.sales_by_hour with (security_invoker = true) as
select company_id, store_id, business_day,
       extract(hour from issued_at at time zone 'Europe/Lisbon')::integer as hour,
       sum(total_cents)::bigint as total_cents, count(*)::integer as document_count
from public.sales_documents
where voided_at is null and issued_at is not null
group by 1, 2, 3, 4;

create view public.sales_by_shift with (security_invoker = true) as
select v.company_id, v.store_id, v.business_day,
       case when extract(hour from v.issued_at at time zone 'Europe/Lisbon')
                 between 5 and coalesce((s.value ->> 'first_shift_end_hour')::int, 15) - 1
            then 1 else 2 end as shift,
       sum(v.total_cents)::bigint as total_cents, count(*)::integer as document_count
from public.sales_documents v
left join public.settings s
  on s.company_id = v.company_id and s.key = 'shifts' and s.voided_at is null
where v.voided_at is null and v.issued_at is not null
group by 1, 2, 3, 4;

create view public.cash_by_month with (security_invoker = true) as
select company_id, store_id,
       to_char(occurred_at at time zone 'Europe/Lisbon', 'YYYY-MM') as month,
       sum(case when type = 'in'  then amount_cents else 0 end)::bigint as in_cents,
       sum(case when type = 'out' then amount_cents else 0 end)::bigint as out_cents,
       count(*)::integer as transaction_count
from public.cash_transactions
where voided_at is null and occurred_at is not null
group by 1, 2, 3;

create view public.bank_by_month with (security_invoker = true) as
select t.company_id, a.code as account_code, to_char(t.booking_date, 'YYYY-MM') as month,
       sum(case when t.credit_debit = 'CRDT' then t.amount_cents else 0 end)::bigint as credits_cents,
       sum(case when t.credit_debit = 'DBIT' then t.amount_cents else 0 end)::bigint as debits_cents,
       count(*)::integer as transaction_count
from public.bank_transactions t
join public.bank_accounts a on a.id = t.account_id
where t.voided_at is null
group by 1, 2, 3;

create view public.costs_by_month with (security_invoker = true) as
select company_id, month, coalesce(pnl_category, 'uncategorized') as pnl_category,
       sum(coalesce(amount_cents, 0))::bigint as total_cents,
       count(*)::integer as record_count
from public.costs
where voided_at is null
group by 1, 2, 3;

grant select on public.sales_by_day, public.sales_by_month, public.sales_by_week,
  public.sales_by_hour, public.sales_by_shift, public.cash_by_month,
  public.bank_by_month, public.costs_by_month to authenticated, service_role;
`;
