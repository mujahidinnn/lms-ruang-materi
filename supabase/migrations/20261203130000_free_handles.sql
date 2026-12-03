-- Which of these public profile addresses nobody else holds, for the
-- suggestion on /profil. Handles are public addresses anyway.
create function public.free_handles(p_handles text[])
returns setof text
language sql stable security definer set search_path = ''
as $$
  select h
  from unnest(p_handles[1:10]) with ordinality as c(h, n)
  where h ~ '^[a-z0-9-]{3,30}$'
    and not exists (select 1 from public.profiles p where p.public_handle = c.h and p.user_id is distinct from (select auth.uid()))
  order by n
$$;

revoke execute on function public.free_handles(text[]) from public, anon;
grant execute on function public.free_handles(text[]) to authenticated;
