-- =====================================================================
-- People, steps 1 and 2: the list and Add person
--   · a person added is not active until they accept the invitation;
--   · the invitation is a link, valid for companies.invite_days, spent once;
--     only the hash of its code is kept;
--   · whoever is not an administrator only adds people with less or the same
--     access as their own, in their own stores;
--   · the list has saved views, and the administrator sets the default one;
--   · the company has its own fields (custom_fields).
-- =====================================================================

alter table public.companies add column invite_days int not null default 7 check (invite_days between 1 and 60);
alter table public.people add column first_name text, add column last_name text;
alter table public.members
  add column phone text,
  add column joined_at timestamptz, -- when they accepted; empty = not yet
  add column hr_by text not null default 'later' check (hr_by in ('person', 'me', 'later')); -- who fills in the HR details
update public.members set joined_at = created_at;

create or replace function gioco.t_member_joined() returns trigger language plpgsql as $$
begin
  if new.active and new.joined_at is null then new.joined_at := now(); end if;
  return new;
end $$;
create trigger member_joined before insert or update on public.members for each row execute function gioco.t_member_joined();

-- Not a table of the API: written and read by the functions below.
create table gioco.invites (id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id), token_hash text not null unique,
  issued_by uuid not null references public.members(id), sent_at timestamptz not null default now(),
  expires_at timestamptz not null, accepted_at timestamptz, cancelled_at timestamptz,
  failed_at timestamptz); -- the email came back
create index invites_member on gioco.invites (member_id, sent_at desc);
revoke all on gioco.invites from public, anon, authenticated, service_role;
alter table gioco.invites enable row level security;

create table public.custom_fields (id uuid primary key default gen_random_uuid(), title text not null,
  type text not null check (type in ('text', 'long_text', 'date', 'number', 'choice')),
  options jsonb not null default '[]', required boolean not null default false);
select gioco.prepare_table('custom_fields', 'people');
create unique index custom_fields_title on public.custom_fields (company_id, lower(title)) where voided_at is null;

create table public.custom_values (id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id), field_id uuid not null references public.custom_fields(id), value text not null);
select gioco.prepare_table('custom_values', 'people');
create unique index custom_values_one on public.custom_values (member_id, field_id) where voided_at is null;

create table public.handed_items (id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id), name text not null);
select gioco.prepare_table('handed_items', 'people');

create table public.people_views (id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id), name text not null, config jsonb not null default '{}',
  is_default boolean not null default false);
select gioco.prepare_table('people_views', 'people');
create unique index people_views_default on public.people_views (company_id) where is_default and voided_at is null;

do $f$ declare t text; begin
  foreach t in array array['custom_fields', 'custom_values', 'handed_items', 'people_views'] loop
    execute format('revoke insert, update on public.%I from authenticated', t);
    execute format('drop policy if exists can_insert on public.%I', t);
    execute format('drop policy if exists can_update on public.%I', t);
  end loop;
end $f$;

-- Whoever was invited by email will sign in with a password: their access is
-- not the one of a PIN, even before they accept.
do $f$ declare d text; n text; begin
  d := pg_get_functiondef('gioco.member_grant(uuid, text)'::regprocedure);
  n := replace(d, 'if m.user_id is null and v <>', 'if m.user_id is null and m.email is null and v <>');
  if n = d then raise exception 'member_grant changed'; end if;
  execute n;
  d := pg_get_functiondef('gioco.member_sees(public.members, public.members)'::regprocedure);
  n := replace(d, 'if a.user_id is null then', 'if a.user_id is null and a.email is null then');
  if n = d then raise exception 'member_sees changed'; end if;
  execute n;
  d := pg_get_functiondef('public.set_account_active(uuid, boolean)'::regprocedure);
  n := replace(d, 'if p_active and m.person_id', 'if m.joined_at is null then raise exception ''not_joined''; end if; if p_active and m.person_id');
  if n = d then raise exception 'set_account_active changed'; end if;
  execute n;
end $f$;

-- ------------------------------------------------ what one can give to others
-- Is an access (visibility and permissions) within the one of member a?
create or replace function gioco.within(a public.members, p_visibility text, p_grants jsonb) returns boolean
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v text; e record;
begin
  if a.role = 'admin' then return true; end if;
  select visibility into v from public.roles where id = a.role_id;
  if not (v = 'company' or p_visibility = 'self' or (v = 'stores' and p_visibility = 'stores')) then return false; end if;
  for e in select key, value from jsonb_each_text(p_grants) loop
    if gioco.value_rank(e.value) > gioco.value_rank(gioco.member_grant(a.id, e.key)) then return false; end if;
  end loop;
  return true;
end $$;
create or replace function gioco.can_give_role(a public.members, r public.roles) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select r.key is distinct from 'administrator' and gioco.within(a, r.visibility, gioco.role_grants(r.id))
$$;
-- Has b, all included, no more access than a?
create or replace function gioco.fits(a public.members, b public.members) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select a.company_id = b.company_id and a.active and a.voided_at is null and (a.role = 'admin' or (b.role <> 'admin'
    and gioco.within(a, (select visibility from public.roles where id = b.role_id),
      (select jsonb_object_agg(c.permission, gioco.member_grant(b.id, c.permission)) from gioco.permission_catalog() c))
    and (a.all_stores or (not b.all_stores and not exists (select 1 from public.member_stores y where y.member_id = b.id and y.voided_at is null
      and not exists (select 1 from public.member_stores x where x.member_id = a.id and x.store_id = y.store_id and x.voided_at is null))))))
$$;
create or replace function gioco.can_invite(p_member uuid) returns boolean
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare b public.members; a public.members;
begin
  select * into b from public.members where id = p_member and voided_at is null and joined_at is null;
  if b.id is null or gioco.my_grant(b.company_id, 'add_employees') = '' or not gioco.i_see(b.id) then return false; end if;
  select * into a from public.members where id = (select id from gioco.me(b.company_id));
  return gioco.fits(a, b);
end $$;

-- -------------------------------------------------------------- invitations
-- The code of the link, seen only here; the previous link stops working.
create or replace function gioco.make_invite(p_member uuid) returns text
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare m public.members; v text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  select * into m from public.members where id = p_member;
  update gioco.invites set cancelled_at = now() where member_id = m.id and accepted_at is null and cancelled_at is null;
  insert into gioco.invites (member_id, token_hash, issued_by, expires_at)
  values (m.id, encode(sha256(convert_to(v, 'utf8')), 'hex'), (select id from gioco.me(m.company_id)),
          now() + make_interval(days => (select invite_days from public.companies where id = m.company_id)));
  return v;
end $$;
create or replace function public.invite_person(p_member uuid) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('invite:' || p_member::text, 0));
  if not gioco.can_invite(p_member) then raise exception 'forbidden' using errcode = '42501'; end if;
  return (select jsonb_build_object('token', gioco.make_invite(m.id), 'name', m.name, 'email', m.email, 'phone', m.phone)
            from public.members m where m.id = p_member);
end $$;

-- An account of someone, already in use: only they can tie it to a company.
create or replace function gioco.account_in_use(p_email text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from auth.users u where u.email = lower(p_email)
    and (u.last_sign_in_at is not null or exists (select 1 from public.members m where u.id in (m.user_id, m.pin_user_id))))
$$;
create or replace function gioco.valid_invite(p_hash text) returns gioco.invites
language sql stable security definer set search_path = public, pg_temp as $$
  select i.* from gioco.invites i join public.members m on m.id = i.member_id join public.members by_m on by_m.id = i.issued_by
    join public.people p on p.id = m.person_id join public.companies c on c.id = m.company_id
   where i.token_hash = p_hash and i.accepted_at is null and i.cancelled_at is null and i.expires_at > now()
     and m.joined_at is null and m.voided_at is null and p.active and p.voided_at is null and c.active and c.voided_at is null
     and gioco.fits(by_m, m) -- who invited still could
$$;
-- The sign-in Worker shows the invitation with this one, and spends it with the next.
create or replace function public.invite_open(p_hash text) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('name', m.name, 'email', m.email, 'company', c.name, 'language', c.language, 'hr', m.hr_by = 'person',
           'has_account', m.email is not null and gioco.account_in_use(m.email))
    from gioco.valid_invite(p_hash) i join public.members m on m.id = i.member_id join public.companies c on c.id = m.company_id
$$;
create or replace function public.invite_accept(p_hash text, p_user uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = public, extensions, pg_temp as $$
declare i gioco.invites; m public.members; v_user uuid; v_pin text;
begin
  perform pg_advisory_xact_lock(hashtextextended('invite:' || (select member_id from gioco.invites where token_hash = p_hash)::text, 0));
  select * into i from gioco.valid_invite(p_hash);
  if i.id is null then return jsonb_build_object('status', 'invalid'); end if;
  select * into m from public.members where id = i.member_id;
  if m.email is not null then
    select id into v_user from auth.users where email = m.email;
    if v_user is null then raise exception 'no account'; end if;
    if gioco.account_in_use(m.email) and p_user is distinct from v_user then return jsonb_build_object('status', 'sign_in'); end if;
    if exists (select 1 from public.members where company_id = m.company_id and user_id = v_user) then return jsonb_build_object('status', 'invalid'); end if;
  end if;
  update public.members set user_id = v_user, active = true where id = m.id;
  update gioco.invites set accepted_at = now() where id = i.id;
  loop -- the PIN is born here and is not kept anywhere, only its hash
    v_pin := lpad((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint % 1000000)::text, 6, '0');
    exit when v_pin not in ('000000', '123456') and v_pin !~ '^(.)\1{5}$';
  end loop;
  update public.store_pins set voided_at = now() where person_id = m.person_id and voided_at is null;
  insert into public.store_pins (company_id, person_id, pin_hash, set_at)
  values (m.company_id, m.person_id, extensions.crypt(gioco.pin_prehash(m.person_id, v_pin), extensions.gen_salt('bf', 10)), now());
  return jsonb_build_object('status', 'ok', 'pin', v_pin);
end $$;

-- --------------------------------------------------------------- add person
create or replace function gioco.valid_value(f public.custom_fields, p text) returns boolean language plpgsql stable as $$
begin
  if length(p) > 4000 then return false; end if;
  if f.type = 'number' then return p ~ '^-?[0-9]+(\.[0-9]+)?$'; end if;
  if f.type = 'date' then return p ~ '^\d{4}-\d{2}-\d{2}$' and p::date is not null; end if;
  if f.type = 'choice' then return f.options ? p; end if;
  return true;
exception when others then return false;
end $$;

-- p: first_name, last_name, email, phone, role, all_stores, stores[], start, exceptions{}, hr_by, items[], custom{field: value}, invite
create or replace function public.add_person(p_company uuid, p jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare a public.members; m public.members; v_person uuid; v_id uuid; r public.roles; f public.custom_fields; e record; v text;
  v_first text := regexp_replace(trim(coalesce(p ->> 'first_name', '')), '\s+', ' ', 'g');
  v_last text := regexp_replace(trim(coalesce(p ->> 'last_name', '')), '\s+', ' ', 'g');
  v_name text := v_first || ' ' || v_last;
  v_email text := nullif(lower(trim(coalesce(p ->> 'email', ''))), ''); v_phone text := nullif(trim(coalesce(p ->> 'phone', '')), '');
  v_all boolean := coalesce((p ->> 'all_stores')::boolean, false); v_stores uuid[];
begin
  if gioco.my_grant(p_company, 'add_employees') = '' then raise exception 'forbidden' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('access:' || p_company::text, 0));
  if gioco.my_grant(p_company, 'add_employees') = '' then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into a from public.members where id = (select id from gioco.me(p_company));

  if v_first = '' or v_last = '' or length(v_name) > 80 then raise exception 'invalid_person_name'; end if;
  if v_email is null and v_phone is null then raise exception 'needs_contact'; end if;
  if v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or length(v_email) > 200 or v_email like '%@staff.invalid' then raise exception 'invalid_email'; end if;
  if v_phone !~ '^\+?[0-9 ().-]{6,25}$' then raise exception 'invalid_phone'; end if;
  if exists (select 1 from public.members where company_id = p_company and voided_at is null and (email = v_email
       or user_id = (select id from auth.users where email = v_email))) then raise exception 'email_taken'; end if;
  -- The PIN sign-in goes by the name: no two people with the same one.
  if exists (select 1 from public.members x left join public.people y on y.id = x.person_id
       where x.company_id = p_company and x.voided_at is null and y.voided_at is null
         and gioco.normalize_name(v_name) in (gioco.normalize_name(x.name), gioco.normalize_name(y.name))) then raise exception 'person_taken'; end if;
  select * into r from public.roles where id = (p ->> 'role')::uuid and company_id = p_company and voided_at is null;
  if r.id is null or r.key = 'administrator' then raise exception 'role_not_found'; end if;
  select coalesce(array_agg(distinct x::uuid), '{}') into v_stores from jsonb_array_elements_text(coalesce(p -> 'stores', '[]'::jsonb)) x where not v_all;
  if exists (select 1 from unnest(v_stores) x where not exists (select 1 from public.stores where id = x and company_id = p_company and voided_at is null)) then
    raise exception 'store_not_found'; end if;
  if not v_all and cardinality(v_stores) = 0 then raise exception 'needs_store'; end if;

  insert into public.people (company_id, name, first_name, last_name, active, hire_date)
  values (p_company, v_name, v_first, v_last, true, nullif(p ->> 'start', '')::date) returning id into v_person;
  insert into public.members (company_id, person_id, name, email, phone, role, role_id, all_stores, active, hr_by)
  values (p_company, v_person, v_name, v_email, v_phone, 'member', r.id, v_all, false, coalesce(p ->> 'hr_by', 'later')) returning id into v_id;
  insert into public.member_stores (company_id, member_id, store_id) select p_company, v_id, x from unnest(v_stores) x;

  for e in select key, value from jsonb_each_text(coalesce(p -> 'exceptions', '{}'::jsonb))
            where value is distinct from coalesce(gioco.role_grants(r.id) ->> key, '') loop
    if a.role <> 'admin' then raise exception 'more_than_you' using errcode = '42501'; end if;
    if not exists (select 1 from gioco.permission_catalog() x where x.permission = e.key and not x.admin_only
                     and (e.value = '' or e.value = any (x.scopes))) then raise exception 'invalid_levels'; end if;
    insert into public.grants (company_id, member_id, permission, value) values (p_company, v_id, e.key, e.value);
    perform gioco.log_access(p_company, 'exception_given', r.id, v_id, null, jsonb_build_object('grants', jsonb_build_object(e.key, e.value)));
  end loop;
  select * into m from public.members where id = v_id;
  if not gioco.fits(a, m) then raise exception 'more_than_you' using errcode = '42501'; end if;

  for f in select * from public.custom_fields where company_id = p_company and voided_at is null loop
    v := nullif(trim(coalesce(p -> 'custom' ->> f.id::text, '')), '');
    if v is null and f.required then raise exception 'needs_field'; end if;
    if v is not null then
      if not gioco.valid_value(f, v) then raise exception 'invalid_field'; end if;
      insert into public.custom_values (company_id, member_id, field_id, value) values (p_company, v_id, f.id, v);
    end if;
  end loop;
  insert into public.handed_items (company_id, member_id, name)
  select p_company, v_id, left(trim(x), 120) from jsonb_array_elements_text(coalesce(p -> 'items', '[]'::jsonb)) x where trim(x) <> '';

  return jsonb_build_object('id', v_id, 'name', v_name, 'email', v_email, 'phone', v_phone,
    'token', case when coalesce((p ->> 'invite')::boolean, false) then gioco.make_invite(v_id) end);
end $$;

-- ------------------------------------------------------------ custom fields
create or replace function public.save_custom_field(p_company uuid, p_field uuid, p jsonb) returns uuid
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare f public.custom_fields; v_id uuid := p_field; v_title text := regexp_replace(trim(coalesce(p ->> 'title', '')), '\s+', ' ', 'g');
  v_type text := p ->> 'type'; v_req boolean := coalesce((p ->> 'required')::boolean, false); v_options jsonb;
begin
  perform gioco.must_be_admin(p_company);
  if v_id is not null then
    select * into f from public.custom_fields where id = v_id and company_id = p_company and voided_at is null;
    if f.id is null then raise exception 'field_not_found'; end if;
    v_type := f.type; -- what was already filled in would no longer make sense
  end if;
  if v_title = '' or length(v_title) > 80 then raise exception 'invalid_title'; end if;
  if v_type is null or v_type not in ('text', 'long_text', 'date', 'number', 'choice') then raise exception 'invalid_type'; end if;
  if exists (select 1 from public.custom_fields where company_id = p_company and lower(title) = lower(v_title) and voided_at is null
               and id is distinct from v_id) then raise exception 'title_taken'; end if;
  select coalesce(jsonb_agg(o order by n), '[]'::jsonb) into v_options from (select trim(x) as o, min(n) as n
    from jsonb_array_elements_text(coalesce(p -> 'options', '[]'::jsonb)) with ordinality y(x, n) where v_type = 'choice' and trim(x) <> '' group by 1) z;
  if v_type = 'choice' and jsonb_array_length(v_options) = 0 then raise exception 'needs_options'; end if;
  if v_id is null then
    insert into public.custom_fields (company_id, title, type, options, required) values (p_company, v_title, v_type, v_options, v_req) returning id into v_id;
  else
    update public.custom_fields set title = v_title, options = v_options, required = v_req where id = v_id;
  end if;
  return v_id;
end $$;

-- -------------------------------------------------------------- saved views
create or replace function public.save_people_view(p_company uuid, p_name text, p_config jsonb) returns uuid
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare v_id uuid; v_name text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'); v_me uuid := (select id from gioco.me(p_company));
begin
  if not gioco.sees_people(p_company) then raise exception 'forbidden' using errcode = '42501'; end if;
  if v_name = '' or length(v_name) > 60 or jsonb_typeof(p_config) is distinct from 'object' or length(p_config::text) > 4000 then raise exception 'invalid_view'; end if;
  if (select count(*) from public.people_views where member_id = v_me and voided_at is null) >= 20 then raise exception 'too_many_views'; end if;
  insert into public.people_views (company_id, member_id, name, config) values (p_company, v_me, v_name, p_config) returning id into v_id;
  return v_id;
end $$;
-- The default view of the company; null goes back to the base one.
create or replace function public.set_default_people_view(p_company uuid, p_view uuid) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
begin
  perform gioco.must_be_admin(p_company);
  if p_view is not null and not exists (select 1 from public.people_views where id = p_view and company_id = p_company and voided_at is null) then raise exception 'view_not_found'; end if;
  update public.people_views set is_default = false where company_id = p_company and is_default and id is distinct from p_view;
  update public.people_views set is_default = true where id = p_view and not is_default;
end $$;
create or replace function public.archive_people_view(p_view uuid) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare w public.people_views;
begin
  select * into w from public.people_views where id = p_view and voided_at is null;
  if w.id is null or not gioco.sees_people(w.company_id) or w.member_id is distinct from (select id from gioco.me(w.company_id))
     or (w.is_default and gioco.my_role(w.company_id) is distinct from 'admin') then
    raise exception 'forbidden' using errcode = '42501'; end if;
  update public.people_views set voided_at = now(), is_default = false where id = w.id;
end $$;

-- ------------------------------------------------------------------ reading
create or replace function public.access_overview(p_company uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v_admin boolean := coalesce(gioco.my_role(p_company) = 'admin', false); v_me uuid := (select id from gioco.me(p_company));
  v_stores uuid[] := gioco.my_stores(); v_add boolean := gioco.my_grant(p_company, 'add_employees') <> ''; me public.members;
begin
  if not gioco.sees_people(p_company) then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into me from public.members where id = v_me;
  return jsonb_build_object(
    'can_edit', v_admin, 'can_add', v_add, 'can_export', gioco.my_grant(p_company, 'export_employees') <> '',
    'all_stores', v_admin or me.all_stores,
    'invite_days', (select invite_days from public.companies where id = p_company),
    'catalog', (select jsonb_agg(jsonb_build_object('key', permission, 'theme', theme, 'scopes', scopes, 'needs', needs,
        'admin_only', admin_only) order by pos) from gioco.permission_catalog()),
    'stores', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name) order by s.name), '[]'::jsonb)
                 from public.stores s where s.company_id = p_company and s.voided_at is null and s.id = any (v_stores)),
    'custom_fields', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'title', f.title, 'type', f.type, 'options', f.options,
        'required', f.required) order by f.created_at, f.id), '[]'::jsonb)
      from public.custom_fields f where f.company_id = p_company and f.voided_at is null and v_add),
    'views', (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'name', w.name, 'config', w.config, 'is_default', w.is_default,
        'mine', w.member_id = v_me) order by lower(w.name)), '[]'::jsonb)
      from public.people_views w where w.company_id = p_company and w.voided_at is null and (w.member_id = v_me or w.is_default)),
    'roles', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'name', r.name, 'key', r.key,
          'can_give', v_add and gioco.can_give_role(me, r))
        || case when not v_admin then '{}'::jsonb else jsonb_build_object(
          'people', gioco.role_people(r.id), 'visibility', r.visibility,
          'seen', (select coalesce(jsonb_agg(coalesce(s.seen_role_id, s.seen_member_id)), '[]'::jsonb) from public.role_sees s
                    where s.role_id = r.id and s.voided_at is null),
          'grants', case when r.key = 'administrator'
            then (select jsonb_object_agg(permission, case when 'on' = any (scopes) then 'on' else 'company' end) from gioco.permission_catalog())
            else gioco.role_grants(r.id) end) end
        order by coalesce(array_position(array['administrator','store_manager','supervisor','employee'], r.key), 9), lower(r.name)), '[]'::jsonb)
      from public.roles r where r.company_id = p_company and r.voided_at is null),
    'members', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'role_id', gioco.role_of(m),
        'is_admin', m.role = 'admin', 'active', m.active, 'external', m.external, 'is_me', m.id = v_me, 'all_stores', m.all_stores,
        'hired', pe.hire_date,
        'status', case when m.active then 'active' when m.joined_at is not null then 'deactivated' when i.id is not null then 'invited' else 'notInvited' end,
        'invite', case when i.id is not null and m.joined_at is null then jsonb_build_object('sent', i.sent_at, 'expires', i.expires_at, 'failed', i.failed_at) end,
        'can_invite', v_add and m.joined_at is null and gioco.can_invite(m.id),
        'stores', (select coalesce(jsonb_agg(x.store_id), '[]'::jsonb) from public.member_stores x
                    where x.member_id = m.id and x.voided_at is null and x.store_id = any (v_stores)))
        || case when not v_admin then '{}'::jsonb else jsonb_build_object('only_pin', m.user_id is null and m.email is null,
          'exceptions', (select coalesce(jsonb_object_agg(g.permission, g.value), '{}'::jsonb) from public.grants g
                          where g.member_id = m.id and g.voided_at is null)) end
        order by gioco.normalize_name(m.name)), '[]'::jsonb)
      from public.members m left join public.people pe on pe.id = m.person_id
      left join lateral (select * from gioco.invites x where x.member_id = m.id and x.cancelled_at is null and x.accepted_at is null
                          order by x.sent_at desc limit 1) i on true
     where m.company_id = p_company and m.voided_at is null and pe.voided_at is null
       and (v_admin or (gioco.i_see(m.id) and not m.external
            and ((coalesce(pe.active, true) and (m.active or m.joined_at is null)) or gioco.can_on('see_former', m.id))))));
end $$;

-- ------------------------------------------------------------------ grants
do $f$ declare f text; begin
  foreach f in array array['public.invite_person(uuid)', 'public.add_person(uuid, jsonb)', 'public.save_custom_field(uuid, uuid, jsonb)',
      'public.save_people_view(uuid, text, jsonb)', 'public.set_default_people_view(uuid, uuid)', 'public.archive_people_view(uuid)'] loop
    execute 'revoke all on function ' || f || ' from public, anon';
    execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
  foreach f in array array['public.invite_open(text)', 'public.invite_accept(text, uuid)'] loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
    execute 'grant execute on function ' || f || ' to service_role';
  end loop;
end $f$;
do $f$ declare r record; begin
  for r in select oid::regprocedure as f from pg_proc where pronamespace = 'gioco'::regnamespace and proname in (
    'within', 'can_give_role', 'fits', 'can_invite', 'make_invite', 'account_in_use', 'valid_invite', 'valid_value') loop
    execute format('revoke all on function %s from public', r.f);
  end loop;
end $f$;
