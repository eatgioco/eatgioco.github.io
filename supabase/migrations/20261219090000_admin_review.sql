-- Independent review of the administrator page (12/12/2026).

-- 1. Add person: the personal and contract details are only written by whoever may edit
--    personal information. access_overview tells the screen, which then hides those sections.
do $f$
declare d text; n text;
  fix text[][] := array[
    ['public.add_person(uuid, jsonb)', 'perform gioco.save_details(v_id, p -> ''details'');',
     'if coalesce(p -> ''details'', ''{}''::jsonb) <> ''{}''::jsonb
     and gioco.my_grant(p_company, ''edit_personal_info'') = '''' then
    raise exception ''forbidden'' using errcode = ''42501'';
  end if;
  perform gioco.save_details(v_id, p -> ''details'');'],
    ['public.access_overview(uuid)', '''can_add'', v_add,',
     '''can_add'', v_add, ''can_add_details'', gioco.my_grant(p_company, ''edit_personal_info'') <> '''',']];
  x text[];
begin
  foreach x slice 1 in array fix loop
    d := pg_get_functiondef(x[1]::regprocedure);
    n := replace(d, x[2], x[3]);
    if n = d then raise exception '% changed', x[1]; end if;
    execute n;
  end loop;
end $f$;

-- 2. An account made for a PIN only counts when it came in through the PIN (a one-time
--    session from the Worker), never with a password set on it afterwards.
create or replace function gioco.me(p_company uuid) returns table (id uuid, is_admin boolean, by_pin boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  select m.id, m.role = 'admin', m.user_id is distinct from auth.uid()
    from public.members m
   where m.company_id = p_company and m.active and m.voided_at is null
     and (auth.uid() = m.user_id
       or (auth.uid() = m.pin_user_id
           and not coalesce(auth.jwt() -> 'amr' @> '[{"method": "password"}]'::jsonb, false)))
   limit 1
$$;
