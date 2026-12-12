-- =====================================================================
-- Fixes of the reviews of 12/12/2026 (administrator area).
--  1. The email of somebody else (which is also what they sign in with)
--     is changed only by an administrator, and the change is kept in the
--     access history.
--  2. Handed items: no date in the future, no return before the handing.
--  3. Every security definer function has pg_temp at the end of its
--     search_path.
-- =====================================================================

-- ------------------------------------------------------------ 1. email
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
    -- The email of somebody else is how they sign in: only an administrator changes it.
    'email', not v_mine and v_admin and gioco.can_on('edit_profile_email', m.id) and gioco.fits(a, m),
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

-- The email of someone, which is also what they sign in with.
create or replace function gioco.change_email(m public.members, p_email text) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare v text := nullif(lower(trim(coalesce(p_email, ''))), '');
begin
  if v is not distinct from m.email then return; end if;
  -- Somebody else's: administrators only, whatever the person page says.
  if m.id is distinct from (select id from gioco.me(m.company_id)) then perform gioco.must_be_admin(m.company_id); end if;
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
  perform gioco.log_access(m.company_id, 'email_changed', null, m.id,
    jsonb_build_object('email', coalesce(m.email, '')), jsonb_build_object('email', coalesce(v, '')));
end $$;

-- ------------------------------------------------------------ 2. items
-- One day of margin: the server counts days in UTC, the store may be a day ahead.
create or replace function public.hand_item(p_member uuid, p_name text, p_on date default current_date) returns uuid
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare m public.members; v_id uuid;
begin
  select * into m from public.members where id = p_member and voided_at is null;
  if m.id is null or not gioco.can_open(m.id) or not (gioco.person_can(m) ->> 'items')::boolean then raise exception 'forbidden' using errcode = '42501'; end if;
  if trim(coalesce(p_name, '')) = '' or length(p_name) > 120 or p_on is null or p_on > current_date + 1 then raise exception 'invalid_item'; end if;
  insert into public.handed_items (company_id, member_id, name, handed_on) values (m.company_id, m.id, trim(p_name), p_on) returning id into v_id;
  return v_id;
end $$;
create or replace function public.return_item(p_item uuid, p_on date default current_date) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare m public.members; v_handed date;
begin
  select x.* into m from public.handed_items h join public.members x on x.id = h.member_id
   where h.id = p_item and h.voided_at is null and h.returned_on is null;
  select handed_on into v_handed from public.handed_items where id = p_item;
  if m.id is null or not gioco.can_open(m.id) or not (gioco.person_can(m) ->> 'items')::boolean then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_on is null or p_on > current_date + 1 or p_on < v_handed then raise exception 'invalid_item'; end if;
  update public.handed_items set returned_on = p_on where id = p_item;
end $$;

-- ------------------------------------------------------- 3. search_path
do $f$
declare r record; v text;
begin
  for r in select p.oid::regprocedure as f, c from pg_proc p join pg_namespace n on n.oid = p.pronamespace,
             unnest(p.proconfig) c
            where n.nspname in ('public', 'gioco') and p.prosecdef and c like 'search_path=%' and c not like '%pg_temp%'
              and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e') loop
    v := substr(r.c, length('search_path=') + 1) || ', pg_temp';
    execute format('alter function %s set search_path = %s', r.f, v);
  end loop;
end $f$;
