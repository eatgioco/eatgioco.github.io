-- A role's people are the ones the pages show: a person taken off the list does not count.
create or replace function gioco.role_people(p_role uuid) returns int
language sql stable security definer set search_path = public, pg_temp as $$
  select count(*)::int from public.members m left join public.people p on p.id = m.person_id
   where m.role_id = p_role and m.role <> 'admin' and m.voided_at is null and p.voided_at is null
$$;
do $f$ declare d text; n text; begin
  d := pg_get_functiondef('public.access_overview(uuid)'::regprocedure);
  n := replace(d, $a$(select count(*) from public.members m where m.role_id = r.id and m.voided_at is null and m.role <> 'admin')$a$, 'gioco.role_people(r.id)');
  if n = d then raise exception 'access_overview changed'; end if;
  execute n;
  d := pg_get_functiondef('public.archive_role(uuid)'::regprocedure);
  n := replace(d, 'if exists (select 1 from public.members where role_id = p_role and voided_at is null) then', 'if gioco.role_people(p_role) > 0 then');
  -- whoever is left with it (administrators, people off the list) is left with no role
  n := replace(n, 'update public.roles set voided_at = now() where id = p_role;',
    'update public.members set role_id = null where role_id = p_role; update public.roles set voided_at = now() where id = p_role;');
  if n = d then raise exception 'archive_role changed'; end if;
  execute n;
end $f$;
