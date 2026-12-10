-- =====================================================================
-- Sign-in for the new OS: staff PIN checked on the server with a limit of
-- attempts, what each account can see, company branding.
-- =====================================================================

-- Logo and accent colour of each company. Empty = the base look.
-- { "logo_url": text, "accent": css colour, "accent_foreground": css colour }
alter table public.companies add column if not exists branding jsonb not null default '{}';

-- ---------------------------------------------------------------- staff PIN
-- Lives in the gioco schema, which the API does not expose.
create table if not exists gioco.pin_attempts (
  id         bigint generated always as identity primary key,
  login      text not null,
  ip_hash    text not null,
  succeeded  boolean not null,
  at         timestamptz not null default clock_timestamp()
);
create index if not exists pin_attempts_login on gioco.pin_attempts (login, at desc);
create index if not exists pin_attempts_ip on gioco.pin_attempts (ip_hash, at desc);
alter table gioco.pin_attempts enable row level security;
revoke all on gioco.pin_attempts from public, anon, authenticated, service_role;

create or replace function gioco.normalize_name(p text) returns text language sql immutable as $$
  select regexp_replace(translate(lower(trim(coalesce(p, ''))),
    'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn'), '\s+', ' ', 'g')
$$;

-- Only the sign-in Worker (service_role) calls this. Limits:
--   · 5 wrong PINs in a row for a name  → 15 minutes
--   · 20 wrong in 24 h for a name       → until the 24 h pass or a new PIN is set
--   · 30 wrong in 15 minutes from one network → 15 minutes
-- An unknown name counts and answers exactly like a wrong PIN.
create or replace function public.pin_sign_in(p_name text, p_pin text, p_ip_hash text) returns jsonb
language plpgsql volatile security definer set search_path = public, extensions, pg_temp as $$
declare
  v_login text := left(gioco.normalize_name(p_name), 80);
  v_ids uuid[]; v_person uuid; v_company uuid; v_person_name text; v_hash text; v_set_at timestamptz;
  v_since timestamptz; v_ok boolean; v_user uuid;
begin
  if v_login = '' or p_pin !~ '^[0-9]{6}$' then return jsonb_build_object('status', 'wrong'); end if;
  -- Two attempts for the same name never run at the same time.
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
    -- same work as a real check, so the answer time does not reveal who exists
    perform extensions.crypt(p_pin, extensions.gen_salt('bf', 10));
    v_ok := false;
  else
    v_ok := extensions.crypt(gioco.pin_prehash(v_person, p_pin), v_hash) = v_hash;
  end if;
  insert into gioco.pin_attempts (login, ip_hash, succeeded) values (v_login, p_ip_hash, v_ok);
  if not v_ok then return jsonb_build_object('status', 'wrong'); end if;

  -- A PIN only opens staff access: anyone with a higher role uses the password.
  if exists (select 1 from public.members m where m.person_id = v_person and m.role <> 'staff'
               and m.voided_at is null) then
    return jsonb_build_object('status', 'email_required');
  end if;
  if exists (select 1 from public.members m where m.person_id = v_person and m.role = 'staff'
               and m.voided_at is null and not m.active) then
    return jsonb_build_object('status', 'no_access');
  end if;
  select m.user_id into v_user from public.members m
   where m.person_id = v_person and m.role = 'staff' and m.voided_at is null limit 1;
  return jsonb_build_object('status', 'ok', 'person_id', v_person, 'company_id', v_company,
                            'name', v_person_name, 'user_id', v_user);
end $$;

-- First PIN sign-in of a person: ties the new login to the team.
create or replace function public.pin_link_user(p_person uuid, p_email text) returns uuid
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare v_user uuid; v_company uuid; v_name text;
begin
  perform pg_advisory_xact_lock(hashtextextended('link:' || p_person::text, 0));
  select id into v_user from auth.users where email = lower(p_email);
  select company_id, name into v_company, v_name from public.people
   where id = p_person and active and voided_at is null;
  if v_user is null or v_company is null then raise exception 'Pessoa ou conta inexistente.'; end if;
  if not exists (select 1 from public.members where person_id = p_person and voided_at is null) then
    insert into public.members (company_id, user_id, person_id, name, role) values (v_company, v_user, p_person, v_name, 'staff');
  end if;
  return v_user;
end $$;

-- Someone who leaves the team loses the staff access right away.
create or replace function gioco.t_person_left() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if (not new.active or new.voided_at is not null) and old.active and old.voided_at is null then
    update public.members set active = false where person_id = new.id and role = 'staff' and active;
  end if;
  return new;
end $$;
drop trigger if exists person_left on public.people;
create trigger person_left after update on public.people for each row execute function gioco.t_person_left();

-- -------------------------------------------------- managers (email + password)
-- After Supabase sends the invitation, the Worker records the role here.
create or replace function public.add_member_by_email(p_company uuid, p_email text, p_name text, p_role text,
                                                      p_person uuid, p_by uuid) returns uuid
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare v_user uuid; v_id uuid;
begin
  select id into v_user from auth.users where email = lower(p_email);
  if v_user is null then raise exception 'Não há conta com este email.'; end if;
  if p_person is not null and not exists (select 1 from public.people where id = p_person and company_id = p_company) then
    raise exception 'Essa pessoa é de outra empresa.';
  end if;
  select id into v_id from public.members where company_id = p_company and user_id = v_user;
  if v_id is null then
    insert into public.members (company_id, user_id, person_id, name, email, role, created_by)
    values (p_company, v_user, p_person, p_name, lower(p_email), p_role, p_by) returning id into v_id;
  end if;
  return v_id;
end $$;

-- ------------------------------------------------------- what the app asks
-- Companies, role and areas of whoever is signed in.
create or replace function public.my_access() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'company_id', c.id, 'company_name', c.name, 'branding', c.branding,
    'name', m.name, 'role', m.role,
    'areas', (select jsonb_object_agg(a, case when gioco.can(c.id, a, 'write') then 'write'
                                              when gioco.can(c.id, a, 'read') then 'read' else '' end)
                from unnest(array['sales','banking','suppliers','costs','product','stock','cash','team',
                  'team_sensitive','store','calendar','brand','personal','settings','system']) a)
    ) order by c.name), '[]'::jsonb)
  from public.members m join public.companies c on c.id = m.company_id
  where m.user_id = auth.uid() and m.active and m.voided_at is null and c.active and c.voided_at is null
$$;

-- The team and how each person signs in. Only who can write sensitive team data.
create or replace function public.access_list(p_company uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not gioco.can(p_company, 'team_sensitive', 'write') then raise exception 'Sem permissão.' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'person_id', p.id, 'name', p.name, 'job_title', p.job_title,
      'has_pin', exists (select 1 from public.store_pins s where s.person_id = p.id and s.voided_at is null),
      'role', m.role, 'email', m.email) order by p.name), '[]'::jsonb)
    from public.people p
    left join lateral (select role, email from public.members x where x.person_id = p.id and x.voided_at is null and x.active
                        order by (role = 'staff') limit 1) m on true
    where p.company_id = p_company and p.active and p.voided_at is null);
end $$;

-- ------------------------------------------------------------ permissions
revoke all on function public.pin_sign_in(text, text, text) from public, anon, authenticated;
revoke all on function public.pin_link_user(uuid, text) from public, anon, authenticated;
revoke all on function public.add_member_by_email(uuid, text, text, text, uuid, uuid) from public, anon, authenticated;
revoke all on function public.my_access() from public, anon;
revoke all on function public.access_list(uuid) from public, anon;
grant execute on function public.pin_sign_in(text, text, text) to service_role;
grant execute on function public.pin_link_user(uuid, text) to service_role;
grant execute on function public.add_member_by_email(uuid, text, text, text, uuid, uuid) to service_role;
grant execute on function public.my_access() to authenticated;
grant execute on function public.access_list(uuid) to authenticated;

-- ----------------------------------------------------------- private contacts
-- A contact marked private is only for whoever can edit contacts.
drop policy if exists private_contacts on public.contacts;
create policy private_contacts on public.contacts as restrictive for select to authenticated
  using (coalesce(data ->> 'privado', 'false') <> 'true' or gioco.can(company_id, 'suppliers', 'write'));
