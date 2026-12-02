-- Avatars are a short text ("bg-face-accessory" or "google"), no uploads.
alter table public.profiles add column avatar text check (avatar ~ '^(google|[0-5]-[0-5]-[0-5])$');
grant update (avatar) on public.profiles to authenticated;

-- Locked parts, the same table as LOCKS in lib/avatar.ts:
-- (row, index, chapters done, final exams passed, badges).
create function public.avatar_locks()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (
    select 1
    from (values
      (0, 3, 5, 0, 0),
      (0, 4, 10, 0, 0),
      (0, 5, 0, 1, 0),
      (1, 3, 3, 0, 0),
      (1, 4, 15, 0, 0),
      (1, 5, 0, 2, 0),
      (2, 2, 1, 0, 0),
      (2, 3, 10, 0, 0),
      (2, 4, 20, 1, 0),
      (2, 5, 0, 0, 1)
    ) as l(part, i, bab, ujian, badge)
    where split_part(new.avatar, '-', l.part + 1) = l.i::text
      and (
        (select count(*) from public.chapter_progress c where c.user_id = new.user_id) < l.bab
        or (select count(distinct a.exam_id) from public.exam_attempts a where a.user_id = new.user_id and a.passed) < l.ujian
        or (select count(*) from public.badges b where b.user_id = new.user_id) < l.badge
      )
  ) then
    raise exception 'avatar_locked' using errcode = 'check_violation';
  end if;
  return new;
end
$$;
revoke execute on function public.avatar_locks() from public, anon, authenticated;
create trigger avatar_locks before update of avatar on public.profiles
  for each row when (new.avatar is distinct from old.avatar and new.avatar <> 'google')
  execute function public.avatar_locks();

-- What others see. The Google photo only when the learner chose it. Used by
-- the two sharing functions below, never called directly.
create function public.shown_avatar(p_user uuid)
returns text
language sql stable security definer set search_path = ''
as $$
  -- The photo comes from the Google identity, never from user metadata (a
  -- learner can write that), and only from Google's image host.
  select case when p.avatar = 'google'
    then (
      select i.identity_data ->> 'avatar_url' from auth.identities i
      where i.user_id = p.user_id and i.provider = 'google'
        and i.identity_data ->> 'avatar_url' ~ '^https://lh[0-9]\.googleusercontent\.com/'
      limit 1
    )
    else p.avatar end
  from public.profiles p
  where p.user_id = p_user
$$;
revoke execute on function public.shown_avatar(uuid) from public, anon, authenticated;

-- The return type changes, so the function is recreated and granted again.
drop function public.weekly_leaderboard();
create function public.weekly_leaderboard()
returns table (rank int, name text, chapters int, me boolean, avatar text)
language sql stable security definer set search_path = ''
as $$
  with counts as (
    select p.user_id, p.display_name, count(*)::int as n
    from public.chapter_progress c
    join public.profiles p on p.user_id = c.user_id
    where c.completed_at >= public.week_start()
      and p.leaderboard_opt_in and p.guardian_consent
      and coalesce(trim(p.display_name), '') <> ''
    group by p.user_id, p.display_name
  ), ranked as (
    select user_id, display_name, n, (row_number() over (order by n desc, display_name))::int as r from counts
  )
  select r, display_name, n, user_id = (select auth.uid()), public.shown_avatar(user_id)
  from ranked where r <= 10 or user_id = (select auth.uid())
  order by r
$$;

revoke execute on function public.weekly_leaderboard() from public, anon;
grant execute on function public.weekly_leaderboard() to authenticated;

create or replace function public.public_profile(p_handle text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'name', p.display_name,
    'avatar', public.shown_avatar(p.user_id),
    'certificates', coalesce((
      select jsonb_agg(jsonb_build_object('code', c.code, 'title', t.title, 'issued_at', c.issued_at) order by c.issued_at)
      from public.certificates c join public.topics t on t.id = c.topic_id where c.user_id = p.user_id
    ), '[]'),
    'badges', coalesce((
      select jsonb_agg(tr.title) from public.badges b join public.tracks tr on tr.id = b.track_id where b.user_id = p.user_id
    ), '[]'),
    'studio', coalesce((
      select jsonb_agg(jsonb_build_object('project', sp.project, 'title', coalesce(d.title, sp.project), 'url', sp.url) order by sp.updated_at)
      from public.studio_projects sp left join public.studio_defs d on d.slug = sp.project
      where sp.user_id = p.user_id and not sp.hidden
    ), '[]'),
    'chapters', (select count(*) from public.chapter_progress where user_id = p.user_id),
    'best_streak', coalesce((select best_days from public.learning_streaks where user_id = p.user_id), 0)
  )
  from public.profiles p
  where p.public_handle = p_handle and p.guardian_consent
    and coalesce(trim(p.display_name), '') <> ''
$$;
