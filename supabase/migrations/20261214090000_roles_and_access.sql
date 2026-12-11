-- =====================================================================
-- Roles and access
--   · a company creates its own roles: a level ('' | read | write) per area;
--   · each member has one role, plus exceptions of their own;
--   · each member sees only the stores they are assigned to (or all);
--   · nobody gives what they do not have, nor changes who has more;
--   · a PIN session never reaches sensitive areas.
-- members.role is now only 'admin' or 'member'; the job is in role_id.
-- Nothing here is written through the API: only by the functions below.
-- =====================================================================

-- Areas that can be given. 'personal' (the administrator's own pages) never is.
create or replace function gioco.areas() returns text[] language sql immutable as $$
  select array['sales','banking','suppliers','costs','product','stock','cash','store','team','team_sensitive',
               'calendar','brand','settings','system','people']
$$;
-- The most a PIN session can do in an area.
create or replace function gioco.pin_limit(p_area text) returns text language sql immutable as $$
  select case when p_area in ('banking','costs','team_sensitive','people','system','personal') then ''
              when p_area = 'settings' then 'read' else 'write' end
$$;
create or replace function gioco.level_rank(p text) returns int language sql immutable as $$
  select case p when 'write' then 2 when 'read' then 1 else 0 end
$$;

-- Only the starting point of the three roles every company begins with.
create or replace function gioco.default_permission(p_role text, p_area text) returns text language sql immutable as $$
  select case p_role
    when 'admin' then 'write'
    when 'owner' then case p_area when 'personal' then '' when 'system' then 'read' else 'write' end
    when 'manager' then case when p_area in ('suppliers','product','stock','cash','team','store','brand') then 'write'
                             when p_area in ('sales','settings') then 'read' else '' end
    when 'staff' then case when p_area in ('store','cash','stock') then 'write'
                           when p_area in ('product','suppliers','team','settings') then 'read' else '' end
    else '' end
$$;

-- ------------------------------------------------------------------ tables
create table public.roles (id uuid primary key default gen_random_uuid(), name text not null, key text);
select gioco.prepare_table('roles', 'people');
create unique index roles_name on public.roles (company_id, lower(name)) where voided_at is null;

alter table public.members
  add column role_id uuid references public.roles(id),
  add column pin_user_id uuid references auth.users(id),
  add column all_stores boolean not null default false,
  add column can_grant_admin boolean not null default false,
  add column personal_pages boolean not null default false; -- whose the personal area is
alter table public.members add constraint members_pin_user unique (company_id, pin_user_id);
alter table public.members drop constraint members_role_check;
alter table public.members add constraint members_role_check check (role in ('admin','member','owner','manager','staff'));
update gioco.tables set area = 'people' where table_name in ('members', 'permissions');

create table public.member_stores (id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id), store_id uuid not null);
select gioco.prepare_table('member_stores', 'people', true);
create unique index member_stores_one on public.member_stores (member_id, store_id) where voided_at is null;

alter table public.permissions add column role_id uuid references public.roles(id);
do $f$ declare c text; begin
  for c in select conname from pg_constraint where conrelid = 'public.permissions'::regclass and contype = 'c'
            and pg_get_constraintdef(oid) like '%member_id IS NULL%' loop
    execute format('alter table public.permissions drop constraint %I', c);
  end loop;
end $f$;
alter table public.permissions add constraint permissions_one_owner check (num_nonnulls(role, role_id, member_id) = 1);
create unique index permissions_role_area on public.permissions (role_id, area) where voided_at is null and page is null;
create unique index permissions_member_area on public.permissions (member_id, area) where voided_at is null and page is null;

-- --------------------------------------------------- the three first roles
create or replace function gioco.seed_roles(p_company uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare k text; v_role uuid;
begin
  foreach k in array array['owner','manager','staff'] loop
    insert into public.roles (company_id, name, key) values (p_company, initcap(k), k) returning id into v_role;
    insert into public.permissions (company_id, role_id, area, level)
    select p_company, v_role, a, gioco.default_permission(k, a) from unnest(gioco.areas()) a
     where gioco.default_permission(k, a) <> '';
  end loop;
end $$;
revoke all on function gioco.seed_roles(uuid) from public;
create or replace function gioco.t_new_company() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin perform gioco.seed_roles(new.id); return new; end $$;
create trigger new_company after insert on public.companies for each row execute function gioco.t_new_company();
select gioco.seed_roles(id) from public.companies;

create or replace function gioco.t_member_role() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.role in ('owner', 'manager', 'staff') then
    new.role_id := coalesce(new.role_id, (select id from public.roles where company_id = new.company_id
                                           and key = new.role and voided_at is null));
    new.role := 'member';
  end if;
  return new;
end $$;
create trigger member_role before insert or update on public.members for each row execute function gioco.t_member_role();

-- Accounts that exist: the PIN sign-in gets its own column; administrators keep everything.
update public.members set pin_user_id = user_id, user_id = null where role = 'staff';
update public.members set role = role;
update public.members set all_stores = true, can_grant_admin = (role = 'admin'), personal_pages = (role = 'admin') where active and voided_at is null;

-- -------------------------------------------------------------- who am I
create or replace function gioco.me(p_company uuid) returns table (id uuid, is_admin boolean, by_pin boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  select m.id, m.role = 'admin', m.user_id is distinct from auth.uid()
    from public.members m
   where m.company_id = p_company and auth.uid() in (m.user_id, m.pin_user_id) and m.active and m.voided_at is null
   limit 1
$$;

create or replace function gioco.my_role(p_company uuid) returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select case when is_admin and not by_pin then 'admin' else 'member' end from gioco.me(p_company)
$$;

-- The level of a member in an area, with email and password.
create or replace function gioco.member_level(p_member uuid, p_area text) returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select case when p_area = 'personal' then case when m.personal_pages then 'write' else '' end
              when m.role = 'admin' then 'write'
         else coalesce(
           (select level from public.permissions where member_id = m.id and area = p_area and page is null and voided_at is null),
           (select level from public.permissions where role_id = m.role_id and area = p_area and page is null and voided_at is null),
           '') end
    from public.members m where m.id = p_member
$$;

create or replace function gioco.can(p_company uuid, p_area text, p_action text) returns boolean
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare me record; v int;
begin
  select * into me from gioco.me(p_company);
  if me.id is null or p_action not in ('read', 'write') then return false; end if;
  v := gioco.level_rank(gioco.member_level(me.id, p_area));
  if me.by_pin then v := least(v, gioco.level_rank(gioco.pin_limit(p_area))); end if;
  return v >= gioco.level_rank(p_action);
end $$;

-- ---------------------------------------------------------------- stores
create or replace function gioco.sees_store(p_company uuid, p_store uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from gioco.me(p_company) me join public.members m on m.id = me.id
    where m.role = 'admin' or m.all_stores
       or exists (select 1 from public.member_stores s where s.member_id = m.id and s.store_id = p_store and s.voided_at is null))
$$;
create or replace function gioco.my_stores() returns uuid[]
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(array_agg(s.id), '{}') from public.members m join public.stores s on s.company_id = m.company_id
   where auth.uid() in (m.user_id, m.pin_user_id) and m.active and m.voided_at is null
     and (m.role = 'admin' or m.all_stores or exists
          (select 1 from public.member_stores x where x.member_id = m.id and x.store_id = s.id and x.voided_at is null))
$$;
grant execute on function gioco.my_stores(), gioco.sees_store(uuid, uuid) to authenticated;
do $f$ declare r record; begin
  for r in select table_name from gioco.tables where has_store and table_name <> 'member_stores' loop
    execute format('create policy own_stores on public.%I as restrictive to authenticated
      using (store_id is null or store_id = any ((select gioco.my_stores())::uuid[]))
      with check (store_id is null or store_id = any ((select gioco.my_stores())::uuid[]))', r.table_name);
  end loop;
end $f$;
create policy own_stores on public.stores as restrictive for select to authenticated using (gioco.sees_store(company_id, id));

-- Every new table made from the mould with a store gets the rule too.
create or replace function gioco.prepare_table(p_table text, p_area text, p_has_store boolean default false)
returns void language plpgsql as $$
begin
  perform gioco.prepare_table_base(p_table, p_area, p_has_store);
  execute format('revoke all on public.%I from service_role', p_table);
  execute format('grant select, insert, update on public.%I to service_role', p_table);
  execute format('drop policy if exists own_stores on public.%I', p_table);
  if p_has_store then
    execute format('create policy own_stores on public.%I as restrictive to authenticated
      using (store_id is null or store_id = any ((select gioco.my_stores())::uuid[]))
      with check (store_id is null or store_id = any ((select gioco.my_stores())::uuid[]))', p_table);
  end if;
end $$;
drop policy if exists own_stores on public.member_stores;

-- ------------------------------------------------- read by who manages people
do $f$ declare t text; begin
  foreach t in array array['members', 'permissions', 'roles', 'member_stores'] loop
    execute format('revoke insert, update on public.%I from authenticated', t);
    execute format('drop policy if exists can_insert on public.%I', t);
    execute format('drop policy if exists can_update on public.%I', t);
    execute format('alter policy can_read on public.%I using (gioco.can(company_id, ''people'', ''read''))', t);
  end loop;
end $f$;

-- ----------------------------------------------------------------- editing
create or replace function gioco.must(p_company uuid, p_area text) returns void
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if p_company is null or not gioco.can(p_company, p_area, 'write') then raise exception 'forbidden' using errcode = '42501'; end if;
end $$;
-- Nobody gives (or touches) a level they do not have.
create or replace function gioco.must_have(p_company uuid, p_area text, p_level text) returns void
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if coalesce(p_level, '') <> '' and not gioco.can(p_company, p_area, p_level) then
    raise exception 'more_than_you' using errcode = '42501';
  end if;
end $$;
create or replace function gioco.check_levels(p_levels jsonb) returns void language plpgsql immutable as $$
begin
  if jsonb_typeof(p_levels) is distinct from 'object' or exists (select 1 from jsonb_each_text(p_levels) e
       where not e.key = any (gioco.areas()) or coalesce(e.value, '?') not in ('', 'read', 'write')) then
    raise exception 'invalid_levels';
  end if;
end $$;

create or replace function public.save_role(p_company uuid, p_role uuid, p_name text, p_levels jsonb) returns uuid
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare v_id uuid := p_role; v_name text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'); a text; v_old text; v_new text;
begin
  perform gioco.must(p_company, 'people');
  perform gioco.check_levels(p_levels);
  perform pg_advisory_xact_lock(hashtextextended('access:' || p_company::text, 0));
  if v_name = '' or length(v_name) > 60 then raise exception 'invalid_name'; end if;
  if exists (select 1 from public.roles where company_id = p_company and lower(name) = lower(v_name)
               and voided_at is null and id is distinct from p_role) then raise exception 'name_taken'; end if;
  if p_role is null then
    insert into public.roles (company_id, name) values (p_company, v_name) returning id into v_id;
  else
    if not exists (select 1 from public.roles where id = p_role and company_id = p_company and voided_at is null) then
      raise exception 'forbidden' using errcode = '42501';
    end if;
    if exists (select 1 from gioco.me(p_company) me join public.members m on m.id = me.id
                where m.role <> 'admin' and m.role_id = p_role) then
      raise exception 'own_access' using errcode = '42501';
    end if;
    update public.roles set name = v_name where id = p_role and name <> v_name;
  end if;
  foreach a in array gioco.areas() loop
    v_new := coalesce(p_levels ->> a, '');
    select level into v_old from public.permissions where role_id = v_id and area = a and page is null and voided_at is null;
    perform gioco.must_have(p_company, a, v_old);
    perform gioco.must_have(p_company, a, v_new);
    if v_old is null and v_new <> '' then
      insert into public.permissions (company_id, role_id, area, level) values (p_company, v_id, a, v_new);
    elsif v_old is distinct from v_new and v_old is not null then
      update public.permissions set level = v_new where role_id = v_id and area = a and page is null and voided_at is null;
    end if;
  end loop;
  return v_id;
end $$;

-- A role leaves the list; never while someone has it.
create or replace function public.archive_role(p_role uuid) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare v_company uuid; r record;
begin
  select company_id into v_company from public.roles where id = p_role and voided_at is null;
  perform gioco.must(v_company, 'people');
  perform pg_advisory_xact_lock(hashtextextended('access:' || v_company::text, 0));
  if exists (select 1 from public.members where role_id = p_role and voided_at is null) then raise exception 'role_in_use'; end if;
  for r in select area, level from public.permissions where role_id = p_role and voided_at is null loop
    perform gioco.must_have(v_company, r.area, r.level);
  end loop;
  update public.roles set voided_at = now() where id = p_role;
end $$;

-- Everything the pages of roles and access show.
create or replace function public.access_overview(p_company uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not gioco.can(p_company, 'people', 'read') then raise exception 'forbidden' using errcode = '42501'; end if;
  return jsonb_build_object(
    'areas', to_jsonb(gioco.areas()),
    'pin_limits', (select jsonb_object_agg(a, gioco.pin_limit(a)) from unnest(gioco.areas()) a),
    'can_grant_admin', (select m.role = 'admin' and m.can_grant_admin and not me.by_pin
                          from gioco.me(p_company) me join public.members m on m.id = me.id),
    'stores', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name) order by s.name), '[]'::jsonb)
                 from public.stores s where s.company_id = p_company and s.voided_at is null),
    'roles', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'name', r.name,
        'people', (select count(*) from public.members m where m.role_id = r.id and m.voided_at is null and m.role <> 'admin'),
        'levels', (select coalesce(jsonb_object_agg(p.area, p.level), '{}'::jsonb) from public.permissions p
                    where p.role_id = r.id and p.voided_at is null and p.page is null and p.level <> ''))
        order by lower(r.name)), '[]'::jsonb)
      from public.roles r where r.company_id = p_company and r.voided_at is null),
    'members', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'role_id', m.role_id,
        'is_admin', m.role = 'admin', 'can_grant_admin', m.can_grant_admin, 'active', m.active,
        'is_me', m.id = (select id from gioco.me(p_company)), 'only_pin', m.user_id is null,
        'all_stores', m.all_stores,
        'stores', (select coalesce(jsonb_agg(x.store_id), '[]'::jsonb) from public.member_stores x
                    where x.member_id = m.id and x.voided_at is null),
        'exceptions', (select coalesce(jsonb_object_agg(p.area, p.level), '{}'::jsonb) from public.permissions p
                        where p.member_id = m.id and p.voided_at is null and p.page is null))
        order by gioco.normalize_name(m.name)), '[]'::jsonb)
      from public.members m left join public.people pe on pe.id = m.person_id
     where m.company_id = p_company and m.voided_at is null and pe.voided_at is null));
end $$;

-- Role, exceptions and stores of one person. p_exceptions: only what differs from the role.
create or replace function public.save_access(p_member uuid, p_role uuid, p_exceptions jsonb, p_all_stores boolean, p_stores uuid[])
returns void language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare m public.members; a text; v_role text; v_exc text; s uuid; v_mine uuid[] := gioco.my_stores(); v_all boolean;
begin
  select * into m from public.members where id = p_member and voided_at is null;
  perform gioco.must(m.company_id, 'people');
  perform gioco.check_levels(p_exceptions);
  perform pg_advisory_xact_lock(hashtextextended('access:' || m.company_id::text, 0));
  if m.id = (select id from gioco.me(m.company_id)) then raise exception 'own_access' using errcode = '42501'; end if;
  if m.role = 'admin' then raise exception 'is_admin' using errcode = '42501'; end if;
  if not exists (select 1 from public.roles where id = p_role and company_id = m.company_id and voided_at is null) then
    raise exception 'role_not_found';
  end if;
  p_stores := coalesce(p_stores, '{}');
  if exists (select 1 from unnest(p_stores) x where not exists
      (select 1 from public.stores where id = x and company_id = m.company_id)) then raise exception 'store_not_found'; end if;

  -- stores: what they had and what they get has to be within mine
  select x.role = 'admin' or x.all_stores into v_all from gioco.me(m.company_id) me join public.members x on x.id = me.id;
  if not v_all and (m.all_stores or coalesce(p_all_stores, false) or not p_stores <@ v_mine
      or exists (select 1 from public.member_stores where member_id = m.id and voided_at is null and not store_id = any (v_mine))) then
    raise exception 'more_than_you' using errcode = '42501';
  end if;

  foreach a in array gioco.areas() loop
    select level into v_role from public.permissions where role_id = p_role and area = a and page is null and voided_at is null;
    v_role := coalesce(v_role, '');
    v_exc := p_exceptions ->> a;
    if v_exc = v_role then v_exc := null; end if;
    perform gioco.must_have(m.company_id, a, gioco.member_level(m.id, a));
    perform gioco.must_have(m.company_id, a, coalesce(v_exc, v_role));
    if v_exc is null then
      update public.permissions set voided_at = now() where member_id = m.id and area = a and page is null and voided_at is null;
    else
      update public.permissions set level = v_exc where member_id = m.id and area = a and page is null and voided_at is null;
      if not found then
        insert into public.permissions (company_id, member_id, area, level) values (m.company_id, m.id, a, v_exc);
      end if;
    end if;
  end loop;
  update public.members set role_id = p_role, all_stores = coalesce(p_all_stores, false) where id = m.id;
  update public.member_stores set voided_at = now() where member_id = m.id and voided_at is null and not store_id = any (p_stores);
  foreach s in array p_stores loop
    if not exists (select 1 from public.member_stores where member_id = m.id and store_id = s and voided_at is null) then
      insert into public.member_stores (company_id, member_id, store_id) values (m.company_id, m.id, s);
    end if;
  end loop;
end $$;

-- Giving or taking the administrator status: only an administrator with that right, and never to themselves.
create or replace function public.set_admin(p_member uuid, p_admin boolean, p_can_grant boolean) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare m public.members;
begin
  select * into m from public.members where id = p_member and voided_at is null;
  if not exists (select 1 from gioco.me(m.company_id) me join public.members x on x.id = me.id
                  where x.role = 'admin' and x.can_grant_admin and not me.by_pin) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if m.id = (select id from gioco.me(m.company_id)) then raise exception 'own_access' using errcode = '42501'; end if;
  if p_admin and m.user_id is null then raise exception 'needs_email'; end if;
  update public.members set role = case when p_admin then 'admin' else 'member' end,
    can_grant_admin = p_admin and coalesce(p_can_grant, false) where id = m.id;
end $$;

-- ------------------------------------------------ what already existed, adapted
create or replace function public.pin_sign_in(p_name text, p_pin text, p_ip_hash text) returns jsonb
language plpgsql volatile security definer set search_path = public, extensions, pg_temp as $$
declare
  v_login text := left(gioco.normalize_name(p_name), 80);
  v_ids uuid[]; v_person uuid; v_company uuid; v_person_name text; v_hash text; v_set_at timestamptz;
  v_since timestamptz; v_ok boolean; v_user uuid;
begin
  if v_login = '' or p_pin !~ '^[0-9]{6}$' then return jsonb_build_object('status', 'wrong'); end if;
  perform pg_advisory_xact_lock(hashtextextended('pin:' || v_login, 0));
  select array_agg(distinct p.id) into v_ids
    from public.people p join public.store_pins s on s.person_id = p.id and s.voided_at is null
   where p.active and p.voided_at is null
     and v_login in (gioco.normalize_name(p.name), split_part(gioco.normalize_name(p.name), ' ', 1));
  if array_length(v_ids, 1) = 1 then
    select p.id, p.company_id, p.name into v_person, v_company, v_person_name from public.people p where p.id = v_ids[1];
    select s.pin_hash, s.created_at into v_hash, v_set_at from public.store_pins s
     where s.person_id = v_person and s.voided_at is null order by s.created_at desc limit 1;
  end if;
  select greatest(coalesce(max(at), '-infinity'), coalesce(v_set_at, '-infinity')) into v_since
    from gioco.pin_attempts where login = v_login and succeeded;
  if (select count(*) from gioco.pin_attempts where login = v_login and not succeeded
        and at > greatest(v_since, now() - interval '15 minutes')) >= 5
     or (select count(*) from gioco.pin_attempts where login = v_login and not succeeded
        and at > greatest(v_since, now() - interval '24 hours')) >= 20
     or (select count(*) from gioco.pin_attempts where ip_hash = p_ip_hash and not succeeded
        and at > now() - interval '15 minutes') >= 30 then
    return jsonb_build_object('status', 'locked');
  end if;
  if v_hash is null then
    perform extensions.crypt(p_pin, extensions.gen_salt('bf', 10)); -- same time as a real check
    v_ok := false;
  else
    v_ok := extensions.crypt(gioco.pin_prehash(v_person, p_pin), v_hash) = v_hash;
  end if;
  insert into gioco.pin_attempts (login, ip_hash, succeeded) values (v_login, p_ip_hash, v_ok);
  if not v_ok then return jsonb_build_object('status', 'wrong'); end if;
  if exists (select 1 from public.members m where m.person_id = v_person and m.voided_at is null and not m.active) then
    return jsonb_build_object('status', 'no_access');
  end if;
  select m.pin_user_id into v_user from public.members m where m.person_id = v_person and m.voided_at is null limit 1;
  return jsonb_build_object('status', 'ok', 'person_id', v_person, 'company_id', v_company,
                            'name', v_person_name, 'user_id', v_user);
end $$;

create or replace function public.pin_link_user(p_person uuid, p_email text) returns uuid
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare v_user uuid; v_company uuid; v_name text;
begin
  perform pg_advisory_xact_lock(hashtextextended('link:' || p_person::text, 0));
  select id into v_user from auth.users where email = lower(p_email);
  select company_id, name into v_company, v_name from public.people where id = p_person and active and voided_at is null;
  if v_user is null or v_company is null then raise exception 'Pessoa ou conta inexistente.'; end if;
  update public.members set pin_user_id = v_user where person_id = p_person and pin_user_id is null and voided_at is null;
  if not found and not exists (select 1 from public.members where person_id = p_person and voided_at is null) then
    insert into public.members (company_id, pin_user_id, person_id, name, role) values (v_company, v_user, p_person, v_name, 'staff');
  end if;
  return v_user;
end $$;

create or replace function gioco.t_person_left() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if (not new.active or new.voided_at is not null) and old.active and old.voided_at is null then
    update public.members set active = false where person_id = new.id and role <> 'admin' and active;
  end if;
  return new;
end $$;

create or replace function gioco.must_be_admin(p_company uuid) returns void
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if gioco.my_role(p_company) is distinct from 'admin' then raise exception 'forbidden' using errcode = '42501'; end if;
end $$;

create or replace function public.set_account_active(p_member uuid, p_active boolean) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare m public.members;
begin
  select * into m from public.members where id = p_member and voided_at is null;
  perform gioco.must_be_admin(m.company_id);
  if m.id = (select id from gioco.me(m.company_id)) then raise exception 'own_account'; end if;
  if p_active and m.person_id is not null and not exists
     (select 1 from public.people where id = m.person_id and active and voided_at is null) then raise exception 'person_left'; end if;
  update public.members set active = p_active where id = p_member;
end $$;

create or replace function public.admin_accounts(p_company uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform gioco.must_be_admin(p_company);
  return (select coalesce(jsonb_agg(to_jsonb(x) order by gioco.normalize_name(x.name)), '[]'::jsonb) from (
    select p.id as person_id, m.id as member_id, p.name, p.job_title, m.role = 'admin' as is_admin,
           (select r.name from public.roles r where r.id = m.role_id) as role_name, m.email, m.active,
           (m.id = (select id from gioco.me(p_company))) is true as is_me,
           m.user_id is not null as by_email,
           exists (select 1 from public.store_pins s where s.person_id = p.id and s.voided_at is null) as has_pin,
           (select max(u.last_sign_in_at) from auth.users u where u.id in (m.user_id, m.pin_user_id)) as last_sign_in_at
      from public.people p
      left join lateral (select * from public.members x where x.person_id = p.id and x.company_id = p_company
                            and x.voided_at is null order by x.active desc limit 1) m on true
     where p.company_id = p_company and p.voided_at is null and (p.active or m.id is not null)
    union all
    select null, m.id, m.name, null, m.role = 'admin', (select r.name from public.roles r where r.id = m.role_id), m.email, m.active,
           (m.id = (select id from gioco.me(p_company))) is true, m.user_id is not null, false,
           (select max(u.last_sign_in_at) from auth.users u where u.id in (m.user_id, m.pin_user_id))
      from public.members m
     where m.company_id = p_company and m.voided_at is null and m.person_id is null
  ) x);
end $$;

create or replace function public.set_my_language(p_company uuid, p_language text) returns void
language sql volatile security definer set search_path = public, pg_temp as $$
  update public.members set language = p_language
   where company_id = p_company and auth.uid() in (user_id, pin_user_id) and active and voided_at is null;
$$;

create or replace function public.my_access() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'company_id', c.id, 'company_name', c.name, 'branding', c.branding,
    'company_language', c.language, 'language', m.language,
    'name', m.name, 'is_admin', me.is_admin and not me.by_pin,
    'role_name', (select r.name from public.roles r where r.id = m.role_id),
    'areas', (select jsonb_object_agg(a, case when gioco.can(c.id, a, 'write') then 'write'
                                              when gioco.can(c.id, a, 'read') then 'read' else '' end)
                from unnest(gioco.areas() || array['personal']) a)
    ) order by c.name), '[]'::jsonb)
  from public.members m join public.companies c on c.id = m.company_id
  cross join lateral gioco.me(c.id) me
  where m.id = me.id and c.active and c.voided_at is null
$$;

-- The change log only shows what each person can also see in the area it came from.
alter policy can_read on public.audit_log using (gioco.can(company_id, 'system', 'read')
  and gioco.can(company_id, coalesce((select t.area from gioco.tables t where t.table_name = audit_log.table_name), 'system'), 'read'));
grant select on gioco.tables to authenticated;

-- ------------------------------------------------------------------ grants
revoke all on function public.save_role(uuid, uuid, text, jsonb), public.archive_role(uuid), public.access_overview(uuid),
  public.save_access(uuid, uuid, jsonb, boolean, uuid[]), public.set_admin(uuid, boolean, boolean) from public, anon;
grant execute on function public.save_role(uuid, uuid, text, jsonb), public.archive_role(uuid), public.access_overview(uuid),
  public.save_access(uuid, uuid, jsonb, boolean, uuid[]), public.set_admin(uuid, boolean, boolean) to authenticated;
