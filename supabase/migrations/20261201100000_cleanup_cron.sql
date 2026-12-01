-- Daily cleanup of rows nobody needs any more, run by pg_cron inside the
-- database (free, no secret or server needed). Only logs and finished
-- workflow rows; learner data and content are never touched.
--   error_log        fixed > 30 days ago, or not seen again for 90 days
--   import_jobs      failed > 30 days ago (/admin/analitik looks back 30
--                    days; done jobs mark drafted decks and stay)
--   admin_approvals  decided > 90 days ago
--   chapter_reports  answered > 180 days ago
--   admin_audit_log  older than a year
-- Storage files are left alone: imports/migrasi/*.pptx are the source decks
-- for scripts/deck-text.mjs and scripts/draft-decks.mjs.
create extension if not exists pg_cron;

create or replace function public.cleanup_old_data()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.error_log
  where resolved_at < now() - interval '30 days'
     or (resolved_at is null and last_at < now() - interval '90 days');
  delete from public.import_jobs where status = 'failed' and updated_at < now() - interval '30 days';
  delete from public.admin_approvals where status <> 'pending' and decided_at < now() - interval '90 days';
  delete from public.chapter_reports where status = 'selesai' and resolved_at < now() - interval '180 days';
  delete from public.admin_audit_log where created_at < now() - interval '1 year';
$$;

revoke execute on function public.cleanup_old_data() from public, anon, authenticated;

-- 03:00 WIB, when nobody is studying.
select cron.schedule('cleanup-old-data', '0 20 * * *', 'select public.cleanup_old_data()');
