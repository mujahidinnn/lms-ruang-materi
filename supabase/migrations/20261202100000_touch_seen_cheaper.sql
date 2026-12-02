-- touch_seen() was the costliest authenticated call: every write waited for
-- the WAL flush on the Nano disk. "Last seen" may lose the final second in a
-- crash, so commit it asynchronously (this transaction only), and write at
-- most every 5 minutes per user (lib/dal.ts sets a 10 minute cookie).
create or replace function public.touch_seen()
returns void
language sql
security definer
set search_path = ''
as $$
  select set_config('synchronous_commit', 'off', true);
  update public.profiles set last_seen_at = now()
  where user_id = (select auth.uid())
    and (last_seen_at is null or last_seen_at < now() - interval '5 minutes')
$$;
