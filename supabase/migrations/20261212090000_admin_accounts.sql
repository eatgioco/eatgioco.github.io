-- =====================================================================
-- Administrator page, accounts: list, create and (de)activate. Only an
-- administrator of the company gets anything out of these functions.
-- An account is a row of members; a staff account exists before its first
-- sign-in (user_id stays empty until the PIN is used once).
-- =====================================================================

create or replace function gioco.must_be_admin(p_company uuid) returns void
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if gioco.my_role(p_company) is distinct from 'admin' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end $$;

-- The team plus every account, with or without a person behind it.
create or replace function public.admin_accounts(p_company uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform gioco.must_be_admin(p_company);
  return (select coalesce(jsonb_agg(to_jsonb(x) order by gioco.normalize_name(x.name)), '[]'::jsonb) from (
    select p.id as person_id, m.id as member_id, p.name, p.job_title, m.role, m.email, m.active,
           (m.user_id = auth.uid()) is true as is_me,
           exists (select 1 from public.store_pins s where s.person_id = p.id and s.voided_at is null) as has_pin,
           u.last_sign_in_at
      from public.people p
      left join lateral (select * from public.members x where x.person_id = p.id and x.company_id = p_company
                            and x.voided_at is null order by x.active desc, (x.role = 'staff') limit 1) m on true
      left join auth.users u on u.id = m.user_id
     where p.company_id = p_company and p.voided_at is null and (p.active or m.id is not null)
    union all
    select null, m.id, m.name, null, m.role, m.email, m.active, (m.user_id = auth.uid()) is true, false, u.last_sign_in_at
      from public.members m left join auth.users u on u.id = m.user_id
     where m.company_id = p_company and m.voided_at is null and m.person_id is null
  ) x);
end $$;

-- A staff account: name + PIN. p_person = someone already in the team, or null for a new person.
create or replace function public.create_staff_account(p_company uuid, p_person uuid, p_name text, p_job text, p_pin text)
returns uuid language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare v_person uuid := p_person; v_name text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'); v_id uuid; v_login text;
begin
  perform gioco.must_be_admin(p_company);
  perform pg_advisory_xact_lock(hashtextextended('accounts:' || p_company::text, 0));
  if v_person is not null then
    select name into v_name from public.people where id = v_person and company_id = p_company and active and voided_at is null;
    if v_name is null then raise exception 'person_not_found'; end if;
    if exists (select 1 from public.members where person_id = v_person and voided_at is null) then
      raise exception 'has_account';
    end if;
  else
    if v_name = '' or length(v_name) > 80 then raise exception 'invalid_name'; end if;
    -- The PIN sign-in finds people by full or first name: a new name cannot make anyone ambiguous.
    v_login := gioco.normalize_name(v_name);
    if exists (select 1 from public.people p where p.active and p.voided_at is null
                 and (v_login in (gioco.normalize_name(p.name), split_part(gioco.normalize_name(p.name), ' ', 1))
                      or gioco.normalize_name(p.name) = split_part(v_login, ' ', 1))) then
      raise exception 'name_taken';
    end if;
    insert into public.people (company_id, name, job_title, active)
    values (p_company, v_name, nullif(trim(coalesce(p_job, '')), ''), true) returning id into v_person;
  end if;
  insert into public.members (company_id, person_id, name, role) values (p_company, v_person, v_name, 'staff') returning id into v_id;
  perform public.set_store_pin(v_person, p_pin);
  return v_id;
end $$;

-- Takes effect on the next thing the person tries to do: every rule asks for an active member.
create or replace function public.set_account_active(p_member uuid, p_active boolean) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare m public.members;
begin
  select * into m from public.members where id = p_member and voided_at is null;
  perform gioco.must_be_admin(m.company_id);
  if m.user_id = auth.uid() then raise exception 'own_account'; end if;
  if p_active and m.person_id is not null and not exists
     (select 1 from public.people where id = m.person_id and active and voided_at is null) then
    raise exception 'person_left';
  end if;
  update public.members set active = p_active where id = p_member;
end $$;

-- First PIN sign-in: fills in the account created above.
create or replace function public.pin_link_user(p_person uuid, p_email text) returns uuid
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare v_user uuid; v_company uuid; v_name text;
begin
  perform pg_advisory_xact_lock(hashtextextended('link:' || p_person::text, 0));
  select id into v_user from auth.users where email = lower(p_email);
  select company_id, name into v_company, v_name from public.people
   where id = p_person and active and voided_at is null;
  if v_user is null or v_company is null then raise exception 'Pessoa ou conta inexistente.'; end if;
  update public.members set user_id = v_user
   where person_id = p_person and role = 'staff' and user_id is null and voided_at is null;
  if not found and not exists (select 1 from public.members where person_id = p_person and voided_at is null) then
    insert into public.members (company_id, user_id, person_id, name, role) values (v_company, v_user, p_person, v_name, 'staff');
  end if;
  return v_user;
end $$;

-- PINs are now only for the administrator.
create or replace function public.set_store_pin(p_person uuid, p_pin text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare v_company uuid;
begin
  select company_id into v_company from public.people where id = p_person;
  perform gioco.must_be_admin(v_company);
  if p_pin is null or p_pin !~ '^[0-9]{6}$' or p_pin in ('000000', '123456') or p_pin ~ '^(.)\1{5}$' then
    raise exception 'PIN fraco ou inválido: têm de ser 6 dígitos, não sequenciais nem repetidos.';
  end if;
  update public.store_pins set voided_at = now() where person_id = p_person and voided_at is null;
  insert into public.store_pins (company_id, person_id, pin_hash, set_at)
  values (v_company, p_person, extensions.crypt(gioco.pin_prehash(p_person, p_pin), extensions.gen_salt('bf', 10)), now());
end $$;

-- The old list of the Acessos page is replaced by admin_accounts.
drop function if exists public.access_list(uuid);

revoke all on function gioco.must_be_admin(uuid) from public, anon;
revoke all on function public.admin_accounts(uuid) from public, anon;
revoke all on function public.create_staff_account(uuid, uuid, text, text, text) from public, anon;
revoke all on function public.set_account_active(uuid, boolean) from public, anon;
grant execute on function public.admin_accounts(uuid) to authenticated;
grant execute on function public.create_staff_account(uuid, uuid, text, text, text) to authenticated;
grant execute on function public.set_account_active(uuid, boolean) to authenticated;
