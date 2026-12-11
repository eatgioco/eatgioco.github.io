-- =====================================================================
-- Languages: every company has a default one and each person may choose
-- their own. English is the base; the texts live in web/src/i18n.
-- =====================================================================
alter table public.companies add column if not exists language text not null default 'en'
  check (language ~ '^[a-z]{2}$');
alter table public.members add column if not exists language text check (language ~ '^[a-z]{2}$');

-- Own language, in that company. null = the one of the company.
create or replace function public.set_my_language(p_company uuid, p_language text) returns void
language sql volatile security definer set search_path = public, pg_temp as $$
  update public.members set language = p_language
   where company_id = p_company and user_id = auth.uid() and active and voided_at is null;
$$;
revoke all on function public.set_my_language(uuid, text) from public, anon;
grant execute on function public.set_my_language(uuid, text) to authenticated;

create or replace function public.my_access() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'company_id', c.id, 'company_name', c.name, 'branding', c.branding,
    'company_language', c.language, 'language', m.language,
    'name', m.name, 'role', m.role,
    'areas', (select jsonb_object_agg(a, case when gioco.can(c.id, a, 'write') then 'write'
                                              when gioco.can(c.id, a, 'read') then 'read' else '' end)
                from unnest(array['sales','banking','suppliers','costs','product','stock','cash','team',
                  'team_sensitive','store','calendar','brand','personal','settings','system']) a)
    ) order by c.name), '[]'::jsonb)
  from public.members m join public.companies c on c.id = m.company_id
  where m.user_id = auth.uid() and m.active and m.voided_at is null and c.active and c.voided_at is null
$$;
