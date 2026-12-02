-- Thirty more characters, peep-12 to peep-41. Prices mirror PRICES in
-- lib/avatar.ts.
alter table public.profiles drop constraint profiles_avatar_check;
alter table public.profiles add constraint profiles_avatar_check check (avatar ~ '^(google|[0-5]-[0-5]-[0-5]|peep-([0-9]|[1-3][0-9]|4[01]))$');
alter table public.avatar_parts drop constraint avatar_parts_part_check;
alter table public.avatar_parts add constraint avatar_parts_part_check check (part ~ '^([0-2]-[0-5]|peep-([0-9]|[1-3][0-9]|4[01]))$');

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
$$;

