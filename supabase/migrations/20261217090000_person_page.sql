-- =====================================================================
-- People: corrections, edit in table and the page of each person
--   · HR details and agreement of each member (member_details);
--   · items handed over with dates, and notes about a person;
--   · four permissions: documents, notes, items handed over, edit in table;
--   · one door to change someone (save_people): one person or many at once;
--     when it alters what someone can do, it is confirmed, as in change_access;
--   · on their own page each one sees everything about themselves but the notes,
--     and changes only their HR details, their password and their PIN.
-- =====================================================================

create or replace function gioco.permission_catalog()
returns table (pos int, permission text, theme text, scopes text[], needs text, admin_only boolean)
language sql immutable as $$
  values (1, 'add_employees', 'employees', array['on'], null::text, false),
         (2, 'import_employees', 'employees', array['on'], 'add_employees', false),
         (3, 'export_employees', 'employees', array['on'], null, false),
         (4, 'see_personal_info', 'employees', array['self','stores','company'], null, false),
         (5, 'edit_personal_info', 'employees', array['self','stores','company'], 'see_personal_info', false),
         (6, 'edit_profile_email', 'employees', array['self','stores','company'], 'see_personal_info', false),
         (7, 'edit_in_bulk', 'employees', array['stores','company'], null, false),
         (8, 'documents', 'employees', array['stores','company'], null, false),
         (9, 'notes', 'employees', array['stores','company'], null, false),
         (10, 'record_items', 'employees', array['stores','company'], null, false),
         (11, 'see_former', 'employees', array['stores','company'], null, false),
         (12, 'terminate', 'employees', array['stores','company'], null, false),
         (13, 'manage_admins', 'employees', array['on'], null, true)
$$;

-- ------------------------------------------------------------------ tables
create table public.member_details (id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id),
  id_number text, nif text, niss text, iban text, address text, emergency_contact text,
  contract_type text check (contract_type in ('permanent', 'fixed_term', 'uncertain_term', 'internship', 'service_provider')),
  weekly_hours numeric(5,2), gross_pay_cents bigint, meal_allowance_cents bigint);
select gioco.prepare_table('member_details', 'people');
create unique index member_details_one on public.member_details (member_id) where voided_at is null;

create table public.person_notes (id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id), body text not null, author_name text not null default '');
select gioco.prepare_table('person_notes', 'people');

alter table public.handed_items add column handed_on date not null default current_date, add column returned_on date;

do $f$ declare t text; begin
  foreach t in array array['member_details', 'person_notes'] loop
    execute format('revoke insert, update on public.%I from authenticated', t);
    execute format('drop policy if exists can_insert on public.%I', t);
    execute format('drop policy if exists can_update on public.%I', t);
  end loop;
end $f$;

-- ---------------------------------------------------------- who sees and does
create or replace function gioco.can_open(p_member uuid) returns boolean
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare b public.members; pe public.people;
begin
  select * into b from public.members where id = p_member and voided_at is null;
  if b.id is null or not gioco.i_see(b.id) then return false; end if;
  select * into pe from public.people where id = b.person_id;
  if pe.voided_at is not null then return false; end if;
  if b.id = (select id from gioco.me(b.company_id)) or coalesce(gioco.my_role(b.company_id) = 'admin', false) then return true; end if;
  if b.external then return false; end if;
  return (coalesce(pe.active, true) and (b.active or b.joined_at is null)) or gioco.can_on('see_former', b.id);
end $$;

-- What I can do to someone. On my own page, only what is mine to change.
create or replace function gioco.person_can(m public.members) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare me record; a public.members; v_mine boolean; v_admin boolean; v_edit boolean;
begin
  select * into me from gioco.me(m.company_id);
  select * into a from public.members where id = me.id;
  v_mine := coalesce(me.id = m.id, false);
  v_admin := coalesce(gioco.my_role(m.company_id) = 'admin', false);
  v_edit := gioco.can_on('edit_personal_info', m.id) and (not v_mine or v_admin);
  return jsonb_build_object(
    'see', v_mine or gioco.can_on('see_personal_info', m.id),
    'edit', v_edit,
    'hr', v_edit or v_mine,
    'email', not v_mine and gioco.can_on('edit_profile_email', m.id) and gioco.fits(a, m),
    'access', v_admin and not v_mine,
    'bulk', gioco.can_on('edit_in_bulk', m.id),
    'documents', gioco.can_on('documents', m.id) and (not v_mine or v_admin),
    'see_documents', v_mine or gioco.can_on('documents', m.id),
    'items', gioco.can_on('record_items', m.id) and (not v_mine or v_admin),
    'see_items', v_mine or gioco.can_on('record_items', m.id),
    'notes', not v_mine and gioco.can_on('notes', m.id),
    'invite', gioco.can_invite(m.id),
    'pin', v_admin and not v_mine and m.active and m.joined_at is not null and m.person_id is not null,
    'deactivate', not v_mine and m.joined_at is not null and gioco.can_on('terminate', m.id));
end $$;

create or replace function gioco.person_fields(m public.members) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('email', coalesce(m.email, ''), 'phone', coalesce(m.phone, ''), 'start', coalesce(pe.hire_date::text, ''),
    'id_number', coalesce(d.id_number, ''), 'nif', coalesce(d.nif, ''), 'niss', coalesce(d.niss, ''), 'iban', coalesce(d.iban, ''),
    'address', coalesce(d.address, ''), 'emergency_contact', coalesce(d.emergency_contact, ''),
    'contract_type', coalesce(d.contract_type, ''), 'weekly_hours', coalesce(trim_scale(d.weekly_hours)::text, ''),
    'gross_pay', coalesce(to_char(d.gross_pay_cents / 100.0, 'FM99999990.00'), ''),
    'meal_allowance', coalesce(to_char(d.meal_allowance_cents / 100.0, 'FM99999990.00'), ''))
    from (select 1) x left join public.people pe on pe.id = m.person_id
    left join public.member_details d on d.member_id = m.id and d.voided_at is null
$$;

create or replace function gioco.person_data(m public.members) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare c jsonb := gioco.person_can(m); i gioco.invites;
begin
  select * into i from gioco.invites x where x.member_id = m.id and x.cancelled_at is null and x.accepted_at is null order by x.sent_at desc limit 1;
  return jsonb_build_object('id', m.id, 'name', m.name, 'is_me', m.id = (select id from gioco.me(m.company_id)),
    'is_admin', m.role = 'admin', 'can', c, 'only_pin', m.user_id is null and m.email is null,
    'status', case when m.active then 'active' when m.joined_at is not null then 'deactivated' when i.id is not null then 'invited' else 'notInvited' end,
    'invite', case when i.id is not null and m.joined_at is null then jsonb_build_object('sent', i.sent_at, 'expires', i.expires_at, 'failed', i.failed_at) end,
    'role_id', gioco.role_of(m), 'role_name', (select r.name from public.roles r where r.id = gioco.role_of(m)),
    'all_stores', m.all_stores or m.role = 'admin',
    'stores', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name) order by s.name), '[]'::jsonb)
                 from public.member_stores x join public.stores s on s.id = x.store_id where x.member_id = m.id and x.voided_at is null),
    'start', (select p.hire_date from public.people p where p.id = m.person_id),
    'fields', case when (c ->> 'see')::boolean then gioco.person_fields(m) end,
    'custom', case when (c ->> 'see')::boolean then (select coalesce(jsonb_object_agg(v.field_id, v.value), '{}'::jsonb)
                from public.custom_values v where v.member_id = m.id and v.voided_at is null) end);
end $$;

create or replace function gioco.company_fields(p_company uuid) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'title', f.title, 'type', f.type, 'options', f.options,
    'required', f.required) order by f.created_at, f.id), '[]'::jsonb)
    from public.custom_fields f where f.company_id = p_company and f.voided_at is null
$$;

-- The page of one person; without p_member, one's own.
create or replace function public.person_page(p_company uuid, p_member uuid default null) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare m public.members; me record; d jsonb;
begin
  select * into me from gioco.me(p_company);
  select * into m from public.members where id = coalesce(p_member, me.id) and company_id = p_company and voided_at is null;
  if me.id is null or m.id is null or not gioco.can_open(m.id) then raise exception 'forbidden' using errcode = '42501'; end if;
  d := gioco.person_data(m);
  return d || jsonb_build_object('by_pin', me.by_pin, 'has_pin', m.person_id is not null,
    'custom_fields', case when (d #>> '{can,see}')::boolean then gioco.company_fields(p_company) else '[]'::jsonb end,
    'items', case when (d #>> '{can,see_items}')::boolean then
      (select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'name', h.name, 'handed', h.handed_on, 'returned', h.returned_on)
          order by h.returned_on is not null, h.handed_on, h.created_at), '[]'::jsonb)
         from public.handed_items h where h.member_id = m.id and h.voided_at is null) end,
    'notes', case when (d #>> '{can,notes}')::boolean then
      (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'body', n.body, 'author', n.author_name, 'at', n.created_at) order by n.created_at desc), '[]'::jsonb)
         from public.person_notes n where n.member_id = m.id and n.voided_at is null) end);
end $$;

-- The people to edit in a table: only the ones I can edit that way.
create or replace function public.people_table(p_company uuid, p_members uuid[]) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if gioco.my_grant(p_company, 'edit_in_bulk') = '' then raise exception 'forbidden' using errcode = '42501'; end if;
  return jsonb_build_object('custom_fields', gioco.company_fields(p_company),
    'people', (select coalesce(jsonb_agg(gioco.person_data(m) order by gioco.normalize_name(m.name)), '[]'::jsonb) from public.members m
      where m.id = any (p_members) and m.company_id = p_company and gioco.can_open(m.id) and gioco.can_on('edit_in_bulk', m.id)));
end $$;

-- ---------------------------------------------------------------- saving
create or replace function gioco.valid_iban(p text) returns boolean language plpgsql immutable as $$
declare s text; c text; r int := 0;
begin
  if p !~ '^[A-Z]{2}[0-9]{2}[A-Z0-9]{8,30}$' then return false; end if;
  s := substr(p, 5) || left(p, 4);
  foreach c in array string_to_array(s, null) loop
    r := case when c ~ '[0-9]' then (r * 10 + c::int) % 97 else (r * 100 + ascii(c) - 55) % 97 end;
  end loop;
  return r = 1;
end $$;

create or replace function gioco.detail_keys() returns text[] language sql immutable as $$
  select array['id_number', 'nif', 'niss', 'iban', 'address', 'emergency_contact', 'contract_type', 'weekly_hours', 'gross_pay', 'meal_allowance']
$$;
create or replace function gioco.hr_keys() returns text[] language sql immutable as $$
  select array['id_number', 'nif', 'niss', 'iban', 'address', 'emergency_contact']
$$;
-- The value as it is kept; empty is null; invalid_nif, invalid_iban…
create or replace function gioco.clean_detail(k text, p text) returns text language plpgsql immutable as $$
declare v text := nullif(trim(coalesce(p, '')), '');
begin
  if v is null then return null; end if;
  if k in ('nif', 'niss') then v := regexp_replace(v, '[\s.-]', '', 'g'); end if;
  if k = 'iban' then v := upper(regexp_replace(v, '\s', '', 'g')); end if;
  if length(v) > 300 or (k = 'nif' and v !~ '^[0-9]{9}$') or (k = 'niss' and v !~ '^[0-9]{11}$') or (k = 'iban' and not gioco.valid_iban(v))
     or (k = 'contract_type' and v not in ('permanent', 'fixed_term', 'uncertain_term', 'internship', 'service_provider'))
     or (k = 'weekly_hours' and (v !~ '^[0-9]{1,3}(\.[0-9]{1,2})?$' or v::numeric > 168))
     or (k in ('gross_pay', 'meal_allowance') and v !~ '^[0-9]{1,7}(\.[0-9]{1,2})?$') then
    raise exception 'invalid_%', k;
  end if;
  return v;
end $$;
-- p: only the keys to change.
create or replace function gioco.save_details(p_member uuid, p jsonb) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare v jsonb := '{}'; k text;
begin
  for k in select jsonb_object_keys(coalesce(p, '{}'::jsonb)) loop
    if not k = any (gioco.detail_keys()) then raise exception 'invalid_detail'; end if;
    v := v || jsonb_build_object(k, gioco.clean_detail(k, p ->> k));
  end loop;
  if v = '{}'::jsonb then return; end if;
  insert into public.member_details (company_id, member_id) select company_id, id from public.members
   where id = p_member and not exists (select 1 from public.member_details where member_id = p_member and voided_at is null);
  update public.member_details set
    id_number = case when v ? 'id_number' then v ->> 'id_number' else id_number end,
    nif = case when v ? 'nif' then v ->> 'nif' else nif end,
    niss = case when v ? 'niss' then v ->> 'niss' else niss end,
    iban = case when v ? 'iban' then v ->> 'iban' else iban end,
    address = case when v ? 'address' then v ->> 'address' else address end,
    emergency_contact = case when v ? 'emergency_contact' then v ->> 'emergency_contact' else emergency_contact end,
    contract_type = case when v ? 'contract_type' then v ->> 'contract_type' else contract_type end,
    weekly_hours = case when v ? 'weekly_hours' then (v ->> 'weekly_hours')::numeric else weekly_hours end,
    gross_pay_cents = case when v ? 'gross_pay' then round((v ->> 'gross_pay')::numeric * 100)::bigint else gross_pay_cents end,
    meal_allowance_cents = case when v ? 'meal_allowance' then round((v ->> 'meal_allowance')::numeric * 100)::bigint else meal_allowance_cents end
   where member_id = p_member and voided_at is null;
end $$;

-- The email of someone, which is also what they sign in with.
create or replace function gioco.change_email(m public.members, p_email text) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare v text := nullif(lower(trim(coalesce(p_email, ''))), '');
begin
  if v is not distinct from m.email then return; end if;
  if v is null and (m.user_id is not null or m.phone is null) then raise exception 'needs_contact'; end if;
  if v !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or length(v) > 200 or v like '%@staff.invalid' then raise exception 'invalid_email'; end if;
  if exists (select 1 from public.members where company_id = m.company_id and voided_at is null and id <> m.id and (email = v
       or user_id = (select id from auth.users where email = v))) then raise exception 'email_taken'; end if;
  if m.user_id is not null then
    -- An account that is also of another company is not ours to change.
    if exists (select 1 from public.members where user_id = m.user_id and id <> m.id) then raise exception 'forbidden' using errcode = '42501'; end if;
    if exists (select 1 from auth.users where email = v and id <> m.user_id) then raise exception 'email_taken'; end if;
    update auth.users set email = v where id = m.user_id;
    if to_regclass('auth.identities') is not null then
      execute 'update auth.identities set identity_data = identity_data || jsonb_build_object(''email'', $1::text) where user_id = $2 and provider = ''email'''
        using v, m.user_id;
    end if;
  end if;
  update public.members set email = v where id = m.id;
  -- The invitation went to the old one.
  update gioco.invites set cancelled_at = now() where member_id = m.id and accepted_at is null and cancelled_at is null;
end $$;

create or replace function gioco.save_custom(m public.members, p jsonb) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare e record; f public.custom_fields; v text;
begin
  for e in select key, value from jsonb_each_text(p) loop
    select * into f from public.custom_fields where id = e.key::uuid and company_id = m.company_id and voided_at is null;
    if f.id is null then raise exception 'field_not_found'; end if;
    v := nullif(trim(coalesce(e.value, '')), '');
    if v is null and f.required then raise exception 'needs_field'; end if;
    if v is not null and not gioco.valid_value(f, v) then raise exception 'invalid_field'; end if;
    if v is null then
      update public.custom_values set voided_at = now() where member_id = m.id and field_id = f.id and voided_at is null;
    else
      update public.custom_values set value = v where member_id = m.id and field_id = f.id and voided_at is null and value <> v;
      if not exists (select 1 from public.custom_values where member_id = m.id and field_id = f.id and voided_at is null) then
        insert into public.custom_values (company_id, member_id, field_id, value) values (m.company_id, m.id, f.id, v);
      end if;
    end if;
  end loop;
end $$;

-- p: only what changes — email, phone, start, the details, custom{}, role, all_stores + stores[].
create or replace function gioco.save_person(p_company uuid, p_member uuid, p jsonb, p_bulk boolean) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare m public.members; me public.members; c jsonb; k text; v text; v_role uuid; v_all boolean; v_stores jsonb;
begin
  select * into m from public.members where id = p_member and company_id = p_company and voided_at is null;
  if m.id is null or not gioco.can_open(m.id) then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into me from public.members where id = (select id from gioco.me(p_company));
  c := gioco.person_can(m);
  if p_bulk and not (c ->> 'bulk')::boolean then raise exception 'forbidden' using errcode = '42501'; end if;
  for k in select jsonb_object_keys(p) loop
    if not coalesce((c ->> case when k = any (gioco.hr_keys()) then 'hr'
        when k in ('phone', 'start', 'custom') or k = any (gioco.detail_keys()) then 'edit'
        when k = 'email' then 'email'
        when k in ('role', 'stores', 'all_stores') then 'access' else '' end)::boolean, false) then
      raise exception 'forbidden' using errcode = '42501'; end if;
  end loop;

  if p ? 'phone' then
    v := nullif(trim(coalesce(p ->> 'phone', '')), '');
    if v !~ '^\+?[0-9 ().-]{6,25}$' then raise exception 'invalid_phone'; end if;
    if v is null and coalesce(nullif(trim(p ->> 'email'), ''), m.email) is null then raise exception 'needs_contact'; end if;
    if v is distinct from m.phone then
      update public.members set phone = v where id = m.id;
      if m.email is null then update gioco.invites set cancelled_at = now() where member_id = m.id and accepted_at is null and cancelled_at is null; end if;
    end if;
  end if;
  if p ? 'email' then
    select * into m from public.members where id = p_member;
    perform gioco.change_email(m, p ->> 'email');
    select * into m from public.members where id = p_member;
    if not gioco.fits(me, m) then raise exception 'more_than_you' using errcode = '42501'; end if;
  end if;
  if p ? 'start' then
    if m.person_id is null then raise exception 'invalid_start'; end if;
    begin
      update public.people set hire_date = nullif(p ->> 'start', '')::date where id = m.person_id;
    exception when sqlstate '22007' or sqlstate '22008' then raise exception 'invalid_start'; end;
  end if;
  perform gioco.save_details(m.id, (select jsonb_object_agg(key, value) from jsonb_each(p) where key = any (gioco.detail_keys())));
  if p ? 'custom' then perform gioco.save_custom(m, p -> 'custom'); end if;

  if p ?| array['role', 'stores', 'all_stores'] then
    v_role := coalesce((p ->> 'role')::uuid, gioco.role_of(m));
    if m.role = 'admin' or v_role = gioco.role_by_key(p_company, 'administrator') then
      if p ?| array['stores', 'all_stores'] then raise exception 'is_admin' using errcode = '42501'; end if;
      perform gioco.change_role_of(p_company, v_role, array[m.id]);
    else
      v_all := coalesce((p ->> 'all_stores')::boolean, case when p ? 'stores' then false else m.all_stores end);
      v_stores := coalesce(p -> 'stores', (select coalesce(jsonb_agg(store_id), '[]'::jsonb) from public.member_stores where member_id = m.id and voided_at is null));
      if not v_all and jsonb_array_length(v_stores) = 0 and p ?| array['stores', 'all_stores'] then raise exception 'needs_store'; end if;
      perform gioco.change_person(p_company, jsonb_build_object('member', m.id, 'role', v_role, 'all_stores', v_all, 'stores', v_stores,
        'exceptions', (select coalesce(jsonb_object_agg(permission, value), '{}'::jsonb) from public.grants where member_id = m.id and voided_at is null)));
    end if;
  end if;
end $$;

-- p_change: {changes: [{member, fields{}}], bulk}. All or nothing. Confirmed as in change_access.
create or replace function public.save_people(p_company uuid, p_change jsonb, p_confirm text default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare v_before jsonb; v_diff jsonb; e jsonb; v_name text;
begin
  if not exists (select 1 from gioco.me(p_company)) then raise exception 'forbidden' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('access:' || p_company::text, 0));
  v_before := gioco.access_snapshot(p_company);
  begin
    for e in select * from jsonb_array_elements(p_change -> 'changes') loop
      begin
        perform gioco.save_person(p_company, (e ->> 'member')::uuid, e -> 'fields', coalesce((p_change ->> 'bulk')::boolean, false));
      exception when others then
        select name into v_name from public.members where id = (e ->> 'member')::uuid and gioco.can_open(id);
        raise exception using message = sqlerrm, errcode = sqlstate, detail = coalesce(v_name, '');
      end;
    end loop;
    v_diff := gioco.access_diff(v_before, gioco.access_snapshot(p_company));
    if v_diff <> '[]'::jsonb and p_confirm is distinct from md5(v_diff::text) then
      raise exception 'confirm' using errcode = 'GC001';
    end if;
  exception when sqlstate 'GC001' then
    return jsonb_build_object('saved', false, 'changes', v_diff, 'confirm', md5(v_diff::text));
  end;
  return jsonb_build_object('saved', true);
end $$;

-- ------------------------------------------------------------ items and notes
create or replace function public.hand_item(p_member uuid, p_name text, p_on date default current_date) returns uuid
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare m public.members; v_id uuid;
begin
  select * into m from public.members where id = p_member and voided_at is null;
  if m.id is null or not gioco.can_open(m.id) or not (gioco.person_can(m) ->> 'items')::boolean then raise exception 'forbidden' using errcode = '42501'; end if;
  if trim(coalesce(p_name, '')) = '' or length(p_name) > 120 or p_on is null then raise exception 'invalid_item'; end if;
  insert into public.handed_items (company_id, member_id, name, handed_on) values (m.company_id, m.id, trim(p_name), p_on) returning id into v_id;
  return v_id;
end $$;
create or replace function public.return_item(p_item uuid, p_on date default current_date) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare m public.members;
begin
  select x.* into m from public.handed_items h join public.members x on x.id = h.member_id where h.id = p_item and h.voided_at is null and h.returned_on is null;
  if m.id is null or not gioco.can_open(m.id) or not (gioco.person_can(m) ->> 'items')::boolean then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.handed_items set returned_on = p_on where id = p_item;
end $$;
create or replace function public.add_note(p_member uuid, p_body text) returns uuid
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare m public.members; v_id uuid;
begin
  select * into m from public.members where id = p_member and voided_at is null;
  if m.id is null or not gioco.can_open(m.id) or not (gioco.person_can(m) ->> 'notes')::boolean then raise exception 'forbidden' using errcode = '42501'; end if;
  if trim(coalesce(p_body, '')) = '' or length(p_body) > 4000 then raise exception 'invalid_note'; end if;
  insert into public.person_notes (company_id, member_id, body, author_name)
  values (m.company_id, m.id, trim(p_body), (select x.name from public.members x where x.id = (select id from gioco.me(m.company_id)))) returning id into v_id;
  return v_id;
end $$;

-- -------------------------------------------------------------------- PIN
create or replace function gioco.weak_pin(p text) returns boolean language sql immutable as $$
  select p is null or p !~ '^[0-9]{6}$' or p in ('000000', '123456') or p ~ '^(.)\1{5}$'
$$;
create or replace function gioco.put_pin(p_company uuid, p_person uuid, p_pin text) returns void
language plpgsql volatile security definer set search_path = public, extensions, pg_temp as $$
begin
  update public.store_pins set voided_at = now() where person_id = p_person and voided_at is null;
  insert into public.store_pins (company_id, person_id, pin_hash, set_at)
  values (p_company, p_person, extensions.crypt(gioco.pin_prehash(p_person, p_pin), extensions.gen_salt('bf', 10)), now());
end $$;
-- Born here and not kept anywhere, only its hash: it is seen this once.
create or replace function gioco.give_pin(p_company uuid, p_person uuid) returns text
language plpgsql volatile security definer set search_path = public, extensions, pg_temp as $$
declare v text;
begin
  loop
    v := lpad((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint % 1000000)::text, 6, '0');
    exit when not gioco.weak_pin(v);
  end loop;
  perform gioco.put_pin(p_company, p_person, v);
  return v;
end $$;
create or replace function public.new_pin(p_member uuid) returns text
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare m public.members;
begin
  select * into m from public.members where id = p_member and voided_at is null;
  if m.id is null or not gioco.can_open(m.id) or not (gioco.person_can(m) ->> 'pin')::boolean then raise exception 'forbidden' using errcode = '42501'; end if;
  return gioco.give_pin(m.company_id, m.person_id);
end $$;
create or replace function public.set_my_pin(p_company uuid, p_pin text) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare m public.members;
begin
  select * into m from public.members where id = (select id from gioco.me(p_company));
  if m.person_id is null then raise exception 'forbidden' using errcode = '42501'; end if;
  if gioco.weak_pin(p_pin) then raise exception 'invalid_pin'; end if;
  perform gioco.put_pin(p_company, m.person_id, p_pin);
end $$;

-- ------------------------------------------------------------ stores at once
create or replace function gioco.add_to_store(p_company uuid, p_store uuid, p_members uuid[]) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare m public.members; i uuid; v_before jsonb; v_names jsonb;
begin
  if not exists (select 1 from public.stores where id = p_store and company_id = p_company and voided_at is null) then raise exception 'store_not_found'; end if;
  foreach i in array p_members loop
    select * into m from public.members where id = i and company_id = p_company and voided_at is null;
    if m.id is null then raise exception 'member_not_found'; end if;
    if m.id = (select id from gioco.me(p_company)) then raise exception 'own_access' using errcode = '42501'; end if;
    if m.role = 'admin' or m.all_stores or exists (select 1 from public.member_stores where member_id = m.id and store_id = p_store and voided_at is null) then continue; end if;
    select coalesce(jsonb_agg(s.name order by s.name), '[]'::jsonb) into v_before from public.member_stores x join public.stores s on s.id = x.store_id where x.member_id = m.id and x.voided_at is null;
    insert into public.member_stores (company_id, member_id, store_id) values (p_company, m.id, p_store);
    select coalesce(jsonb_agg(s.name order by s.name), '[]'::jsonb) into v_names from public.member_stores x join public.stores s on s.id = x.store_id where x.member_id = m.id and x.voided_at is null;
    perform gioco.log_access(p_company, 'stores_changed', m.role_id, m.id, jsonb_build_object('all_stores', false, 'names', v_before), jsonb_build_object('all_stores', false, 'names', v_names));
  end loop;
end $$;

-- ------------------------------------------------------------- accepting
drop function public.invite_accept(text, uuid);
create or replace function public.invite_accept(p_hash text, p_user uuid default null, p_details jsonb default null) returns jsonb
language plpgsql volatile security definer set search_path = public, extensions, pg_temp as $$
declare i gioco.invites; m public.members; v_user uuid; k text;
begin
  perform pg_advisory_xact_lock(hashtextextended('invite:' || (select member_id from gioco.invites where token_hash = p_hash)::text, 0));
  select * into i from gioco.valid_invite(p_hash);
  if i.id is null then return jsonb_build_object('status', 'invalid'); end if;
  select * into m from public.members where id = i.member_id;
  if m.hr_by = 'person' then -- what they filled in has to be right before the invitation is spent
    for k in select jsonb_object_keys(coalesce(p_details, '{}'::jsonb)) loop
      if not k = any (gioco.hr_keys()) then return jsonb_build_object('status', 'invalid_detail'); end if;
      begin perform gioco.clean_detail(k, p_details ->> k);
      exception when others then return jsonb_build_object('status', 'invalid_' || k); end;
    end loop;
  end if;
  if m.email is not null then
    select id into v_user from auth.users where email = m.email;
    if v_user is null then raise exception 'no account'; end if;
    if gioco.account_in_use(m.email) and p_user is distinct from v_user then return jsonb_build_object('status', 'sign_in'); end if;
    if exists (select 1 from public.members where company_id = m.company_id and user_id = v_user) then return jsonb_build_object('status', 'invalid'); end if;
  end if;
  update public.members set user_id = v_user, active = true where id = m.id;
  update gioco.invites set accepted_at = now() where id = i.id;
  if m.hr_by = 'person' then perform gioco.save_details(m.id, p_details); end if;
  return jsonb_build_object('status', 'ok', 'pin', gioco.give_pin(m.company_id, m.person_id));
end $$;

-- ------------------------------------------------- what already existed
do $f$
declare d text; n text;
  fix text[][] := array[
    ['gioco.make_invite(uuid)', 'make_interval(days => (select invite_days from public.companies where id = m.company_id))', 'interval ''7 days'''],
    ['public.change_access(uuid, jsonb, text)', 'else raise exception ''invalid_change'';', 'when ''add_store'' then perform gioco.add_to_store(p_company, (p_change ->> ''store'')::uuid,
        (select coalesce(array_agg(x::uuid order by x), ''{}'') from jsonb_array_elements_text(p_change -> ''members'') x));
      else raise exception ''invalid_change'';'],
    ['public.add_person(uuid, jsonb)', 'insert into public.handed_items', 'perform gioco.save_details(v_id, p -> ''details'');
  insert into public.handed_items'],
    ['public.access_overview(uuid)', '''invite_days'', (select invite_days from public.companies where id = p_company)', '''can_bulk'', gioco.my_grant(p_company, ''edit_in_bulk'') <> '''''],
    ['public.access_overview(uuid)', '''can_invite'', v_add', '''can_deactivate'', m.id <> v_me and m.joined_at is not null and gioco.can_on(''terminate'', m.id),
        ''can_bulk'', gioco.can_on(''edit_in_bulk'', m.id),
        ''can_invite'', v_add']];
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
do $f$ declare f text; begin
  foreach f in array array['public.person_page(uuid, uuid)', 'public.people_table(uuid, uuid[])', 'public.save_people(uuid, jsonb, text)',
      'public.hand_item(uuid, text, date)', 'public.return_item(uuid, date)', 'public.add_note(uuid, text)', 'public.new_pin(uuid)', 'public.set_my_pin(uuid, text)'] loop
    execute 'revoke all on function ' || f || ' from public, anon';
    execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
  revoke all on function public.invite_accept(text, uuid, jsonb) from public, anon, authenticated;
  grant execute on function public.invite_accept(text, uuid, jsonb) to service_role;
end $f$;
do $f$ declare r record; begin
  for r in select oid::regprocedure as f from pg_proc where pronamespace = 'gioco'::regnamespace and proname in (
    'can_open', 'person_can', 'person_fields', 'person_data', 'company_fields', 'save_details', 'change_email', 'save_custom', 'save_person',
    'put_pin', 'give_pin', 'add_to_store') loop
    execute format('revoke all on function %s from public', r.f);
  end loop;
end $f$;
