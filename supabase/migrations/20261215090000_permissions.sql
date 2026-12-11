-- =====================================================================
-- Permissions
--   · a permission is one concrete action; a role has it or not, and where it
--     makes sense it says over whom: themselves, their stores, the company;
--   · the visibility of a role says which people its members see; a permission
--     never reaches anyone the role does not see;
--   · Administrator has everything and cannot be edited; whoever has no other
--     role is an Employee;
--   · a change that alters someone's access says what each person gains and
--     loses, and is only saved once confirmed;
--   · every change of access is kept, with who made it and when.
-- The other areas (sales, banking, cash…) are open to administrators only
-- until each one is built and gets its own permissions.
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
         (8, 'see_former', 'employees', array['stores','company'], null, false),
         (9, 'terminate', 'employees', array['stores','company'], null, false),
         (10, 'manage_admins', 'employees', array['on'], null, true)
$$;
create or replace function gioco.value_rank(p text) returns int language sql immutable as $$
  select case p when 'self' then 1 when 'stores' then 2 when 'company' then 3 when 'on' then 3 else 0 end
$$;
-- A value lowered to what the visibility of the role allows ('' when nothing is left).
create or replace function gioco.cap_value(p_value text, p_most int, p_scopes text[]) returns text language sql immutable as $$
  select case when p_value in ('', 'on') then p_value
              else coalesce((select s from unnest(p_scopes) s
                              where s = (array['self','stores','company'])[least(gioco.value_rank(p_value), p_most)]), '') end
$$;
create or replace function gioco.visibility_rank(p text) returns int language sql immutable as $$
  select case p when 'self' then 1 when 'stores' then 2 else 3 end
$$;

-- ------------------------------------------------------------------ tables
alter table public.roles add column visibility text not null default 'self'
  check (visibility in ('self', 'stores', 'company', 'roles', 'manual'));
alter table public.members add column external boolean not null default false; -- enters the system, is not an employee

create table public.grants (id uuid primary key default gen_random_uuid(),
  role_id uuid references public.roles(id), member_id uuid references public.members(id),
  permission text not null, value text not null check (value in ('', 'self', 'stores', 'company', 'on')),
  constraint grants_one_owner check (num_nonnulls(role_id, member_id) = 1));
select gioco.prepare_table('grants', 'people');
create unique index grants_role on public.grants (role_id, permission) where voided_at is null;
create unique index grants_member on public.grants (member_id, permission) where voided_at is null;

create table public.role_sees (id uuid primary key default gen_random_uuid(),
  role_id uuid not null references public.roles(id),
  seen_role_id uuid references public.roles(id), seen_member_id uuid references public.members(id),
  constraint role_sees_one check (num_nonnulls(seen_role_id, seen_member_id) = 1));
select gioco.prepare_table('role_sees', 'people');

do $f$ declare t text; begin
  foreach t in array array['grants', 'role_sees'] loop
    execute format('revoke insert, update on public.%I from authenticated', t);
    execute format('drop policy if exists can_insert on public.%I', t);
    execute format('drop policy if exists can_update on public.%I', t);
  end loop;
end $f$;

-- Not a table of the API: written by the functions below, read by access_history().
create table gioco.access_history (id bigint generated always as identity primary key,
  company_id uuid not null references public.companies(id), at timestamptz not null default clock_timestamp(),
  actor uuid, actor_name text, kind text not null,
  role_id uuid, role_name text, member_id uuid, member_name text, before jsonb, after jsonb);
create index access_history_company on gioco.access_history (company_id, id desc);
revoke all on gioco.access_history from public, anon, authenticated, service_role;
create or replace function gioco.t_history_fixed() returns trigger language plpgsql as $$
begin raise exception 'the history does not change' using errcode = '42501'; end $$;
create trigger history_fixed before update or delete on gioco.access_history
  for each row execute function gioco.t_history_fixed();
create trigger history_fixed_all before truncate on gioco.access_history
  for each statement execute function gioco.t_history_fixed();

-- ---------------------------------------------------- the four first roles
create or replace function gioco.seed_roles(p_company uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare r record; v_role uuid;
begin
  for r in select * from (values
      ('administrator', 'Administrator', 'company', '{}'::jsonb),
      ('store_manager', 'Store Manager', 'stores', '{"add_employees":"on","see_personal_info":"stores",
        "edit_personal_info":"stores","edit_profile_email":"stores","see_former":"stores","terminate":"stores"}'),
      ('supervisor', 'Supervisor', 'stores', '{"see_personal_info":"self"}'),
      ('employee', 'Employee', 'self', '{"see_personal_info":"self"}')) x(key, name, visibility, grants) loop
    insert into public.roles (company_id, name, key, visibility) values (p_company, r.name, r.key, r.visibility) returning id into v_role;
    insert into public.grants (company_id, role_id, permission, value)
    select p_company, v_role, e.key, e.value from jsonb_each_text(r.grants) e;
  end loop;
end $$;
revoke all on function gioco.seed_roles(uuid) from public;

create or replace function gioco.role_by_key(p_company uuid, p_key text) returns uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select id from public.roles where company_id = p_company and key = p_key and voided_at is null
$$;
-- The role of a member; an administrator's is the Administrator one.
create or replace function gioco.role_of(m public.members) returns uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select case when m.role = 'admin' then gioco.role_by_key(m.company_id, 'administrator') else m.role_id end
$$;

create or replace function gioco.t_member_role() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.role = 'admin' then
    new.role_id := null;
    return new;
  end if;
  if new.role <> 'member' then
    new.role_id := coalesce(new.role_id, gioco.role_by_key(new.company_id, new.role));
    new.role := 'member';
  end if;
  if new.role_id is null or new.role_id = gioco.role_by_key(new.company_id, 'administrator') then
    new.role_id := gioco.role_by_key(new.company_id, 'employee');
  end if;
  return new;
end $$;

-- What existed: the empty first roles leave the list (kept), and the areas close.
update public.permissions set voided_at = now() where voided_at is null;
do $f$ declare c uuid; begin
  for c in select id from public.companies loop
    perform gioco.seed_roles(c);
    update public.members set role_id = gioco.role_by_key(c, 'employee') where company_id = c and role <> 'admin';
    update public.members set role_id = null where company_id = c and role = 'admin';
    update public.roles set voided_at = now() where company_id = c and voided_at is null
       and (key is null or key in ('owner', 'manager', 'staff'));
  end loop;
end $f$;

create or replace function gioco.role_people(p_role uuid) returns int
language sql stable security definer set search_path = public, pg_temp as $$
  select count(*)::int from public.members m left join public.people p on p.id = m.person_id
   where gioco.role_of(m) = p_role and not m.external and m.voided_at is null and p.voided_at is null
$$;

-- ---------------------------------------------------- what each one can do
create or replace function gioco.member_grant(p_member uuid, p_permission text) returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare m public.members; c record; v text; w text;
begin
  select * into m from public.members where id = p_member;
  select * into c from gioco.permission_catalog() x where x.permission = p_permission;
  if m.id is null or c.permission is null then return ''; end if;
  if m.role = 'admin' then return case when 'on' = any (c.scopes) then 'on' else 'company' end; end if;
  if c.admin_only then return ''; end if;
  v := coalesce(
    (select value from public.grants where member_id = m.id and permission = p_permission and voided_at is null),
    (select value from public.grants where role_id = m.role_id and permission = p_permission and voided_at is null), '');
  v := gioco.cap_value(v, gioco.visibility_rank((select visibility from public.roles where id = m.role_id)), c.scopes);
  if m.user_id is null and v <> '' then -- who only has a PIN
    v := case when p_permission = 'see_personal_info' then 'self' else '' end;
  end if;
  if v <> '' and c.needs is not null then
    w := gioco.member_grant(m.id, c.needs);
    v := case when w = '' then '' else gioco.cap_value(v, gioco.value_rank(w), c.scopes) end;
  end if;
  return v;
end $$;

create or replace function gioco.share_store(a public.members, b public.members) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select b.role <> 'admin' and (
    (a.all_stores and (b.all_stores or exists (select 1 from public.member_stores where member_id = b.id and voided_at is null)))
    or (b.all_stores and exists (select 1 from public.member_stores where member_id = a.id and voided_at is null))
    or exists (select 1 from public.member_stores x join public.member_stores y on y.store_id = x.store_id and y.voided_at is null
                where x.member_id = a.id and y.member_id = b.id and x.voided_at is null))
$$;

-- Does member a see member b?
create or replace function gioco.member_sees(a public.members, b public.members) returns boolean
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v text;
begin
  if a.company_id <> b.company_id then return false; end if;
  if a.id = b.id or a.role = 'admin' then return true; end if;
  if a.user_id is null then return false; end if;
  select visibility into v from public.roles where id = a.role_id;
  return coalesce(case v
    when 'company' then true
    when 'stores' then gioco.share_store(a, b)
    when 'roles' then exists (select 1 from public.role_sees where role_id = a.role_id and voided_at is null and seen_role_id = gioco.role_of(b))
    when 'manual' then exists (select 1 from public.role_sees where role_id = a.role_id and voided_at is null and seen_member_id = b.id)
    else false end, false);
end $$;

-- The same questions for whoever is signed in. With a PIN: only their own data.
create or replace function gioco.my_grant(p_company uuid, p_permission text) returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare me record; v text;
begin
  select * into me from gioco.me(p_company);
  if me.id is null then return ''; end if;
  v := gioco.member_grant(me.id, p_permission);
  if me.by_pin and v <> '' then return case when p_permission = 'see_personal_info' then 'self' else '' end; end if;
  return v;
end $$;
create or replace function gioco.i_see(p_member uuid) returns boolean
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare me record; a public.members; b public.members;
begin
  select * into b from public.members where id = p_member and voided_at is null;
  select * into me from gioco.me(b.company_id);
  if me.id is null then return false; end if;
  if me.id = b.id then return true; end if;
  if me.by_pin then return false; end if;
  select * into a from public.members where id = me.id;
  return gioco.member_sees(a, b);
end $$;
-- Can I do this to this person?
create or replace function gioco.can_on(p_permission text, p_member uuid) returns boolean
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare me record; a public.members; b public.members; v text;
begin
  select * into b from public.members where id = p_member and voided_at is null;
  if b.id is null then return false; end if;
  select * into me from gioco.me(b.company_id);
  v := gioco.my_grant(b.company_id, p_permission);
  if v = '' or me.id is null then return false; end if;
  if me.id = b.id then return true; end if;
  if v = 'self' or not gioco.i_see(b.id) then return false; end if;
  select * into a from public.members where id = me.id;
  return v in ('company', 'on') or gioco.share_store(a, b);
end $$;
create or replace function gioco.sees_people(p_company uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from gioco.me(p_company) me join public.members m on m.id = me.id
    left join public.roles r on r.id = m.role_id
   where not me.by_pin and (m.role = 'admin' or (m.user_id is not null and r.visibility <> 'self')))
$$;

-- ----------------------------------------------------------------- history
create or replace function gioco.log_access(p_company uuid, p_kind text, p_role uuid, p_member uuid, p_before jsonb, p_after jsonb)
returns void language sql volatile security definer set search_path = public, pg_temp as $$
  insert into gioco.access_history (company_id, actor, actor_name, kind, role_id, role_name, member_id, member_name, before, after)
  select p_company, auth.uid(),
    (select name from public.members where company_id = p_company and auth.uid() in (user_id, pin_user_id) limit 1),
    p_kind, p_role, (select name from public.roles where id = p_role),
    p_member, (select name from public.members where id = p_member), p_before, p_after
$$;
-- Whoever joins or leaves a role is noted wherever the change came from.
create or replace function gioco.t_member_history() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_old uuid; v_new uuid := gioco.role_of(new);
begin
  if tg_op = 'UPDATE' then
    v_old := gioco.role_of(old);
    if new.active <> old.active then
      perform gioco.log_access(new.company_id, case when new.active then 'activated' else 'deactivated' end, v_new, new.id, null, null);
    end if;
  end if;
  if v_old is distinct from v_new then
    if v_old is not null then perform gioco.log_access(new.company_id, 'person_removed', v_old, new.id, null, null); end if;
    if v_new is not null then perform gioco.log_access(new.company_id, 'person_added', v_new, new.id, null, null); end if;
  end if;
  return new;
end $$;
create trigger member_history after insert or update on public.members for each row execute function gioco.t_member_history();

-- ------------------------------------------------------ what a change alters
create or replace function gioco.access_snapshot(p_company uuid) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  with m as (select x as mm, x.id, x.name, x.role = 'admin' as is_admin, x.all_stores
               from public.members x left join public.people p on p.id = x.person_id
              where x.company_id = p_company and x.voided_at is null and p.voided_at is null),
  rows as (
    select id, name, 1 as ord, 'admin' as kind, '' as key, '' as label, 'on' as value, 1 as rank from m where is_admin
    union all
    select m.id, m.name, 100 + c.pos, 'permission', c.permission, c.theme, g.v, gioco.value_rank(g.v)
      from m cross join gioco.permission_catalog() c cross join lateral (select gioco.member_grant(m.id, c.permission) as v) g where g.v <> ''
    union all
    select a.id, a.name, 200, 'person', b.id::text, b.name, '', 1 from m a join m b on a.id <> b.id and gioco.member_sees(a.mm, b.mm)
    union all
    select id, name, 300, 'store', 'all', '', '', 1 from m where all_stores or is_admin
    union all
    select m.id, m.name, 301, 'store', s.id::text, s.name, '', 1 from m join public.stores s on s.company_id = p_company and s.voided_at is null
     where m.all_stores or m.is_admin
        or exists (select 1 from public.member_stores x where x.member_id = m.id and x.store_id = s.id and x.voided_at is null))
  select coalesce(jsonb_agg(to_jsonb(rows)), '[]'::jsonb) from rows
$$;
-- One entry per person affected: what they gain and what they lose.
create or replace function gioco.access_diff(p_before jsonb, p_after jsonb) returns jsonb language sql immutable as $$
  with t as (
    select coalesce(a.id, b.id) as id, coalesce(a.name, b.name) as name, coalesce(a.ord, b.ord) as ord, coalesce(a.kind, b.kind) as kind,
           coalesce(a.key, b.key) as key, coalesce(a.label, b.label) as label, coalesce(b.value, '') as was, coalesce(a.value, '') as is_now,
           coalesce(a.rank, 0) > coalesce(b.rank, 0) as gain
      from jsonb_to_recordset(p_before) as b(id uuid, name text, ord int, kind text, key text, label text, value text, rank int)
      full join jsonb_to_recordset(p_after) as a(id uuid, name text, ord int, kind text, key text, label text, value text, rank int)
        on a.id = b.id and a.kind = b.kind and a.key = b.key
     where coalesce(a.rank, 0) <> coalesce(b.rank, 0)),
  -- an administrator has everything: saying so is enough
  s as (select * from t where kind = 'admin' or not exists (select 1 from t x where x.id = t.id and x.kind = 'admin')),
  i as (select *, jsonb_build_object('kind', kind, 'key', key, 'label', label, 'from', was, 'to', is_now) as item from s)
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'gains', gains, 'loses', loses) order by lower(name), id), '[]'::jsonb)
    from (select id, name,
            coalesce(jsonb_agg(item order by ord, lower(label), key) filter (where gain), '[]'::jsonb) as gains,
            coalesce(jsonb_agg(item order by ord, lower(label), key) filter (where not gain), '[]'::jsonb) as loses
          from i group by id, name) p
$$;

-- ---------------------------------------------------------------- changes
create or replace function gioco.editable_role(p_company uuid, p_role uuid) returns public.roles
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare r public.roles;
begin
  select * into r from public.roles where id = p_role and company_id = p_company and voided_at is null;
  if r.id is null then raise exception 'role_not_found'; end if;
  if r.key = 'administrator' then raise exception 'fixed_role' using errcode = '42501'; end if;
  return r;
end $$;
create or replace function gioco.role_grants(p_role uuid) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_object_agg(permission, value), '{}'::jsonb) from public.grants where role_id = p_role and voided_at is null
$$;
create or replace function gioco.write_role_grants(p_company uuid, p_role uuid, p_grants jsonb) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare e record;
begin
  update public.grants set voided_at = now() where role_id = p_role and voided_at is null and coalesce(p_grants ->> permission, '') = '';
  for e in select key, value from jsonb_each_text(p_grants) where value <> '' loop
    update public.grants set value = e.value where role_id = p_role and permission = e.key and voided_at is null and value <> e.value;
    if not exists (select 1 from public.grants where role_id = p_role and permission = e.key and voided_at is null) then
      insert into public.grants (company_id, role_id, permission, value) values (p_company, p_role, e.key, e.value);
    end if;
  end loop;
end $$;
-- What a role can keep with a visibility: lowered values, and nothing left hanging.
create or replace function gioco.capped_grants(p_grants jsonb, p_visibility text) returns jsonb
language plpgsql immutable as $$
declare c record; v text; w text; r jsonb := '{}';
begin
  for c in select * from gioco.permission_catalog() x where not x.admin_only order by x.pos loop
    v := gioco.cap_value(coalesce(p_grants ->> c.permission, ''), gioco.visibility_rank(p_visibility), c.scopes);
    if v <> '' and c.needs is not null then
      w := coalesce(r ->> c.needs, '');
      v := case when w = '' then '' else gioco.cap_value(v, gioco.value_rank(w), c.scopes) end;
    end if;
    if v <> '' then r := r || jsonb_build_object(c.permission, v); end if;
  end loop;
  return r;
end $$;
-- Only the keys that differ, for the history.
create or replace function gioco.changed_keys(a jsonb, b jsonb) returns jsonb language sql immutable as $$
  select coalesce(jsonb_object_agg(k, coalesce(a ->> k, '')), '{}'::jsonb)
    from (select jsonb_object_keys(a || b) as k) x where a ->> k is distinct from b ->> k
$$;
create or replace function gioco.visibility_text(p_role uuid) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('visibility', r.visibility, 'names', (select coalesce(jsonb_agg(coalesce(x.name, m.name) order by coalesce(x.name, m.name)), '[]'::jsonb)
      from public.role_sees s left join public.roles x on x.id = s.seen_role_id left join public.members m on m.id = s.seen_member_id
     where s.role_id = r.id and s.voided_at is null))
    from public.roles r where r.id = p_role
$$;

create or replace function gioco.change_permissions(p_company uuid, c jsonb) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.roles := gioco.editable_role(p_company, (c ->> 'role')::uuid); v_old jsonb := gioco.role_grants(r.id); v_new jsonb;
begin
  if jsonb_typeof(c -> 'grants') is distinct from 'object' then raise exception 'invalid_levels'; end if;
  select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) into v_new from jsonb_each_text(c -> 'grants') where value <> '';
  if v_new is distinct from gioco.capped_grants(v_new, r.visibility) then raise exception 'invalid_levels'; end if;
  if v_new = v_old then return; end if;
  perform gioco.write_role_grants(p_company, r.id, v_new);
  perform gioco.log_access(p_company, 'role_edited', r.id, null,
    jsonb_build_object('grants', gioco.changed_keys(v_old, v_new)), jsonb_build_object('grants', gioco.changed_keys(v_new, v_old)));
end $$;

create or replace function gioco.change_visibility(p_company uuid, c jsonb) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.roles := gioco.editable_role(p_company, (c ->> 'role')::uuid); v text := c ->> 'visibility'; v_ids uuid[];
  v_old jsonb := gioco.role_grants(r.id); v_new jsonb; v_seen jsonb := gioco.visibility_text(r.id); v_now jsonb;
begin
  if v is null or v not in ('self', 'stores', 'company', 'roles', 'manual') then raise exception 'invalid_levels'; end if;
  select coalesce(array_agg(x::uuid), '{}') into v_ids from jsonb_array_elements_text(coalesce(c -> 'seen', '[]'::jsonb)) x where v in ('roles', 'manual');
  if v = 'roles' and exists (select 1 from unnest(v_ids) i where not exists
       (select 1 from public.roles where id = i and company_id = p_company and voided_at is null)) then raise exception 'role_not_found'; end if;
  if v = 'manual' and exists (select 1 from unnest(v_ids) i where not exists
       (select 1 from public.members where id = i and company_id = p_company and voided_at is null)) then raise exception 'member_not_found'; end if;
  update public.roles set visibility = v where id = r.id and visibility <> v;
  update public.role_sees set voided_at = now() where role_id = r.id and voided_at is null
     and coalesce(case v when 'roles' then seen_role_id when 'manual' then seen_member_id end = any (v_ids), false) = false;
  insert into public.role_sees (company_id, role_id, seen_role_id, seen_member_id)
  select distinct p_company, r.id, case when v = 'roles' then i end, case when v = 'manual' then i end from unnest(v_ids) i
   where not exists (select 1 from public.role_sees s where s.role_id = r.id and s.voided_at is null and i in (s.seen_role_id, s.seen_member_id));
  v_new := gioco.capped_grants(v_old, v);
  perform gioco.write_role_grants(p_company, r.id, v_new);
  v_now := gioco.visibility_text(r.id);
  if v_now is distinct from v_seen or v_new <> v_old then
    perform gioco.log_access(p_company, 'role_edited', r.id, null,
      v_seen || jsonb_build_object('grants', gioco.changed_keys(v_old, v_new)), v_now || jsonb_build_object('grants', gioco.changed_keys(v_new, v_old)));
  end if;
end $$;

-- An exception equal to what the role gives is no exception.
create or replace function gioco.tidy_exceptions(p_member uuid) returns void
language sql volatile security definer set search_path = public, pg_temp as $$
  update public.grants g set voided_at = now() from public.members m
   where m.id = p_member and g.member_id = m.id and g.voided_at is null
     and (m.role = 'admin' or g.value = coalesce((select x.value from public.grants x
            where x.role_id = m.role_id and x.permission = g.permission and x.voided_at is null), ''))
$$;
create or replace function gioco.change_role_of(p_company uuid, p_role uuid, p_members uuid[]) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.roles; m public.members; i uuid;
begin
  select * into r from public.roles where id = p_role and company_id = p_company and voided_at is null;
  if r.id is null then raise exception 'role_not_found'; end if;
  foreach i in array p_members loop
    select * into m from public.members where id = i and company_id = p_company and voided_at is null;
    if m.id is null then raise exception 'member_not_found'; end if;
    if gioco.role_of(m) = r.id then continue; end if;
    if m.id = (select id from gioco.me(p_company)) then raise exception 'own_access' using errcode = '42501'; end if;
    if r.key = 'administrator' and m.user_id is null then raise exception 'needs_email'; end if;
    if r.key = 'administrator' then update public.members set role = 'admin' where id = m.id;
    else update public.members set role = 'member', role_id = r.id where id = m.id; end if;
    perform gioco.tidy_exceptions(m.id);
  end loop;
end $$;

create or replace function gioco.change_person(p_company uuid, c jsonb) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare m public.members; v_old jsonb; v_new jsonb; s uuid; k text; v_all boolean := coalesce((c ->> 'all_stores')::boolean, false);
  v_stores uuid[]; v_before jsonb; v_after jsonb; v_role uuid := (c ->> 'role')::uuid;
begin
  select * into m from public.members where id = (c ->> 'member')::uuid and company_id = p_company and voided_at is null;
  if m.id is null then raise exception 'member_not_found'; end if;
  if m.id = (select id from gioco.me(p_company)) then raise exception 'own_access' using errcode = '42501'; end if;
  if m.role = 'admin' then raise exception 'is_admin' using errcode = '42501'; end if;
  perform gioco.editable_role(p_company, v_role);
  if jsonb_typeof(c -> 'exceptions') is distinct from 'object' or exists (select 1 from jsonb_each_text(c -> 'exceptions') e
      where not exists (select 1 from gioco.permission_catalog() x where x.permission = e.key and not x.admin_only
                           and (e.value = '' or e.value = any (x.scopes)))) then raise exception 'invalid_levels'; end if;
  select coalesce(array_agg(x::uuid), '{}') into v_stores from jsonb_array_elements_text(coalesce(c -> 'stores', '[]'::jsonb)) x where not v_all;
  if exists (select 1 from unnest(v_stores) x where not exists (select 1 from public.stores where id = x and company_id = p_company)) then
    raise exception 'store_not_found'; end if;

  perform gioco.change_role_of(p_company, v_role, array[m.id]);

  select coalesce(jsonb_object_agg(permission, value), '{}'::jsonb) into v_old from public.grants where member_id = m.id and voided_at is null;
  select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into v_new from jsonb_each_text(c -> 'exceptions') e
   where e.value is distinct from coalesce(gioco.role_grants(v_role) ->> e.key, '');
  update public.grants set voided_at = now() where member_id = m.id and voided_at is null and not v_new ? permission;
  for k in select jsonb_object_keys(v_new) loop
    update public.grants set value = v_new ->> k where member_id = m.id and permission = k and voided_at is null and value <> v_new ->> k;
    if not exists (select 1 from public.grants where member_id = m.id and permission = k and voided_at is null) then
      insert into public.grants (company_id, member_id, permission, value) values (p_company, m.id, k, v_new ->> k);
    end if;
  end loop;
  for k in select jsonb_object_keys(v_old || v_new) loop
    if v_old ->> k is distinct from v_new ->> k then
      perform gioco.log_access(p_company, case when v_new ? k then 'exception_given' else 'exception_removed' end, v_role, m.id,
        case when v_old ? k then jsonb_build_object('grants', jsonb_build_object(k, v_old ->> k)) end,
        case when v_new ? k then jsonb_build_object('grants', jsonb_build_object(k, v_new ->> k)) end);
    end if;
  end loop;

  select jsonb_build_object('all_stores', m.all_stores, 'names', coalesce(jsonb_agg(s2.name order by s2.name), '[]'::jsonb)) into v_before
    from public.member_stores x join public.stores s2 on s2.id = x.store_id where x.member_id = m.id and x.voided_at is null;
  update public.members set all_stores = v_all where id = m.id and all_stores <> v_all;
  update public.member_stores set voided_at = now() where member_id = m.id and voided_at is null and not store_id = any (v_stores);
  foreach s in array v_stores loop
    if not exists (select 1 from public.member_stores where member_id = m.id and store_id = s and voided_at is null) then
      insert into public.member_stores (company_id, member_id, store_id) values (p_company, m.id, s);
    end if;
  end loop;
  select jsonb_build_object('all_stores', v_all, 'names', coalesce(jsonb_agg(s2.name order by s2.name), '[]'::jsonb)) into v_after
    from public.member_stores x join public.stores s2 on s2.id = x.store_id where x.member_id = m.id and x.voided_at is null;
  if v_before <> v_after then perform gioco.log_access(p_company, 'stores_changed', v_role, m.id, v_before, v_after); end if;
end $$;

-- The only door for changes of access. Without p_confirm, when someone gains or
-- loses anything, nothing is saved: it answers what would change and the code to
-- confirm it with. If meanwhile it would change something else, it asks again.
create or replace function public.change_access(p_company uuid, p_change jsonb, p_confirm text default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare v_before jsonb; v_diff jsonb;
begin
  perform gioco.must_be_admin(p_company);
  perform pg_advisory_xact_lock(hashtextextended('access:' || p_company::text, 0));
  perform gioco.must_be_admin(p_company); -- still, after waiting
  v_before := gioco.access_snapshot(p_company);
  begin
    case p_change ->> 'type'
      when 'permissions' then perform gioco.change_permissions(p_company, p_change);
      when 'visibility' then perform gioco.change_visibility(p_company, p_change);
      when 'person' then perform gioco.change_person(p_company, p_change);
      when 'move' then perform gioco.change_role_of(p_company, (p_change ->> 'role')::uuid,
        (select coalesce(array_agg(x::uuid order by x), '{}') from jsonb_array_elements_text(p_change -> 'members') x));
      when 'admin' then perform gioco.change_role_of(p_company,
        gioco.role_by_key(p_company, case when (p_change ->> 'admin')::boolean then 'administrator' else 'employee' end),
        array[(p_change ->> 'member')::uuid]);
      else raise exception 'invalid_change';
    end case;
    v_diff := gioco.access_diff(v_before, gioco.access_snapshot(p_company));
    if v_diff <> '[]'::jsonb and p_confirm is distinct from md5(v_diff::text) then
      raise exception 'confirm' using errcode = 'GC001';
    end if;
  exception when sqlstate 'GC001' then
    return jsonb_build_object('saved', false, 'changes', v_diff, 'confirm', md5(v_diff::text));
  end;
  return jsonb_build_object('saved', true);
end $$;

create or replace function gioco.role_name(p_company uuid, p_role uuid, p_name text) returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
begin
  if v = '' or length(v) > 60 then raise exception 'invalid_name'; end if;
  if exists (select 1 from public.roles where company_id = p_company and lower(name) = lower(v)
               and voided_at is null and id is distinct from p_role) then raise exception 'name_taken'; end if;
  return v;
end $$;

-- A new role, empty or a copy of another. It has no people yet.
create or replace function public.create_role(p_company uuid, p_name text, p_copy uuid default null) returns uuid
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare v_id uuid; v_name text; c public.roles; v_grants jsonb := '{}';
begin
  perform gioco.must_be_admin(p_company);
  perform pg_advisory_xact_lock(hashtextextended('access:' || p_company::text, 0));
  v_name := gioco.role_name(p_company, null, p_name);
  if p_copy is not null then
    select * into c from public.roles where id = p_copy and company_id = p_company and voided_at is null;
    if c.id is null then raise exception 'role_not_found'; end if;
    v_grants := case when c.key = 'administrator'
      then (select jsonb_object_agg(permission, case when 'on' = any (scopes) then 'on' else 'company' end) from gioco.permission_catalog() where not admin_only)
      else gioco.role_grants(c.id) end;
  end if;
  insert into public.roles (company_id, name, visibility) values (p_company, v_name, coalesce(c.visibility, 'self')) returning id into v_id;
  insert into public.role_sees (company_id, role_id, seen_role_id, seen_member_id)
  select p_company, v_id, seen_role_id, seen_member_id from public.role_sees where role_id = p_copy and voided_at is null;
  perform gioco.write_role_grants(p_company, v_id, v_grants);
  perform gioco.log_access(p_company, 'role_created', v_id, null, null, gioco.visibility_text(v_id) || jsonb_build_object('grants', v_grants));
  return v_id;
end $$;
create or replace function public.rename_role(p_role uuid, p_name text) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.roles; v_name text;
begin
  select * into r from public.roles where id = p_role and voided_at is null;
  perform gioco.must_be_admin(r.company_id);
  r := gioco.editable_role(r.company_id, r.id);
  v_name := gioco.role_name(r.company_id, r.id, p_name);
  if v_name = r.name then return; end if;
  update public.roles set name = v_name where id = r.id;
  perform gioco.log_access(r.company_id, 'role_edited', r.id, null, jsonb_build_object('name', r.name), jsonb_build_object('name', v_name));
end $$;
-- Leaves the list; kept. Never with someone in it, nor the two the system needs.
create or replace function public.archive_role(p_role uuid) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.roles;
begin
  select * into r from public.roles where id = p_role and voided_at is null;
  perform gioco.must_be_admin(r.company_id);
  perform pg_advisory_xact_lock(hashtextextended('access:' || r.company_id::text, 0));
  r := gioco.editable_role(r.company_id, r.id);
  if r.key = 'employee' then raise exception 'fixed_role' using errcode = '42501'; end if;
  if exists (select 1 from public.members m left join public.people p on p.id = m.person_id
              where m.role_id = r.id and m.role <> 'admin' and m.voided_at is null and p.voided_at is null) then
    raise exception 'role_in_use';
  end if;
  update public.members set role_id = null where role_id = r.id; -- people off the list go back to Employee
  update public.roles set voided_at = now() where id = r.id;
  perform gioco.log_access(r.company_id, 'role_deleted', r.id, null, null, null);
end $$;

-- ------------------------------------------------------------------- reading
-- An administrator gets everything; the others only the people they see.
create or replace function public.access_overview(p_company uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v_admin boolean := coalesce(gioco.my_role(p_company) = 'admin', false); v_me uuid := (select id from gioco.me(p_company));
  v_stores uuid[] := gioco.my_stores();
begin
  if not gioco.sees_people(p_company) then raise exception 'forbidden' using errcode = '42501'; end if;
  return jsonb_build_object(
    'can_edit', v_admin,
    'catalog', (select jsonb_agg(jsonb_build_object('key', permission, 'theme', theme, 'scopes', scopes, 'needs', needs,
        'admin_only', admin_only) order by pos) from gioco.permission_catalog()),
    'stores', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name) order by s.name), '[]'::jsonb)
                 from public.stores s where s.company_id = p_company and s.voided_at is null and s.id = any (v_stores)),
    'roles', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'name', r.name, 'key', r.key)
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
        'stores', (select coalesce(jsonb_agg(x.store_id), '[]'::jsonb) from public.member_stores x
                    where x.member_id = m.id and x.voided_at is null and x.store_id = any (v_stores)))
        || case when not v_admin then '{}'::jsonb else jsonb_build_object('only_pin', m.user_id is null,
          'exceptions', (select coalesce(jsonb_object_agg(g.permission, g.value), '{}'::jsonb) from public.grants g
                          where g.member_id = m.id and g.voided_at is null)) end
        order by gioco.normalize_name(m.name)), '[]'::jsonb)
      from public.members m left join public.people pe on pe.id = m.person_id
     where m.company_id = p_company and m.voided_at is null and pe.voided_at is null
       and (v_admin or (gioco.i_see(m.id) and not m.external
            and (coalesce(pe.active, m.active) or gioco.can_on('see_former', m.id))))));
end $$;

create or replace function public.access_history(p_company uuid, p_from timestamptz default null, p_to timestamptz default null,
  p_role uuid default null, p_member uuid default null, p_kind text default null, p_before bigint default null) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform gioco.must_be_admin(p_company);
  return (select coalesce(jsonb_agg(to_jsonb(x) order by x.id desc), '[]'::jsonb) from (
    select id, at, coalesce(actor_name, '') as actor_name, kind, role_name, member_name, before, after from gioco.access_history h
     where h.company_id = p_company and (p_from is null or h.at >= p_from) and (p_to is null or h.at < p_to)
       and (p_role is null or h.role_id = p_role) and (p_member is null or h.member_id = p_member)
       and (p_kind is null or h.kind = p_kind) and (p_before is null or h.id < p_before)
     order by id desc limit 50) x);
end $$;

create or replace function public.my_access() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'company_id', c.id, 'company_name', c.name, 'branding', c.branding,
    'company_language', c.language, 'language', m.language,
    'name', m.name, 'is_admin', me.is_admin and not me.by_pin,
    'role_name', (select r.name from public.roles r where r.id = gioco.role_of(m)),
    'sees_people', gioco.sees_people(c.id),
    'permissions', (select jsonb_object_agg(x.permission, gioco.my_grant(c.id, x.permission)) from gioco.permission_catalog() x),
    'areas', (select jsonb_object_agg(a, case when gioco.can(c.id, a, 'write') then 'write'
                                              when gioco.can(c.id, a, 'read') then 'read' else '' end)
                from unnest(gioco.areas() || array['personal']) a)
    ) order by c.name), '[]'::jsonb)
  from public.members m join public.companies c on c.id = m.company_id
  cross join lateral gioco.me(c.id) me
  where m.id = me.id and c.active and c.voided_at is null
$$;

-- ------------------------------------------------------------------ grants
drop function public.save_role(uuid, uuid, text, jsonb);
drop function public.save_access(uuid, uuid, jsonb, boolean, uuid[]);
drop function public.set_admin(uuid, boolean, boolean);
do $f$ declare f text; begin
  foreach f in array array['public.change_access(uuid, jsonb, text)', 'public.create_role(uuid, text, uuid)', 'public.rename_role(uuid, text)',
      'public.access_history(uuid, timestamptz, timestamptz, uuid, uuid, text, bigint)'] loop
    execute 'revoke all on function ' || f || ' from public, anon';
    execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
end $f$;
-- The inner pieces are not for anyone to call.
do $f$ declare r record; begin
  for r in select oid::regprocedure as f from pg_proc where pronamespace = 'gioco'::regnamespace and proname in (
    'log_access', 'write_role_grants', 'change_permissions', 'change_visibility', 'change_role_of', 'change_person', 'tidy_exceptions',
    'access_snapshot', 'member_grant', 'member_sees', 'share_store', 'role_grants', 'role_of', 'role_by_key', 'role_name', 'role_people',
    'visibility_text', 'editable_role', 'seed_roles') loop
    execute format('revoke all on function %s from public', r.f);
  end loop;
end $f$;
