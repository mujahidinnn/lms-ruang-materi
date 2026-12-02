-- Locked avatar parts are bought with points instead of opening by
-- themselves. Points: 10 per chapter done, 50 per final exam passed, 100 per
-- badge, minus what was spent. Prices mirror PRICES in lib/avatar.ts.
create table public.avatar_parts (
  user_id uuid not null references auth.users (id) on delete cascade,
  part text not null check (part ~ '^[0-2]-[0-5]$'),
  price int not null check (price >= 0),
  created_at timestamptz not null default now(),
  primary key (user_id, part)
);
alter table public.avatar_parts enable row level security;
create policy "avatar_parts: read own" on public.avatar_parts
  for select to authenticated using (user_id = (select auth.uid()));
-- No insert grant: buy_avatar_part() is the only way in.
revoke all on public.avatar_parts from anon, authenticated;
grant select on public.avatar_parts to authenticated;

create function public.avatar_price(p_part text)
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
    ('2-5', 300, 1)
  ) as l(part, price, badge)
  where l.part = p_part
$$;

-- The caller's own balance.
create function public.avatar_balance()
returns int
language sql stable security definer set search_path = ''
as $$
  select greatest(0, (
      10 * (select count(*) from public.chapter_progress where user_id = (select auth.uid()))
    + 50 * (select count(distinct exam_id) from public.exam_attempts where user_id = (select auth.uid()) and passed)
    + 100 * (select count(*) from public.badges where user_id = (select auth.uid()))
    - (select coalesce(sum(price), 0) from public.avatar_parts where user_id = (select auth.uid()))
  ))::int
$$;
revoke execute on function public.avatar_balance() from public, anon;
grant execute on function public.avatar_balance() to authenticated;

create function public.buy_avatar_part(p_part text)
returns int
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v record;
begin
  if v_user is null then
    raise exception 'harus_masuk';
  end if;
  select * into v from public.avatar_price(p_part);
  if not found then
    raise exception 'bagian_tidak_dijual';
  end if;
  -- One purchase at a time per learner, so a balance is never spent twice.
  perform 1 from public.profiles where user_id = v_user for update;
  if exists (select 1 from public.avatar_parts where user_id = v_user and part = p_part) then
    return public.avatar_balance();
  end if;
  if (select count(*) from public.badges where user_id = v_user) < v.badge then
    raise exception 'badge_kurang';
  end if;
  if public.avatar_balance() < v.price then
    raise exception 'poin_kurang';
  end if;
  insert into public.avatar_parts (user_id, part, price) values (v_user, p_part, v.price);
  return public.avatar_balance();
end
$$;
revoke execute on function public.buy_avatar_part(text) from public, anon;
grant execute on function public.buy_avatar_part(text) to authenticated;

-- Priced parts already worn are kept, free of charge.
insert into public.avatar_parts (user_id, part, price)
select p.user_id, w.part, 0
from public.profiles p
cross join lateral (
  select (n - 1) || '-' || split_part(p.avatar, '-', n) as part from generate_series(1, 3) n
) w
cross join lateral public.avatar_price(w.part) price
where p.avatar ~ '^[0-5]-[0-5]-[0-5]$';

-- An avatar may only use free or bought parts.
create or replace function public.avatar_locks()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (
    select 1
    from generate_series(1, 3) n
    cross join lateral (select (n - 1) || '-' || split_part(new.avatar, '-', n) as part) w
    cross join lateral public.avatar_price(w.part) price
    where not exists (select 1 from public.avatar_parts o where o.user_id = new.user_id and o.part = w.part)
  ) then
    raise exception 'avatar_locked' using errcode = 'check_violation';
  end if;
  return new;
end
$$;
