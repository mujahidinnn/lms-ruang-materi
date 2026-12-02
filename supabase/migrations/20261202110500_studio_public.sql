-- Studio Proyek preview for visitors who are not signed in: titles and step
-- names only (no bodies, materials or checks). Returns nothing until an admin
-- opens the feature to everyone (feature_open).
create function public.studio_public() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'slug', d.slug, 'title', d.title, 'summary', d.summary, 'level', d.level, 'est_hours', d.est_hours,
    'steps', coalesce((
      select jsonb_agg(jsonb_build_object('slug', s.slug, 'title', s.title, 'stage', s.stage, 'est_minutes', s.est_minutes) order by s.position)
      from public.studio_steps s where s.def_id = d.id
    ), '[]')
  ) order by d.position, d.created_at), '[]')
  from public.studio_defs d
  where d.status = 'published' and exists (select 1 from public.feature_open where feature = 'studio-proyek')
$$;
revoke execute on function public.studio_public() from public;
grant execute on function public.studio_public() to anon, authenticated;
