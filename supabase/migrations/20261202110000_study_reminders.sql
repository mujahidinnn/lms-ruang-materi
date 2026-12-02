-- One study reminder email per quiet spell, sent by scripts/reminders.mjs.
-- reminded_at has no grant to authenticated, so learners cannot write it.
alter table public.profiles add column reminded_at timestamptz;

-- Students quiet for 3 to 14 days with a chapter left in the class they
-- touched last, not reminded since they were last active.
create function public.reminder_candidates(p_limit int default 20)
returns table (user_id uuid, email text, name text, topic_slug text, topic_title text, chapter_slug text, chapter_title text, remaining int)
language sql
stable
security definer
set search_path = ''
as $$
  select u.id, u.email::text, p.display_name, n.topic_slug, n.topic_title, n.chapter_slug, n.chapter_title, n.remaining
  from auth.users u
  join public.profiles p on p.user_id = u.id
  cross join lateral (
    select greatest(
      u.last_sign_in_at,
      p.last_seen_at,
      (select max(g.updated_at) from public.progress g where g.user_id = u.id),
      (select max(c.completed_at) from public.chapter_progress c where c.user_id = u.id)
    ) as at
  ) a
  cross join lateral (
    select t.slug as topic_slug, t.title as topic_title, c.slug as chapter_slug, c.title as chapter_title,
           (count(*) over (partition by t.id))::int as remaining
    from public.progress g
    join public.topics t on t.id = g.topic_id and t.status = 'published'
    join public.chapters c on c.topic_id = t.id and c.status = 'published'
    where g.user_id = u.id
      and g.state = 'sedang'
      and not exists (select 1 from public.chapter_progress d where d.user_id = u.id and d.chapter_id = c.id)
    order by g.updated_at desc, c.position
    limit 1
  ) n
  where p.role = 'student'
    and p.announce_email
    and u.email is not null
    and u.email_confirmed_at is not null
    and a.at between now() - interval '14 days' and now() - interval '3 days'
    and (p.reminded_at is null or p.reminded_at < a.at)
  order by a.at desc
  limit least(p_limit, 50)
$$;
revoke execute on function public.reminder_candidates(int) from public, anon, authenticated;
grant execute on function public.reminder_candidates(int) to service_role;
