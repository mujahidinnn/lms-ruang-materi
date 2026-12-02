-- Character avatars (public/peeps), stored as "peep-N": four free, eight
-- bought with points. Prices mirror PRICES in lib/avatar.ts.
alter table public.profiles drop constraint profiles_avatar_check;
alter table public.profiles add constraint profiles_avatar_check check (avatar ~ '^(google|[0-5]-[0-5]-[0-5]|peep-([0-9]|1[01]))$');
alter table public.avatar_parts drop constraint avatar_parts_part_check;
alter table public.avatar_parts add constraint avatar_parts_part_check check (part ~ '^([0-2]-[0-5]|peep-([0-9]|1[01]))$');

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
    ('peep-11', 300, 0)
  ) as l(part, price, badge)
  where l.part = p_part
$$;

-- An avatar may only use free or bought parts. A character is one part.
create or replace function public.avatar_locks()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_parts text[] := case
    when new.avatar like 'peep-%' then array[new.avatar]
    else array['0-' || split_part(new.avatar, '-', 1), '1-' || split_part(new.avatar, '-', 2), '2-' || split_part(new.avatar, '-', 3)]
  end;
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
