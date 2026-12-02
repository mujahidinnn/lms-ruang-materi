create or replace function public.buy_avatar_part(p_part text)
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
  -- 0-x, 1-x and 2-x (the old round face) have left the shop: their cost no
  -- longer counts against the balance, so selling them would be free.
  if not found or p_part ~ '^[0-2]-' then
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
