-- The owner of the platform (Manel): the only one who sees the map at /app/map.
-- It is not a role of any company: customers never have it. Changed only here, by migration.
create table if not exists gioco.platform_owners (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table gioco.platform_owners enable row level security;
revoke all on gioco.platform_owners from public, anon, authenticated;

-- Today there is one administrator in the whole base: Manel.
insert into gioco.platform_owners (user_id)
select m.user_id from members m
where m.role = 'admin' and m.active and m.voided_at is null and m.user_id is not null
order by m.created_at
limit 1
on conflict do nothing;

create or replace function public.i_own_the_platform() returns boolean
language sql stable security definer set search_path = gioco, public as $$
  select exists (select 1 from gioco.platform_owners where user_id = auth.uid())
$$;
revoke all on function public.i_own_the_platform() from public, anon;
grant execute on function public.i_own_the_platform() to authenticated;
