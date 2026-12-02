begin;
select plan(140);

-- Setup as postgres. Murid asks for admin in its metadata.
insert into auth.users (id, email, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000001', 'murid@contoh.id', '{"role": "admin"}'),
  ('00000000-0000-0000-0000-000000000002', 'lain@contoh.id', '{}'),
  ('00000000-0000-0000-0000-000000000003', 'dev-admin@ruangmateri.local', '{}');
update public.profiles set role = 'admin' where user_id = '00000000-0000-0000-0000-000000000003';

insert into public.topics (id, slug, title, status) values
  ('10000000-0000-0000-0000-000000000001', 'uji-git', 'Git', 'published'),
  ('10000000-0000-0000-0000-000000000002', 'uji-draf', 'Draf', 'draft');
insert into public.tips (topic_id, body, status) values
  ('10000000-0000-0000-0000-000000000001', 'tip terbit', 'published'),
  ('10000000-0000-0000-0000-000000000001', 'tip draf', 'draft'),
  ('10000000-0000-0000-0000-000000000002', 'tip terbit di topik draf', 'published');
insert into public.slides (topic_id, index, path, width, height, status) values
  ('10000000-0000-0000-0000-000000000001', 1, 'git/x/slide-01.avif', 16, 9, 'published');
insert into public.exams (id, topic_id, status, question_count) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'published', 1);
insert into public.exam_questions (exam_id, type, prompt, options, answer, explanation, status) values
  ('20000000-0000-0000-0000-000000000001', 'benar_salah', 'Git itu VCS?', '{Benar,Salah}', 0, 'Ya.', 'published'),
  ('20000000-0000-0000-0000-000000000001', 'benar_salah', 'Commit itu snapshot?', '{Benar,Salah}', 0, 'Ya.', 'published');
insert into public.flashcards (id, topic_id, front, back, position, status)
select ('50000000-0000-0000-0000-0000000000' || lpad(i::text, 2, '0'))::uuid,
  '10000000-0000-0000-0000-000000000001', 'depan ' || i, 'belakang ' || i, i, 'published'
from generate_series(1, 21) i;
insert into public.chapters (id, topic_id, position, slug, title, body, status) values
  ('60000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 0, 'pengenalan', 'Pengenalan', 'Isi', 'published'),
  ('60000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 1, 'commit', 'Commit', 'Isi', 'published'),
  ('60000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000002', 0, 'di-topik-draf', 'X', 'Isi', 'published');
insert into public.chapter_questions (chapter_id, type, prompt, options, answer, explanation) values
  ('60000000-0000-0000-0000-000000000001', 'benar_salah', 'Git itu VCS?', '{Benar,Salah}', 0, 'Ya.');
-- Both learners confirmed guardian consent; require_consent is tested below.
update public.profiles set guardian_consent = true
where user_id in ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002');
insert into public.progress (user_id, topic_id, state) values
  ('00000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'sedang');
insert into public.tracks (id, slug, title) values
  ('30000000-0000-0000-0000-000000000001', 'uji-track-a', 'A'),
  ('30000000-0000-0000-0000-000000000002', 'uji-track-b', 'B');
insert into public.track_nodes (id, track_id, topic_id) values
  ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001'),
  ('40000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002'),
  ('40000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001');
insert into public.track_edges (from_node_id, to_node_id) values
  ('40000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000002');
-- Track B is live from the start so passing its one core topic grants lencana.
update public.tracks set status = 'published' where id = '30000000-0000-0000-0000-000000000002';
update public.track_nodes set status = 'published' where id = '40000000-0000-0000-0000-000000000003';

select throws_ok(
  $$ insert into public.track_edges (from_node_id, to_node_id)
     values ('40000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000001') $$,
  'P0001',
  'Prasyarat ini membuat lingkaran',
  'roadmap cycles are rejected'
);

select throws_ok(
  $$ insert into public.track_edges (from_node_id, to_node_id)
     values ('40000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000003') $$,
  'P0001',
  'Prasyarat harus dari track yang sama',
  'cross-track edges are rejected'
);

select throws_ok(
  $$ update public.track_nodes set track_id = '30000000-0000-0000-0000-000000000002'
     where id = '40000000-0000-0000-0000-000000000002' $$,
  'P0001',
  null,
  'a node cannot move to another track'
);

select is(
  (select role from public.profiles where user_id = '00000000-0000-0000-0000-000000000001'),
  'student',
  'sign-up with role metadata still yields student'
);

select throws_ok(
  $$ insert into public.practice_questions (topic_id, type, prompt, options, answer, explanation)
     values ('10000000-0000-0000-0000-000000000001', 'pilihan_ganda', 'x', '{a,b}', 0, 'x') $$,
  '23514',
  null,
  'pilihan_ganda needs 4 options'
);

select throws_ok(
  $$ insert into public.topics (slug, title) values ('Bukan Slug', 'x') $$,
  '23514',
  null,
  'slug must be kebab-case'
);

-- Anon
set local role anon;

select results_eq(
  $$ select slug from public.topics where slug like 'uji-%' $$,
  array['uji-git'],
  'anon sees only published topics'
);

select results_eq(
  $$ select body from public.tips where topic_id::text like '10000000-%' $$,
  array['tip terbit'],
  'anon sees only published tips of published topics'
);

select is_empty(
  $$ select 1 from public.exam_questions $$,
  'anon cannot read exam_questions'
);

select is_empty(
  $$ select 1 from public.track_nodes where track_id = '30000000-0000-0000-0000-000000000001' $$,
  'anon cannot read draft roadmap nodes'
);

select throws_ok(
  $$ select * from public.profiles $$,
  '42501',
  null,
  'anon cannot read profiles'
);

reset role;

-- Student
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001", "role": "authenticated"}';

select throws_ok(
  $$ update public.profiles set role = 'admin' where user_id = auth.uid() $$,
  '42501',
  null,
  'learner cannot update own role'
);

select lives_ok(
  $$ update public.profiles set display_name = 'Murid', timezone = 'Asia/Makassar' where user_id = auth.uid() $$,
  'learner can update display_name and timezone'
);

select is(
  (select count(*)::int from public.profiles),
  1,
  'learner sees only own profile'
);

select throws_ok(
  $$ insert into public.profiles (user_id, role) values (auth.uid(), 'admin') $$,
  '42501',
  null,
  'learner cannot insert a profile'
);

select is_empty(
  $$ select 1 from public.topics where status = 'draft' $$,
  'learner cannot read draft topics'
);

select is_empty(
  $$ select 1 from public.exam_questions $$,
  'learner cannot read exam_questions'
);

select throws_ok(
  $$ insert into public.topics (slug, title) values ('baru', 'Baru') $$,
  '42501',
  null,
  'learner cannot write content'
);

select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('imports', 'x.pptx') $$,
  '42501',
  null,
  'learner cannot upload to imports'
);

select throws_ok(
  $$ insert into public.import_jobs (file_path, slug, provider, model, slide_count)
     values ('migrasi/uji-git.pptx', 'uji-git', 'gemini', 'm', 10) $$,
  '42501',
  null,
  'learner cannot create import jobs'
);

select throws_ok(
  $$ select public.publish_topic('uji-git') $$,
  '42501',
  null,
  'learner cannot publish'
);

select throws_ok(
  $$ select public.publish_track('uji-track-b') $$,
  '42501',
  null,
  'learner cannot publish a track'
);

select is_empty(
  $$ select 1 from public.progress $$,
  'learner cannot read another learner''s progress'
);

select throws_ok(
  $$ insert into public.flashcard_reviews (user_id, flashcard_id, box, due_on, reviewed_at, added_on)
     values (auth.uid(), '50000000-0000-0000-0000-000000000001', 5, current_date + 99, now(), current_date) $$,
  '42501',
  null,
  'learner cannot write flashcard_reviews directly'
);

select throws_ok(
  $$ select public.review_flashcard('50000000-0000-0000-0000-000000000001', 3) $$,
  'P0001',
  'Buka topiknya di Belajar dulu',
  'new cards need the topic opened in Belajar'
);

select throws_ok(
  $$ insert into public.progress (topic_id, state) values ('10000000-0000-0000-0000-000000000001', 'selesai') $$,
  '42501',
  'Topik ini selesai lewat ujian',
  'learner cannot mark a topic with an exam selesai'
);

select lives_ok(
  $$ insert into public.progress (topic_id) values ('10000000-0000-0000-0000-000000000001') $$,
  'learner opens a topic'
);

select is(
  (select row(box, due_on - public.learner_today()) from public.review_flashcard('50000000-0000-0000-0000-000000000001', 3)),
  row(2, 2),
  'Bisa on a new card: box 2, due in 2 days'
);

select is(
  (select row(box, due_on - public.learner_today()) from public.review_flashcard('50000000-0000-0000-0000-000000000001', 3)),
  row(3, 4),
  'Bisa again: box 3, due in 4 days'
);

select is(
  (select row(box, due_on - public.learner_today()) from public.review_flashcard('50000000-0000-0000-0000-000000000001', 1)),
  row(1, 1),
  'Lupa: back to box 1, due tomorrow'
);

select lives_ok(
  $$ select public.review_flashcard(('50000000-0000-0000-0000-0000000000' || lpad(i::text, 2, '0'))::uuid, 2)
     from generate_series(2, 20) i $$,
  'learner adds 20 new cards in a day'
);

select throws_ok(
  $$ select public.review_flashcard('50000000-0000-0000-0000-000000000021', 2) $$,
  'P0001',
  'Sudah 20 kartu baru hari ini, lanjut besok',
  'the 21st new card in a day is refused'
);

insert into public.practice_sessions (topic_id, correct, total, finished_at)
values ('10000000-0000-0000-0000-000000000001', 3, 5, '2000-01-01');

select is(
  (select finished_at from public.practice_sessions where user_id = auth.uid()),
  now(),
  'practice finished_at is stamped by the database'
);

select is(
  (select count(*)::int from public.learning_days where user_id = auth.uid()),
  1,
  'learning activity logs one day'
);

select throws_ok(
  $$ insert into public.learning_days (user_id, day) values (auth.uid(), current_date - 1) $$,
  '42501',
  null,
  'learner cannot write learning days'
);

select throws_ok(
  $$ insert into public.badges (user_id, track_id) values (auth.uid(), '30000000-0000-0000-0000-000000000002') $$,
  '42501',
  null,
  'learner cannot grant themselves lencana'
);

select throws_ok(
  $$ select public.topic_passed('00000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001') $$,
  '42501',
  null,
  'learner cannot ask whether another learner passed'
);

-- Exam: bank of 2 benar/salah questions, 1 per attempt, 3 attempts, pass 70.
-- Shown position 0 holds the key (both answers are 0, benar_salah keeps order).
select isnt(public.start_exam_attempt('20000000-0000-0000-0000-000000000001'), null, 'learner starts an exam');

select is(
  public.start_exam_attempt('20000000-0000-0000-0000-000000000001'),
  (select id from public.exam_attempts where user_id = auth.uid() and submitted_at is null),
  'starting again resumes the open attempt instead of using another'
);

select is(
  (select bool_or(q ? 'answer') from jsonb_array_elements(public.exam_attempt_questions(
    (select id from public.exam_attempts where user_id = auth.uid() and submitted_at is null))) q),
  false,
  'attempt questions carry no answer key'
);

select throws_ok(
  $$ select public.submit_exam_attempt(
       (select id from public.exam_attempts where user_id = auth.uid() and submitted_at is null),
       '{"10000000-0000-0000-0000-000000000001": 0}') $$,
  '22023',
  null,
  'answers outside the attempt questions are rejected'
);

select is(
  (select row(score, passed) from public.submit_exam_attempt(
    (select id from public.exam_attempts where user_id = auth.uid() and submitted_at is null),
    (select jsonb_build_object(question_ids[1], 1) from public.exam_attempts where user_id = auth.uid() and submitted_at is null))),
  row(0, false),
  'a wrong answer is graded on the server'
);

select throws_ok(
  $$ select public.submit_exam_attempt((select id from public.exam_attempts where user_id = auth.uid()), '{}') $$,
  'P0001',
  'Jawaban sudah dikumpulkan',
  'a second submit is rejected'
);

select is(
  (select bool_and(q -> 'answer' = 'null'::jsonb) from jsonb_array_elements(
    public.exam_attempt_review((select id from public.exam_attempts where user_id = auth.uid())) -> 'questions') q),
  true,
  'the key stays hidden after a failed attempt with attempts left'
);

select public.start_exam_attempt('20000000-0000-0000-0000-000000000001');
reset role;
update public.exam_attempts set deadline = now() - interval '1 hour' where submitted_at is null;
set local role authenticated;

select throws_ok(
  $$ select public.submit_exam_attempt(
       (select id from public.exam_attempts where user_id = auth.uid() and submitted_at is null), '{}') $$,
  'P0001',
  'Waktu ujian sudah habis',
  'a late submit is rejected'
);

select public.start_exam_attempt('20000000-0000-0000-0000-000000000001');

select is(
  (select bool_and(q -> 'answer' = 'null'::jsonb) from jsonb_array_elements(
    public.exam_attempt_review((select id from public.exam_attempts where user_id = auth.uid() and submitted_at is not null)) -> 'questions') q),
  true,
  'keys stay hidden while the last attempt of a set is running'
);

select public.submit_exam_attempt(
  (select id from public.exam_attempts where user_id = auth.uid() and submitted_at is null and deadline > now()), '{}'
);

select is(
  (select bool_and(q -> 'answer' = '0'::jsonb) from jsonb_array_elements(
    public.exam_attempt_review((select id from public.exam_attempts where user_id = auth.uid() and submitted_at is not null order by score limit 1)) -> 'questions') q),
  true,
  'the key shows after the last attempt of a set'
);

select throws_ok(
  $$ select public.start_exam_attempt('20000000-0000-0000-0000-000000000001') $$,
  'P0001',
  'Percobaan habis, set baru dibuka 15 menit setelah percobaan terakhir',
  'no fourth attempt within 15 minutes'
);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002", "role": "authenticated"}';

select throws_ok(
  $$ select public.submit_exam_attempt((select id from public.exam_attempts limit 1), '{}') $$,
  '42501',
  null,
  'a learner cannot submit another learner''s attempt'
);

select public.start_exam_attempt('20000000-0000-0000-0000-000000000001');

select is(
  (select passed from public.submit_exam_attempt(
    (select id from public.exam_attempts where user_id = auth.uid()),
    (select jsonb_build_object(question_ids[1], 0) from public.exam_attempts where user_id = auth.uid()))),
  true,
  'a right answer passes'
);

select is(
  (select state from public.progress where user_id = auth.uid() and topic_id = '10000000-0000-0000-0000-000000000001'),
  'selesai'::public.progress_state,
  'passing the exam marks the topic selesai'
);

select results_eq(
  $$ select track_id::text from public.badges where user_id = auth.uid() $$,
  array['30000000-0000-0000-0000-000000000002'],
  'passing the last core topic of a track grants its lencana'
);

select is(
  (select row(core_passed, core_total) from public.track_levels where slug = 'uji-track-b'),
  row(1, 1),
  'track level counts core topics passed by exam'
);

select is(
  (select row(current_days, best_days) from public.learning_streaks where user_id = auth.uid()),
  row(1, 1),
  'a learning day starts a streak'
);

select throws_ok(
  $$ select public.start_exam_attempt('20000000-0000-0000-0000-000000000001') $$,
  'P0001',
  'Kamu sudah lulus ujian ini',
  'a passed exam is not retaken'
);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001", "role": "authenticated"}';

reset role;

-- Admin
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000003", "role": "authenticated", "email": "dev-admin@ruangmateri.local"}';

select is(
  (select count(*)::int from public.topics where slug like 'uji-%'),
  2,
  'admin reads drafts'
);

select is(
  (select count(*)::int from public.exam_questions where exam_id = '20000000-0000-0000-0000-000000000001'),
  2,
  'admin reads exam_questions'
);

select throws_ok(
  $$ insert into public.import_jobs (file_path, slug, provider, model, slide_count)
     values ('../../etc/passwd', 'uji-git', 'gemini', 'm', 10) $$,
  '23514',
  null,
  'job file_path must be a generated name'
);

select lives_ok(
  $$ insert into public.import_jobs (file_path, slug, provider, model, slide_count)
     values ('migrasi/uji-git.pptx', 'uji-git', 'gemini', 'm', 10) $$,
  'admin creates an import job'
);

select throws_ok(
  $$ insert into public.import_jobs (file_path, slug, provider, model, slide_count)
     values ('migrasi/uji-git.pptx', 'uji-git', 'gemini', 'm', 10) $$,
  'P0001',
  null,
  'only one active import at a time'
);

select throws_ok(
  $$ update public.import_jobs set status = 'done' $$,
  '42501',
  null,
  'admin cannot set job status, only the worker'
);

select lives_ok(
  $$ select public.publish_topic('uji-git') $$,
  'admin publishes a topic'
);

select throws_ok(
  $$ update public.exams set question_count = 2 where id = '20000000-0000-0000-0000-000000000001' $$,
  'P0001',
  null,
  'a published exam keeps a bank of twice question_count'
);

select results_eq(
  $$ select body from public.tips where topic_id = '10000000-0000-0000-0000-000000000001' and status = 'published' $$,
  array['tip draf'],
  'publish replaces published tips with drafts'
);

select throws_ok(
  $$ select public.publish_track('uji-track-a') $$,
  'P0001',
  'Semua topik di track harus sudah terbit',
  'a track with a draft topic cannot be published'
);

select lives_ok(
  $$ select public.publish_track('uji-track-b') $$,
  'admin publishes a track'
);

reset role;
set local role anon;

select results_eq(
  $$ select t.slug from public.tracks t join public.track_nodes n on n.track_id = t.id where t.slug like 'uji-%' $$,
  array['uji-track-b'],
  'anon reads a published track and its nodes'
);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000003", "role": "authenticated", "email": "dev-admin@ruangmateri.local"}';

select throws_ok(
  $$ select public.delete_own_account() $$,
  'P0001',
  null,
  'an admin cannot delete their own account from the app'
);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002", "role": "authenticated"}';

select lives_ok($$ select public.delete_own_account() $$, 'a learner deletes their account');

reset role;

select is(
  (select count(*)::int from (
    select user_id from public.profiles union all select user_id from public.progress
    union all select user_id from public.flashcard_reviews union all select user_id from public.practice_sessions
    union all select user_id from public.exam_attempts union all select user_id from public.badges
    union all select user_id from public.learning_days
  ) r where user_id = '00000000-0000-0000-0000-000000000002'),
  0,
  'deleting an account leaves no learner rows'
);

select is(
  (select count(*)::int from public.topics where slug like 'uji-%'),
  2,
  'deleting an account keeps the content'
);

-- Review fixes (2026-10-10).
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000004', 'baru@contoh.id');
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000004", "role": "authenticated"}';

select throws_ok(
  $$ select public.touch_progress('10000000-0000-0000-0000-000000000001') $$,
  'P0001',
  'Konfirmasi persetujuan dulu di halaman Profil',
  'no progress is saved before guardian consent'
);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001", "role": "authenticated"}';

select lives_ok(
  $$ select public.touch_progress('10000000-0000-0000-0000-000000000001', null, 5) $$,
  'touch_progress saves the last slide'
);

select is(
  (select last_slide from public.progress where user_id = auth.uid() and topic_id = '10000000-0000-0000-0000-000000000001'),
  5,
  'last slide is stored'
);

select throws_ok(
  $$ update public.progress set topic_id = '10000000-0000-0000-0000-000000000002' where user_id = auth.uid() $$,
  '42501',
  null,
  'a progress row cannot be moved to another topic'
);

select lives_ok(
  $$ update public.profiles set timezone = 'Asia/Makassar' where user_id = auth.uid() $$,
  'first timezone change of the day works'
);

select throws_ok(
  $$ update public.profiles set timezone = 'Pacific/Kiritimati' where user_id = auth.uid() $$,
  'P0001',
  'Zona waktu hanya bisa diganti sekali sehari',
  'a second timezone change the same day is refused'
);

reset role;
set constraints all immediate;

-- A third question keeps the 2x bank when one used question is archived.
insert into public.exam_questions (exam_id, type, prompt, options, answer, explanation, status) values
  ('20000000-0000-0000-0000-000000000001', 'benar_salah', 'Branch itu pointer?', '{Benar,Salah}', 0, 'Ya.', 'published');

delete from public.exam_questions
where id = (select question_ids[1] from public.exam_attempts where user_id = '00000000-0000-0000-0000-000000000001' limit 1);

select is(
  (select status::text from public.exam_questions
   where id = (select question_ids[1] from public.exam_attempts where user_id = '00000000-0000-0000-0000-000000000001' limit 1)),
  'archived',
  'a question an attempt used is archived, not deleted'
);

select throws_ok(
  $$ delete from public.exam_questions
     where exam_id = '20000000-0000-0000-0000-000000000001' and status = 'published'
       and not exists (select 1 from public.exam_attempts a where a.question_ids @> array[exam_questions.id]) $$,
  'P0001',
  null,
  'deleting below the 2x bank of a published exam is refused'
);

insert into public.flashcards (id, topic_id, front, back, position, status) values
  ('50000000-0000-0000-0000-000000000099', '10000000-0000-0000-0000-000000000001', 'Depan 1 ', 'baru', 1, 'draft');
delete from public.flashcards where id = '50000000-0000-0000-0000-000000000001';

select is(
  (select count(*)::int from public.flashcard_reviews
   where user_id = '00000000-0000-0000-0000-000000000001' and flashcard_id = '50000000-0000-0000-0000-000000000099'),
  1,
  'republished flashcards keep the learner''s Leitner box'
);

-- Best-practices audit (2026-10-10).
set local role anon;
select throws_ok(
  $$ select public.track_is_published('30000000-0000-0000-0000-000000000002') $$,
  '42501',
  null,
  'anon cannot call internal security definer helpers'
);
select is(
  (select count(*)::int from public.tips where topic_id = '10000000-0000-0000-0000-000000000001'),
  1,
  'anon still reads only the published tip of a published topic'
);

reset role;
delete from public.import_jobs; -- the one-running-job trigger would fire first
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000003", "role": "authenticated", "email": "dev-admin@ruangmateri.local"}';
select throws_ok(
  $$ insert into public.import_jobs (file_path, original_name, slug, provider, model, slide_count, created_by)
     values ('x/y.pptx', 'y.pptx', 'uji-palsu', 'gemini', 'gemini-3.7-flash', 3, '00000000-0000-0000-0000-000000000001') $$,
  '42501',
  null,
  'an import job cannot name another admin as its creator'
);


-- Chapters (2026-10-11). The draft chapter is added here, after the admin
-- publish test above, which would otherwise publish it.
reset role;
insert into public.chapters (id, topic_id, position, slug, title, body, status) values
  ('60000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', 2, 'draf', 'Draf', 'Isi', 'draft');
set local role anon;
select is((select count(*)::int from public.chapters), 2, 'anon sees only published chapters of published topics');
select is((select count(*)::int from public.chapter_questions), 1, 'anon sees questions of published chapters');
reset role;
select throws_ok(
  $$ insert into public.chapters (topic_id, position, slug, title) values ('10000000-0000-0000-0000-000000000001', 9, 'slide', 'x') $$,
  '23514', null, 'a chapter cannot use the slug slide');
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001", "role": "authenticated"}';
select throws_ok(
  $$ insert into public.chapter_progress (user_id, chapter_id) values (auth.uid(), '60000000-0000-0000-0000-000000000001') $$,
  '42501', null, 'learners cannot write chapter progress directly');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001", "role": "authenticated"}';
select lives_ok($$ select public.complete_chapter('60000000-0000-0000-0000-000000000001') $$, 'learner completes a chapter');
select is(
  (select last_chapter_id from public.progress where user_id = auth.uid() and topic_id = '10000000-0000-0000-0000-000000000001'),
  '60000000-0000-0000-0000-000000000001'::uuid, 'completing a chapter sets the resume chapter');
select throws_ok($$ select public.complete_chapter('60000000-0000-0000-0000-000000000003') $$, 'P0002', null, 'a draft chapter cannot be completed');
select throws_ok($$ select public.complete_chapter('60000000-0000-0000-0000-000000000004') $$, 'P0002', null, 'a chapter of an unpublished topic cannot be completed');
reset role;
set local role anon;
select throws_ok($$ select public.complete_chapter('60000000-0000-0000-0000-000000000001') $$, '42501', null, 'guests cannot complete chapters');
reset role;

-- Republish keeps progress by slug.
insert into public.chapters (id, topic_id, position, slug, title, body, status) values
  ('60000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000001', 0, 'pengenalan', 'Pengenalan baru', 'Isi', 'draft');
delete from public.chapters where id = '60000000-0000-0000-0000-000000000001';
select is(
  (select count(*)::int from public.chapter_progress where user_id = '00000000-0000-0000-0000-000000000001' and chapter_id = '60000000-0000-0000-0000-000000000011'),
  1, 'chapter progress follows the republished chapter with the same slug');

-- Reordering chapters.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001", "role": "authenticated"}';
select public.swap_chapters('60000000-0000-0000-0000-000000000003', '60000000-0000-0000-0000-000000000011');
reset role;
select is((select position from public.chapters where id = '60000000-0000-0000-0000-000000000003'), 2, 'a learner cannot reorder chapters');
set local role authenticated;
-- An earlier block set all constraints immediate; the position key is
-- deferred in real use, where each swap is its own transaction.
set constraints chapters_topic_id_status_position_key deferred;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000003", "role": "authenticated", "email": "dev-admin@ruangmateri.local"}';
select public.swap_chapters('60000000-0000-0000-0000-000000000003', '60000000-0000-0000-0000-000000000011');
reset role;
select is((select position from public.chapters where id = '60000000-0000-0000-0000-000000000003'), 0, 'an admin swaps two chapter positions');

-- Final review fixes (2026-10-11).
insert into public.topics (id, slug, title, status) values
  ('10000000-0000-0000-0000-000000000009', 'uji-tanpa-ujian', 'Tanpa ujian', 'published');
insert into public.chapters (id, topic_id, position, slug, title, body, status) values
  ('60000000-0000-0000-0000-000000000090', '10000000-0000-0000-0000-000000000009', 0, 'satu', 'Satu', 'Isi', 'published');
delete from public.learning_days where user_id = '00000000-0000-0000-0000-000000000001';
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001", "role": "authenticated"}';
select public.complete_chapter('60000000-0000-0000-0000-000000000090');
select is(
  (select state::text from public.progress where user_id = auth.uid() and topic_id = '10000000-0000-0000-0000-000000000009'),
  'selesai', 'a topic without an exam is selesai once all its chapters are done');
select is(
  (select count(*)::int from public.learning_days where user_id = auth.uid()),
  1, 'finishing a chapter counts as a learning day');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000004", "role": "authenticated"}';
select is((select count(*)::int from public.chapter_progress), 0, 'a learner sees only their own chapter progress');
reset role;

-- Code exercises (2026-10-11).
insert into public.topics (id, slug, title, status) values
  ('10000000-0000-0000-0000-00000000000a', 'uji-kode', 'Kode', 'published');
insert into public.chapters (id, topic_id, position, slug, title, body, status) values
  ('60000000-0000-0000-0000-0000000000a0', '10000000-0000-0000-0000-00000000000a', 0, 'satu', 'Satu', 'Isi', 'published'),
  ('60000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-00000000000a', 0, 'draf', 'Draf', 'Isi', 'draft');
insert into public.code_exercises (id, chapter_id, position, kind, title, prompt, starter, solution, tests) values
  ('70000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-0000000000a0', 0, 'js', 'Jumlah', 'Buat fungsi jumlah.',
   '{"code": ""}', '{"code": "function jumlah(a, b) { return a + b }"}', '[{"name": "2 + 3 = 5", "check": "jumlah(2, 3) === 5"}]'),
  ('70000000-0000-0000-0000-000000000002', '60000000-0000-0000-0000-0000000000a1', 0, 'js', 'Draf', 'x', '{"code": ""}', '{"code": ""}', '[]');
set local role anon;
select is((select count(*)::int from public.code_exercises), 1, 'anon sees exercises of published chapters only');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001", "role": "authenticated"}';
select throws_ok($$ select public.complete_chapter('60000000-0000-0000-0000-0000000000a0') $$,
  'P0001', 'Selesaikan latihan kode di bab ini dulu', 'a chapter with exercises needs them passed first');
select throws_ok($$ insert into public.code_progress (user_id, exercise_id) values (auth.uid(), '70000000-0000-0000-0000-000000000001') $$,
  '42501', null, 'learners cannot write code progress directly');
select throws_ok($$ select public.pass_code_exercise('70000000-0000-0000-0000-000000000002', '{}') $$,
  'P0002', null, 'an exercise of a draft chapter cannot be passed');
select lives_ok($$ select public.pass_code_exercise('70000000-0000-0000-0000-000000000001', '{"code": "x"}') $$, 'a learner passes an exercise');
select lives_ok($$ select public.complete_chapter('60000000-0000-0000-0000-0000000000a0') $$, 'then the chapter completes');
reset role;

-- Review fixes for code exercises (2026-10-11).
insert into public.chapters (id, topic_id, position, slug, title, body, status) values
  ('60000000-0000-0000-0000-0000000000a2', '10000000-0000-0000-0000-00000000000a', 1, 'dua', 'Dua', 'Isi', 'published');
insert into public.code_exercises (chapter_id, kind, title, prompt, tests) values
  ('60000000-0000-0000-0000-0000000000a2', 'js', 'Baru', 'x', '[]'),
  ('60000000-0000-0000-0000-0000000000a2', 'sql', 'Nanti', 'x', '[{"name": "a", "check": "true"}]');
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001", "role": "authenticated"}';
select lives_ok($$ select public.complete_chapter('60000000-0000-0000-0000-0000000000a2') $$,
  'an exercise without checks, or of a kind not runnable yet, does not block a chapter');
select throws_ok($$ select public.pass_code_exercise('70000000-0000-0000-0000-000000000001', '"teks"') $$,
  '22023', null, 'passing code must be an object');
select throws_ok($$ select public.pass_code_exercise('70000000-0000-0000-0000-000000000001', jsonb_build_object('code', repeat('x', 70000))) $$,
  '22023', null, 'passing code is size-limited');
reset role;

-- Final projects and certificates (2026-10-21).
insert into public.topics (id, slug, title, status) values
  ('10000000-0000-0000-0000-0000000000c1', 'uji-sertifikat', 'Sertifikat', 'published'),
  ('10000000-0000-0000-0000-0000000000c2', 'uji-proyek-belum', 'Belum diuji', 'draft');
insert into public.slides (topic_id, index, path, width, height, status) values
  ('10000000-0000-0000-0000-0000000000c2', 1, 'x/y/slide-01.avif', 16, 9, 'published');
insert into public.chapters (id, topic_id, position, slug, title, body, status) values
  ('60000000-0000-0000-0000-0000000000c1', '10000000-0000-0000-0000-0000000000c1', 0, 'satu', 'Satu', 'Isi', 'published');
insert into public.exams (id, topic_id, status, question_count) values
  ('20000000-0000-0000-0000-0000000000c1', '10000000-0000-0000-0000-0000000000c1', 'published', 1);
insert into public.projects (id, topic_id, status, kind, title, tests, verified_at) values
  ('80000000-0000-0000-0000-0000000000c1', '10000000-0000-0000-0000-0000000000c1', 'published', 'js', 'Proyek', '[{"name": "a", "check": "true"}]', now()),
  ('80000000-0000-0000-0000-0000000000c2', '10000000-0000-0000-0000-0000000000c1', 'draft', 'js', 'Draf', '[]', null),
  ('80000000-0000-0000-0000-0000000000c3', '10000000-0000-0000-0000-0000000000c2', 'draft', 'js', 'Belum', '[]', null);
insert into public.topics (id, slug, title, status) values ('10000000-0000-0000-0000-0000000000c3', 'uji-proyek-baru', 'Baru', 'published');
insert into public.projects (id, topic_id, status, kind, title, tests) values
  ('80000000-0000-0000-0000-0000000000c4', '10000000-0000-0000-0000-0000000000c3', 'published', 'js', 'Baru', '[]');
insert into public.project_solutions (project_id, solution) values ('80000000-0000-0000-0000-0000000000c1', '{"code": "rahasia"}');

update public.profiles set display_name = null where user_id = '00000000-0000-0000-0000-000000000001';
set local role anon;
select is((select count(*)::int from public.projects where topic_id = '10000000-0000-0000-0000-0000000000c1'), 1,
  'a guest sees only the published project');
select is((select count(*)::int from public.certificate_by_code('TIDAK-ADA')), 0, 'an unknown certificate code finds nothing');
select is((select count(*)::int from public.project_solutions), 0, 'a guest cannot read project solutions');
select is((select count(*)::int from public.projects where id = '80000000-0000-0000-0000-0000000000c4'), 0,
  'an unverified published project stays hidden');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001", "role": "authenticated"}';
select throws_ok($$ select public.pass_project('80000000-0000-0000-0000-0000000000c2', '{}') $$,
  'P0002', null, 'a draft project cannot be passed');
select lives_ok($$ select public.pass_project('80000000-0000-0000-0000-0000000000c1', '{"code": "x"}') $$, 'a learner passes the project');
select is((public.certificate_status('10000000-0000-0000-0000-0000000000c1') ->> 'eligible')::boolean, false,
  'not eligible before the chapters and the exam');
select throws_ok($$ select public.issue_certificate('10000000-0000-0000-0000-0000000000c1', '  M ') $$,
  '22023', 'Nama sertifikat 3 sampai 80 huruf', 'a certificate needs a real name');
select throws_ok($$ select public.issue_certificate('10000000-0000-0000-0000-0000000000c1', 'Murid Uji') $$,
  'P0001', 'Belum memenuhi syarat sertifikat', 'a named learner still needs the full path');
select lives_ok($$ select public.complete_chapter('60000000-0000-0000-0000-0000000000c1') $$, 'the chapter completes');
reset role;
-- A passed exam, written as postgres the way submit_exam_attempt would.
insert into public.exam_attempts (user_id, exam_id, question_ids, option_orders, deadline, submitted_at, score, passed)
values ('00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-0000000000c1', '{}', '[]', now(), now(), 100, true);
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001", "role": "authenticated"}';
select is((public.certificate_status('10000000-0000-0000-0000-0000000000c1') ->> 'eligible')::boolean, true,
  'eligible after chapters, exam and project');
select matches(public.issue_certificate('10000000-0000-0000-0000-0000000000c1', '  Murid   Uji '), '^[0-9A-F]{5}-[0-9A-F]{5}$', 'issuing returns a code');
select is(public.issue_certificate('10000000-0000-0000-0000-0000000000c1', 'Nama Lain'),
  (select code from public.certificates where user_id = auth.uid()), 'issuing again returns the same certificate');
select throws_ok($$ insert into public.certificates (code, user_id, topic_id, name) values ('X', auth.uid(), '10000000-0000-0000-0000-000000000001', 'x') $$,
  '42501', null, 'learners cannot write certificates directly');
delete from public.certificates where user_id = auth.uid();
select is((select count(*)::int from public.certificates where user_id = auth.uid()), 1, 'learners cannot delete a certificate to reissue it');
reset role;

-- Anon cannot read certificates, so hand the code over in a setting.
select set_config('uji.kode', (select code from public.certificates where user_id = '00000000-0000-0000-0000-000000000001'), true);
set local role anon;
select is((select name from public.certificate_by_code(current_setting('uji.kode'))), 'Murid Uji',
  'the public page finds a certificate by code');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002", "role": "authenticated"}';
select is((select count(*)::int from public.certificates), 0, 'another learner cannot read the certificate row');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000003", "role": "authenticated", "email": "dev-admin@ruangmateri.local"}';
select throws_ok($$ select public.publish_topic('uji-proyek-belum') $$,
  'P0001', 'Proyek akhir belum lolos uji solusi', 'a topic with an unverified project cannot be published');
reset role;

-- error_log: anyone logs through log_error, only admins read, nobody else edits.
set local role anon;
select is(public.log_error('client', '/uji?q=1', 'UjiError', ''), true, 'a new error asks for an alert');
select is(public.log_error('client', '/uji', 'UjiError', ''), false, 'a repeat of an open error does not');
select is((select count(*)::int from public.error_log), 0, 'anon cannot read error_log');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001", "role": "authenticated"}';
update public.error_log set resolved_at = now();
select is((select count(*)::int from public.error_log), 0, 'a learner cannot read error_log');
reset role;
select is((select count from public.error_log where path = '/uji' and resolved_at is null), 2, 'repeats share one row and a learner cannot resolve it');

select ok(
  not has_function_privilege('authenticated', 'public.reminder_candidates(int)', 'execute'),
  'learners cannot list reminder recipients'
);

select ok(
  not has_function_privilege('authenticated', 'public.shown_avatar(uuid)', 'execute'),
  'learners cannot read another avatar directly'
);

reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a7', 'avatar@uji.test');
select throws_ok(
  $$ update public.profiles set avatar = '0-0-5' where user_id = '00000000-0000-0000-0000-0000000000a7' $$,
  '23514',
  'avatar_locked',
  'the crown stays locked without a badge'
);

-- Points: three chapters buy the 30 point face and nothing more.
update public.profiles set guardian_consent = true where user_id = '00000000-0000-0000-0000-0000000000a7';
-- Its own chapters: earlier tests delete and move the shared ones.
insert into public.topics (id, slug, title, status) values ('10000000-0000-0000-0000-0000000000a7', 'uji-poin', 'Poin', 'published');
insert into public.chapters (id, topic_id, position, slug, title, body, status)
select ('60000000-0000-0000-0000-00000000a70' || i)::uuid, '10000000-0000-0000-0000-0000000000a7', i, 'poin-' || i, 'Poin', 'Isi', 'published'
from generate_series(1, 3) i;
insert into public.chapter_progress (user_id, chapter_id)
select '00000000-0000-0000-0000-0000000000a7', id from public.chapters where topic_id = '10000000-0000-0000-0000-0000000000a7';
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a7", "role": "authenticated"}';
select throws_ok(
  $$ insert into public.avatar_parts (user_id, part, price) values (auth.uid(), '2-5', 0) $$,
  '42501', null, 'learners cannot give themselves a part'
);
select throws_ok($$ select public.buy_avatar_part('2-2') $$, 'P0001', 'bagian_tidak_dijual', 'retired parts are not sold');
select is(public.buy_avatar_part('f-8'), 0, 'buying spends the points');
select throws_ok($$ select public.buy_avatar_part('g-3') $$, 'P0001', 'poin_kurang', 'an empty balance buys nothing');
select throws_ok(
  $$ update public.profiles set avatar = 'peep-11' where user_id = auth.uid() $$,
  '23514', 'avatar_locked', 'a priced character stays locked until bought'
);
select throws_ok(
  $$ update public.profiles set avatar = 'r-39-0-0-0-0-0' where user_id = auth.uid() $$,
  '23514', 'avatar_locked', 'a priced builder part stays locked until bought'
);
select throws_ok(
  $$ update public.profiles set avatar = 'peep-0~e-11' where user_id = auth.uid() $$,
  '23514', 'avatar_locked', 'an effect stays locked until bought'
);
reset role;

select * from finish();
rollback;
