-- Particle effects (lib/avatar-fx.ts), bought like any part ("e-N") and
-- stored as a suffix on the avatar: "peep-3~e-5".
alter table public.profiles drop constraint profiles_avatar_check;
alter table public.profiles add constraint profiles_avatar_check check (avatar ~ '^(google|[0-5]-[0-5]-[0-5]|peep-([0-9]|[1-3][0-9]|4[01])|r(-(0|[1-9][0-9]?)){6})(~e-([0-9]|1[01]))?$');
alter table public.avatar_parts drop constraint avatar_parts_part_check;
alter table public.avatar_parts add constraint avatar_parts_part_check check (part ~ '^([0-2]-[0-5]|peep-([0-9]|[1-3][0-9]|4[01])|[hfgbc]-(0|[1-9][0-9]?)|e-([0-9]|1[01]))$');

create or replace function public.avatar_price(p_part text)
returns table (price int, badge int)
language sql immutable set search_path = ''
as $$
  select l.price, l.badge
  from (values
    ('0-3', 40, 0),
    ('0-4', 60, 0),
    ('0-5', 80, 0),
    ('1-3', 50, 0),
    ('1-4', 80, 0),
    ('1-5', 120, 0),
    ('2-2', 30, 0),
    ('2-3', 80, 0),
    ('2-4', 150, 0),
    ('2-5', 300, 1),
    ('peep-4', 60, 0),
    ('peep-5', 60, 0),
    ('peep-6', 100, 0),
    ('peep-7', 100, 0),
    ('peep-8', 150, 0),
    ('peep-9', 150, 0),
    ('peep-10', 200, 0),
    ('peep-11', 300, 0),
    ('peep-18', 60, 0),
    ('peep-19', 60, 0),
    ('peep-20', 60, 0),
    ('peep-21', 60, 0),
    ('peep-22', 60, 0),
    ('peep-23', 60, 0),
    ('peep-24', 80, 0),
    ('peep-25', 80, 0),
    ('peep-26', 80, 0),
    ('peep-27', 80, 0),
    ('peep-28', 100, 0),
    ('peep-29', 100, 0),
    ('peep-30', 100, 0),
    ('peep-31', 100, 0),
    ('peep-32', 100, 0),
    ('peep-33', 100, 0),
    ('peep-34', 100, 0),
    ('peep-35', 150, 0),
    ('peep-36', 150, 0),
    ('peep-37', 150, 0),
    ('peep-38', 200, 0),
    ('peep-39', 200, 0),
    ('peep-40', 300, 0),
    ('peep-41', 300, 0)
  ) as l(part, price, badge)
  where l.part = p_part
  union all
  select r.price, 0
  from (values
    ('h', 12, 23, 40),
    ('h', 24, 31, 80),
    ('h', 32, 35, 120),
    ('h', 36, 39, 150),
    ('f', 8, 13, 30),
    ('f', 14, 17, 80),
    ('g', 3, 6, 40),
    ('g', 7, 8, 80),
    ('g', 9, 9, 120),
    ('b', 4, 10, 30),
    ('b', 11, 16, 80),
    ('c', 8, 15, 40),
    ('c', 16, 19, 100),
    ('e', 0, 0, 60),
    ('e', 1, 1, 60),
    ('e', 2, 2, 80),
    ('e', 3, 3, 80),
    ('e', 4, 4, 100),
    ('e', 5, 5, 100),
    ('e', 6, 6, 150),
    ('e', 7, 7, 150),
    ('e', 8, 8, 200),
    ('e', 9, 9, 200),
    ('e', 10, 10, 300),
    ('e', 11, 11, 300)
  ) as r(slot, first, last, price)
  where p_part ~ '^[hfgbce]-[0-9]+$'
    and r.slot = split_part(p_part, '-', 1)
    and split_part(p_part, '-', 2)::int between r.first and r.last
$$;

create or replace function public.avatar_locks()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_base text := split_part(new.avatar, '~', 1);
  s text[] := string_to_array(split_part(new.avatar, '~', 1), '-');
  v_parts text[] := case
    when v_base = 'google' then '{}'::text[]
    when v_base like 'peep-%' then array[v_base]
    when v_base like 'r-%' then array['h-' || s[2], 'f-' || s[3], 'g-' || s[4], 'b-' || s[5], 'c-' || s[6]]
    else array['0-' || s[1], '1-' || s[2], '2-' || s[3]]
  end || array[split_part(new.avatar, '~', 2)];
begin
  if exists (
    select 1
    from unnest(v_parts) as w(part)
    cross join lateral public.avatar_price(w.part) price
    where not exists (select 1 from public.avatar_parts o where o.user_id = new.user_id and o.part = w.part)
  ) then
    raise exception 'avatar_locked' using errcode = 'check_violation';
  end if;
  return new;
end
$$;

-- The Google photo keeps its effect.
create or replace function public.shown_avatar(p_user uuid)
returns text
language sql stable security definer set search_path = ''
as $$
  select case when split_part(p.avatar, '~', 1) = 'google'
    then (
      select i.identity_data ->> 'avatar_url' from auth.identities i
      where i.user_id = p.user_id and i.provider = 'google'
        and i.identity_data ->> 'avatar_url' ~ '^https://lh[0-9]\.googleusercontent\.com/'
      limit 1
    ) || coalesce('~' || nullif(split_part(p.avatar, '~', 2), ''), '')
    else p.avatar end
  from public.profiles p
  where p.user_id = p_user
$$;
