# Code Guideline

How code is organised here and where to put new code. What the app does and
how to run it live in `README.md`.

Ruang Materi is growing from a slide viewer into a full LMS. This file
describes the target product. The Features table marks what is built and
what is planned; build planned parts to these rules instead of extending the
old single-page layout.

## AI Agent Rules

- **No AI slop design**: no generic, bloated or repetitive UI. Minimal, tailored Tailwind components over copy-pasted UI kits.
- **No AI writer tone**: commits, PRs, comments and docs in plain human tone. No em-dashes, no fluff, no robotic transitions.
- **Token efficiency**: minimal diffs, never rewrite unchanged files. YAGNI. Reuse existing helpers before writing new ones.
- **Astro 7 + React islands**: pages are `.astro` files rendered on request; React components are static HTML unless given a `client:*` directive. See Adding Code before writing a page.
- **Follow the Build Order**: one phase per change, end to end (route, data, RLS, test), before starting the next.

## Product and UX Flow

The learning loop, every feature hangs off it:

```
Roadmap -> Topik -> Belajar -> Latihan -> Ujian -> Nilai
   ^                    |          |                  |
   |                    +--- Flashcard (alongside, ---+
   |                         never a gate)            |
   +---------------- node marked selesai -------------+
```

- **Roadmap** (like roadmap.sh): a track is a graph of topic nodes with
  prerequisites. Each node shows its state: `belum`, `sedang`, `selesai`,
  `dilewati`. Clicking a node opens a side panel with the summary and links
  to Belajar, Latihan, Flashcard and Ujian for that topic.
  - Prerequisites are advice, never locks. A node with open prerequisites
    shows "Disarankan setelah X".
  - Every node offers "Sudah paham? Langsung ujian".
- **Belajar**: the slide viewer plus a short text summary and the topic's
  tips. Ends with one call to action: "Mulai latihan".
- **Latihan**: practice questions, untimed, unlimited tries, instant feedback
  with an explanation per answer. Not graded. A finished set shows "x dari y
  benar", then a primary "Coba ujian" button and a secondary "Ulangi yang
  salah" link. Signed-in learners get a `practice_sessions` row (counts
  toward the streak only).
- **Flashcard**: Leitner boxes 1 to 5, due after 1, 2, 4, 8 and 16 days.
  Three ratings: 1 Lupa sends the card to box 1, 2 Sulit keeps its box,
  3 Bisa moves it up one (max 5).
  - Cards join a learner's schedule only after they open that topic in
    Belajar, at most 20 new cards a day.
  - Due cards across topics in `/flashcard`, one topic's deck in
    `/flashcard/[slug]`.
  - Logged-out learners can flip `/flashcard/[slug]` without scheduling.
- **Kelas** (spec 2026-10-21-kelas-ala-dicoding, like a Dicoding class):
  chapters are the lesson, slides are supporting material. A chapter reads
  as a tutorial (`## Tujuan`, explanation, worked code, `## Rangkuman`),
  then its code exercises and quiz. The course page shows each chapter's
  parts, then the path: Latihan soal, Simulasi ujian, Ujian akhir, Proyek
  akhir (when the topic has one), Sertifikat. Order is advice, not a lock;
  only the certificate needs the whole path.
- **Proyek akhir**: one auto-checked code project per topic whose code runs
  here (web, js, express), at `/belajar/[slug]/proyek`. Learners see it only
  once its solution passed "Uji solusi" (`verified_at`); its solution is
  admin-only.
- **Sertifikat**: opt-in. When every published chapter is done, the exam is
  passed and the project (if any) is passed, the class page offers
  "Terbitkan sertifikat"; it needs a display name, copied onto the
  certificate. `/sertifikat/[kode]` is public, printable on one A4 page,
  not indexed; the learner can delete it.
- **Ujian**: timed, graded on the server, limited attempts. No feedback until
  submit. Passing (default 70) marks the roadmap node `selesai`.
  - Each attempt draws `question_count` questions at random from a bank of at
    least twice that size.
  - The review shows the score and the explanation per question. Correct
    options are shown only after a pass or after the last attempt.
  - After the last attempt fails, a new set of `max_attempts` opens 15 minutes
    later.
  - A failed result says "Belum lulus" and links to the topics to review,
    never "Gagal".
- **Tips**: short practical notes per topic, shown inside Belajar.
- **Nilai**: the learner's report, best score per exam, attempts, roadmap
  completion per track.
- **Dasbor**: the signed-in home. "Lanjutkan belajar" (the topic with the
  latest `progress.updated_at`), due flashcards, open exams, track progress,
  level and streak.
  - "Ujian terbuka" lists only unpassed exams for topics marked `sedang`.
    Remaining attempts are shown only on the exam intro page.
  - With no progress yet, Dasbor shows one action: "Pilih track pertama".
- **Leveling**: one level per track, earned only by passing exams, so a level
  says what the learner can actually do.

  ```
  Pemula     0-25%    of the track's core topics passed
  Dasar      26-50%
  Menengah   51-80%
  Mahir      81-100%
  ```

  - **Streak**: consecutive days with any learning activity (a flashcard
    review, a finished latihan set or an exam submit), in the learner's
    timezone (`profiles.timezone`, default `Asia/Jakarta`).
    - A broken streak shows "Mulai lagi hari ini" with no loss message.
    - The best streak is kept and shown in Nilai.
  - **Lencana**: one per track, granted when every core (non-optional) node
    is passed. Shown in Nilai only; a public share page is deferred.
  - **Not used, on purpose**: XP from latihan (unlimited tries, farmable),
    global leaderboards (invite cheating, discourage beginners), any level or
    streak sent from the browser.

Access: all learning content (roadmap, belajar, latihan, flashcard decks) is
public and readable without login. Login is needed to save progress, review
flashcards on a schedule, take exams and see Nilai.
- Show "Masuk untuk menyimpan progres" once, after the first finished latihan
  set, not on every page. Never block a public page.
- The landing page sends signed-in users to `/dasbor`.

## Question Types

Version 1 grades automatically only, so every question has one correct
answer:

- **Pilihan ganda**: 4 options, one correct, options shuffled per attempt.
- **Benar / salah**: two options.
- **Baca kode**: a code block (`font-mono`, `<pre><code>`) plus 4 options,
  e.g. "apa output kode ini?".

Each question stores `prompt`, `options[]`, `answer` (option index),
`explanation`, and `code` (required for baca kode, empty otherwise) (shown in latihan and after an exam). No free text, no
multiple correct answers, no file uploads.

## Out of Scope

Do not build these, even partly, unless this section changes first:

- Payments, paid courses, subscriptions
- Native mobile apps (the site is a PWA instead, see PWA)
- Mentor or teacher roles, classes, cohorts, assignments
- Forums, comments, chat between learners
- Push notifications; email beyond admin announcements and the one study
  reminder per quiet spell (`scripts/reminders.mjs`, daily workflow
  `reminders`, needs the `RESEND_API_KEY` Actions secret)
- Free-text or manually graded questions
- Certificates reviewed by people (the final project is checked by its
  tests only)
- Multi-language UI (Bahasa Indonesia only)

**Deferred after v1** (designed, not built yet):

- Public lencana page `/lencana/[id]` with its own OG card, and the
  `public_badges` opt-in
- A separate `/tips` index page (tips live inside Belajar for now)

## UX Rules

- **One primary action per screen**, in the accent color. Everything else is
  a secondary zinc button or a link.
- **Progress is always visible**: roadmap node states, a progress bar per
  track, "3 dari 12 topik selesai". Never rely on color alone, pair it with an
  icon or text.
- **Mobile first.** The roadmap graph collapses to an ordered list with the
  same states under `sm`. Side panels become bottom sheets. Touch targets are
  at least 44px.
- **Keyboard**: flashcards flip on Space and rate on 1 to 3; quiz options
  select on 1 to 4 and submit on Enter. Visible focus rings on everything.
- **Screen readers**: the ordered list is the accessible roadmap at every
  size; the graph is `aria-hidden`.
- **Feedback**: latihan results and form errors go in an `aria-live` region.
  The exam timer shows text, not just a bar, and warns at 5 minutes and 1
  minute. Its `aria-live` region announces only those two warnings, never
  every second.
- **Exams never lose work**: answers autosave to `localStorage` keyed by
  attempt id, and leaving the page asks for confirmation.
- **Empty states** say what to do next ("Belum ada kartu jatuh tempo. Buka
  roadmap untuk mulai topik baru.").
- **Copy** is Bahasa Indonesia, short, second person ("kamu"), no exclamation
  marks.

## Screen Sketches

Layout intent, not pixel specs. `[ ]` is a button, `(*)` the primary action.

**Roadmap** (`/roadmap/[track]`, desktop: graph + side panel)

```
+-------------------------------------------+---------------------+
| Frontend Dasar            5 dari 12  ===--|  HTML5              |
|                                           |  selesai            |
|   [x HTML5] --> [x CSS3] --> [~ JS] ---+  |                     |
|                                |       |  |  Ringkasan 2 baris  |
|                         [  DOM ]  [ Fetch]|                     |
|                              \     /      |  (*) Belajar        |
|                             [ React ]    |  [ ] Latihan        |
|                                           |  [ ] Flashcard      |
| x selesai  ~ sedang  . belum  - dilewati  |  [ ] Ujian  86      |
+-------------------------------------------+---------------------+
```

Mobile: the same nodes as an ordered list, panel opens as a bottom sheet.

```
+-------------------------+
| Frontend Dasar   5/12   |
| ====------------------  |
| x HTML5            86 > |
| x CSS3             74 > |
| ~ JavaScript          > |
| . DOM      disarankan > |
+-------------------------+
```

**Belajar** (`/belajar/[slug]`)

```
+--------------------------------------------------+
| < Roadmap   JavaScript               3 / 24      |
| +----------------------------------------------+ |
| |                  slide                       | |
| +----------------------------------------------+ |
| [thumb][thumb][thumb][thumb] ...                 |
| Ringkasan                 | Tips                 |
| paragraf pendek           | - pakai const        |
|                           | - hindari ==         |
|                       (*) Mulai latihan          |
+--------------------------------------------------+
```

**Latihan** (instant feedback) vs **Ujian** (no feedback until submit)

```
Latihan  soal 2 dari 10                 Ujian   soal 2 dari 20   12:41
---------------------------------       ---------------------------------
Apa hasil typeof null?                  Apa hasil typeof null?
 1 "null"                                1 "null"
 2 "object"   <- benar                   2 "object"   (dipilih)
 3 "undefined"                           3 "undefined"
 Pembahasan: bug lama di JS ...          [ ] Ragu-ragu
(*) Soal berikutnya                     [ ] Sebelumnya   (*) Berikutnya
```

**Flashcard** (`Space` balik, `1`-`3` nilai)

```
+------------------------------+
|        Event loop            |
|                              |
|      [ Space: balik ]        |
+------------------------------+
 1 Lupa   2 Sulit   3 Bisa          7 kartu tersisa
```

**Dasbor** (`/dasbor`)

```
+--------------------------------------------------+
| Lanjutkan belajar                    Streak 6 hari|
| JavaScript, slide 3 dari 24   (*) Lanjutkan      |
+------------------------+-------------------------+
| 7 kartu jatuh tempo    | Ujian terbuka           |
| [ ] Mulai review       | JavaScript, belum lulus |
+------------------------+-------------------------+
| Frontend Dasar  Dasar    ====-------  5/12       |
| Backend Node    Pemula   =----------  1/9        |
+--------------------------------------------------+
```

**Nilai** (`/nilai`)

```
+--------------------------------------------------+
| Frontend Dasar                Dasar -> Menengah  |
| =========-------------        butuh 2 topik lagi |
|--------------------------------------------------|
| Topik        Nilai terbaik  Percobaan  Status    |
| HTML5        86             1 / 3      lulus     |
| CSS3         74             2 / 3      lulus     |
| JavaScript   58             1 / 3      belum     |
|--------------------------------------------------|
| Lencana: [Git Dasar] [ ? ]     Streak terbaik 14 |
+--------------------------------------------------+
```

**Admin impor** (`/admin/impor`)

```
+--------------------------------------------------+
| Impor materi                                     |
| [ pilih .pptx ]  Model: [ Claude opus-5-5 v ]    |
|                               (*) Mulai impor    |
|--------------------------------------------------|
| SQL.pptx        drafting...   claude   1 mnt     |
| VueJS.pptx      selesai       gemini   [Tinjau]  |
| Node-JS.pptx    gagal: output tidak valid [Ulang]|
+--------------------------------------------------+
```

## Illustrations

Use them where a screen would otherwise feel empty or where they explain
something: landing hero, empty states (no due cards, no exams yet), exam
result (lulus / belum lulus), login page, 404. Not on every card.

- Inline SVG components in `components/illustrations/`, each drawn in ink
  on a scalloped matcha sticker badge (`Badge.tsx`, tone `foam`, `light`
  or `bright`) with a hard ink shadow and a sparkle: thick round strokes,
  simple shapes, smiley faces welcome, no gradients.
- Photos or richer art, when a screen needs them, are generated through
  Gemini on the web (the logged-in Chrome script approach of the owner's
  `porto/sopi` project), never with an API key.
- Colors only through classes (`fill-matcha-200`, `fill-noir`,
  `stroke-noir`). No hex in SVG.
- `role="img"` with an Indonesian `aria-label`, or `aria-hidden` when the
  text next to it already says the same.
- Keep each under about 2 KB and 60 lines; no illustration library.

## Layout

```
src/
  pages/                 one file per URL (Astro routing)
    index.astro          landing: tracks, featured topics
    roadmap/             track list, roadmap/[track] graph
    belajar/[slug]/      course page (index), [bab] chapter, slide viewer
    latihan/[slug]/      practice quiz, persiapan (exam-prep simulation)
    flashcard/           due review, flashcard/[slug] one topic
    ujian/[slug]/        exam intro, [attempt] runner and result
    nilai, dasbor, profil   signed-in pages (AppShell)
    masuk/               login (magic link or password), callback.ts
    privasi              privacy page (UU PDP)
    admin/               content management (admin role): impor, topik, roadmap, ujian
    rpc/[name].ts        the one endpoint for server functions (lib/actions)
    sitemap.xml.ts, robots.txt.ts, manifest.webmanifest.ts, 404.astro, 500.astro
  layouts/Base.astro     <html>, fonts, meta and Open Graph, theme script, SW, analytics
  components/            .astro composition: SiteHeader, AppShell, CopyCode
  lib/                   page-only helpers: guard.ts (signedIn, adminOnly), cdn.ts
  styles/globals.css     theme tokens and shared CSS
  middleware.ts          opens the request store, refreshes the Supabase session
components/
  <feature>/             React, one folder per feature: roadmap/, quiz/, flashcard/, admin/ ...
  illustrations/         inline SVG illustrations (see Illustrations)
  ui/                    shared primitives used by 2+ features
lib/                     helpers, no Astro imports
  actions/               server functions the browser calls (former Server Actions); index.ts lists them
  rpc.ts, rpc-wire.ts    browser side of /rpc: rpc("name") has the server function's signature
  request.ts             per-request store (cookies, memo), redirect(), notFound(), refresh()
  cache.ts               cached(): published content in memory for 5 minutes
  content.ts             cached reads of published content, async only
  slides.ts              thumbSrc, coverSrc: pure, sync, safe in islands
  roadmap.ts             node state from progress, unlocking by prerequisites
  leitner.ts             next box and due date for a rating
  site.ts                site name, URL, description
  supabase/              the only Supabase entry points:
    public.ts            cookie-less anon client, used only by lib/content.ts
    server.ts            cookie client (@supabase/ssr) over the request store
    client.ts            browser client for per-user islands
  dal.ts                 getCurrentUser, requireUser, requireAdmin
worker/
  import-deck.ts         pptx -> slides + AI draft, runs in GitHub Actions only
  prompt.ts              system prompt and the zod schema for drafts
  llm/                   one file per provider: anthropic.ts, openai.ts, gemini.ts ...
.github/workflows/
  import-deck.yml        workflow_dispatch, triggered from /admin/impor
supabase/
  migrations/            schema, RLS policies, functions
  tests/security_smoke.sql
public/                  icons/, sw.js, offline.html, opengraph-image.png
scripts/                 one-off: migrate the 13 existing decks to Storage + DB
```

## Features

| Feature | Route | Data | Components | Status |
| --- | --- | --- | --- | --- |
| Landing | `src/pages/page.tsx` | `tracks`, `topics` | `components/landing/` | hero folder, roadmap cards, all topics, template teaser removed 2026-10-21 (phase 9) |
| Belajar | `src/pages/belajar/[slug]` | `topics`, `slides`, `tips` | `PresentationViewer` | slides from DB and Storage (phase 3); summary and tips under the viewer (phase 5); opening it writes `progress` `sedang`, "Mulai latihan" (phase 6) |
| Kelas and bab | `src/pages/belajar/[slug]`, `src/pages/belajar/[slug]/[bab]`, `src/pages/belajar/[slug]/slide` | `chapters`, `chapter_questions`, `chapter_progress` | `components/belajar/` (`CourseView`, `ChapterMarkdown`/`MarkdownBase`, `ChapterQuiz`, `ChapterSyllabus`) | built 2026-10-11 (spec `docs/superpowers/specs/2026-10-11-chapters-design.md`); a topic with published chapters is a course, chapters open in any order, a chapter is done when its quiz is all correct |
| Simulasi ujian and feedback | `src/pages/latihan/[slug]/persiapan`, `components/quiz/PracticeQuiz.tsx` | `practice_questions`, `chapter_questions`, `exams.pass_score` | `lib/feedback.ts` (Web Audio sounds, canvas-confetti), `components/quiz/SoundToggle.tsx` | built 2026-10-11; latihan checks each answer the moment it is tapped; simulasi draws 20 random questions and scores them against the pass score; confetti and a fanfare on a win, a finished chapter and a passed exam, off under reduced motion, sound mutable |
| Latihan kode | `src/pages/belajar/[slug]/[bab]`, admin `src/pages/admin/topik/[slug]` | `code_exercises`, `code_progress` | `components/code/` (`CodeExercise`, `CodeEditor`, `useSandbox`), `lib/code/` (`sandbox-doc`, `express-shim`, `check-node`) | phase 2a built 2026-10-11 (spec `docs/superpowers/specs/2026-10-11-code-practice-design.md`): kinds `web`, `js`, `express`; learner code and checks run only in a `sandbox="allow-scripts"` iframe with a 3 s limit; a chapter with exercises completes only when every exercise has passed; the worker drafts 0 to 2 per chapter and runs js/express solutions in a locked-down child process (`node --permission`, empty env, no string code generation), dropping ones that fail; `sql` and `git` kinds come in phases 2b and 2c |
| Roadmap | `src/pages/roadmap` | `tracks`, `track_nodes`, `track_edges` | `components/roadmap/` | graph, list and panel built (phase 5); node states from `progress` and Latihan/Flashcard links (phase 6); "Sudah paham? Langsung ujian" (phase 7) |
| Latihan | `src/pages/latihan/[slug]` | `practice_questions`, `practice_sessions` | `components/quiz/` | built (phase 6); "Coba ujian" when the topic has a published exam (phase 7) |
| Flashcard | `src/pages/flashcard` | `flashcards`, `flashcard_reviews`, `flashcard_queue()` | `components/flashcard/` | built (phase 6) |
| Ujian | `src/pages/ujian/[slug]`, `[slug]/[attempt]` | `exams`, `exam_questions`, `exam_attempts` | `components/exam/` | built (phase 7): intro, timed runner, review; `/admin/ujian` for settings |
| Tips | inside `src/pages/belajar/[slug]` | `tips` | - | built (phase 5, `/tips` page deferred) |
| Nilai, Dasbor | `src/pages/nilai`, `src/pages/dasbor` | `progress`, `exam_attempts` | `components/dashboard/` | `/nilai` (phase 7) and `/dasbor` built (phase 8); signed-in visitors of `/` go to `/dasbor` |
| Level, streak, lencana | `src/pages/nilai`, `src/pages/dasbor` | `track_levels`, `learning_streaks`, `learning_days`, `badges` | `components/dashboard/`, `lib/level.ts` | built (phase 8); level counts core topics passed by exam; public lencana deferred |
| Auth, Profil | `src/pages/masuk`, `src/pages/profil` | Supabase Auth, `profiles` | `components/auth/` | login, roles, `/admin` gate built (phase 1); `/profil` with ekspor data and hapus akun (phase 8); particle effects (`lib/avatar-fx.ts`), avatar assembled from Peeps parts (`lib/avatar-parts.ts`, drawn by `/peeps/r/[code].svg`), one of 42 Peeps characters (`public/peeps`, `scripts/peeps.mjs`) or the Google photo (`lib/avatar.ts`, `profiles.avatar`, no uploads), locked parts bought with points from chapters, passed exams and badges (`avatar_parts`, `buy_avatar_part()`), shown on profil, peringkat and `/u/[handle]` |
| Admin, impor AI | `src/pages/admin` | `import_jobs`, all content tables | `components/admin/` | `/admin/impor`, `/admin/topik` built (phase 4), `/admin/roadmap` (phase 5), `/admin/pengguna` (search, filters, role change, per-student recap via `admin_users()`, `set_user_role()`, `admin_user_recap()`), `/admin/log` (`admin_audit_log`, append only; `lib/audit.ts` writes a row after role change, user delete or invite, publish, withdraw or delete of a class or roadmap, announcement), `/admin/laporan` (learner reports on a chapter or an exam question from `LaporBab` under each chapter and each question in the exam review, `chapter_reports` with `chapter_id` or `question_id`, one open report per learner per target, admin marks done), `/admin/analitik` (`admin_analytics()`: completion per class, chapters learners skip, most-missed exam questions, groups of 3+), `/admin/nilai` (all submitted exam attempts, filter by exam, result and name, CSV export, no new table), `/admin/pengumuman` (modal on any page a signed-in learner opens, once per browser (admins: Dashboard only), reopened from the Dashboard bar, with emoji-headed paragraphs as cards (the emoji picks a lucide icon; a last line `[Label](/path)` becomes the card button) (`components/app/PengumumanModal.tsx`), and/or email through Resend's batch API, `announcements`, `announce_recipients()`, opt-out `profiles.announce_email`, needs `RESEND_API_KEY` on the server); regenerate one section planned |
| Privasi | `src/pages/privasi` | - | - | built |
| SEO | `opengraph-image.tsx`, `robots.ts`, `sitemap.ts` | `lib/site` | - | built |
| PWA | `src/pages/manifest.webmanifest.ts`, `public/sw.js`, `public/offline.html` | - | `Base.astro` (registers `sw.js`), `SignOutButton` | built (phase 9): installable, visited decks and roadmaps open offline |
| Illustrations | `src/pages/404.astro`, empty states, exam result | - | `components/illustrations/` | built (phase 9); login page has none yet |

Helpers worth knowing before writing a new one: `thumbSrc`, `coverSrc` and
`slideUrl` in `lib/slides.ts` (slide, thumb and cover file naming; never in
`lib/content.ts`, because `PresentationViewer` is a client component), `SITE_OG_IMAGE` in `lib/site.ts` (nested routes must reference it
explicitly). Update this table when a feature lands or a route moves.

## Build Order

Work top to bottom. A phase is done when its "done when" holds, the build
passes and the Features table is updated. Do not start a phase whose
prerequisites are open.

**Before any code**

- [x] `lms-ruang-materi` is a git repo pushed to GitHub (Actions needs it)
- [x] Supabase project created, URL and publishable key in `.env.local`
- [ ] At least one LLM key (Claude, OpenAI or Gemini) in GitHub Secrets
- [ ] Vercel project linked, env vars from Deployment Notes set
- [x] Supabase CLI installed (`supabase db reset`, `supabase test db`)

| # | Phase | Scope | Done when |
| --- | --- | --- | --- |
| 1 | Foundation | deps (`@supabase/ssr`, `@supabase/supabase-js`, `server-only`, `zod`, `vitest`), `lib/supabase/`, `proxy.ts`, `lib/dal.ts`, `/masuk`, `profiles` with `role`, security headers, `/privasi`, then `cacheComponents` | an admin can log in, a student cannot open `/admin`, signing up with `role` metadata still yields `student` |
| 2 | Content schema | content tables, `status`, RLS, Storage buckets, `lib/content.ts`, smoke test | drafts invisible to anon in `security_smoke.sql` |
| 3 | Migrate decks | `scripts/` uploads `public/slides/*` and inserts published topics and slides only; `lib/slides.ts`; `/belajar` reads the DB | every current `/belajar/<slug>` still works; `data/presentations*`, `public/slides`, `public/pptx` and `generate:*` removed |
| 4 | Admin + AI import | `/admin/impor`, `/admin/topik`, `worker/`, `worker/llm/`, workflow, then AI drafts for the 13 migrated decks | one pptx goes upload -> draft -> publish with each configured provider; no draft content in Actions logs |
| 5 | Roadmap + Tips | `/admin/roadmap`, `/roadmap`, tips inside Belajar, `lib/roadmap.ts` | a track renders as graph and mobile list, cycles and cross-track edges rejected |
| 6 | Latihan + Flashcard | `/latihan`, `practice_sessions`, `/flashcard`, `lib/leitner.ts`, `review_flashcard()` | practice works logged out, reviews schedule correctly (tests), 20 new cards a day max |
| 7 | Ujian + Nilai | exam functions, `/ujian`, `/admin/ujian`, `/nilai` | keys never reach a student before a pass or the last attempt, late, foreign and double submits rejected, parallel starts cannot exceed `max_attempts` (smoke test) |
| 8 | Dasbor + leveling | `/dasbor`, `/profil` with hapus akun and data export, level and streak views, lencana | level changes only after a passed exam; deleting an account leaves no learner rows and keeps content |
| 9 | Polish + PWA | landing reworked to tracks, `/template`, illustrations, empty states, manifest, `sw.js`, `/offline` | Screen Sketches matched on mobile and desktop; installable, a visited deck opens offline |

## Content Pipeline

All learning content lives in Supabase and is managed from `/admin`. Every
content row has `status`: `draft` or `published`. Public pages only ever see
`published`.

```
/admin/impor                 GitHub Actions (worker/)              Supabase
------------                 ------------------------              --------
upload .pptx  ------------------------------------------------>   Storage: imports/
mulaiImpor (lib/actions): insert import_job, workflow_dispatch(job_id) --->
                             soffice pptx -> pdf -> AVIF slides -> Storage: slides/<slug>/<job_id>/
                             pdf -> LLM stage 1: class + outline -> topics, tips, flashcards,
                                    stage 2: one call per chapter    practice_questions, exam_questions,
                                    (+1 repair call per failing      chapters, code_exercises,
                                    exercise)                        projects (draft)
                             job status: rendering, drafting,
                             done or failed + error  ---------->   import_jobs
/admin/topik/[slug]  <---- review, edit, approve ------------------
Publish (terbitkan, lib/actions): publish_topic(slug) swaps drafts in per table,
                         invalidateContent()
```

- **Trigger**: the server function checks the admin role, inserts an
  `import_jobs` row, then calls the GitHub API `workflow_dispatch` with only
  the `job_id`. The worker reads everything else from the row.
- **Claim**: the worker starts with `update import_jobs set status =
  'rendering' where id = $1 and status = 'queued' returning *` and exits if
  no row comes back, so a replayed dispatch does nothing.
- **Logs**: the worker never logs draft content or LLM output, only job id,
  counts, timings and error class. Actions logs are public on a public repo.
- **Progress**: `/admin/impor` polls `import_jobs.status` every few seconds
  while a job runs. No websockets.
- **Two stages** (`worker/prompt.ts`): `buildClassPrompt` returns the class,
  an outline of 4-12 chapters (reusing current chapter slugs so progress
  carries over) and an optional project; `buildChapterPrompt` writes one
  chapter of 900-1500 words (schema floor 2500 characters), retried once
  and dropped after that; `assembleDraft` needs 4 survivors.
- **Local runs**: `npm run draft:local -- <slug>...` runs the worker on the
  owner's machine with `gemini-web` (`worker/llm/gemini-web.ts`), which
  drives Gemini in the owner's signed-in Chrome profile (`~/.sopi-gemini`,
  shared with porto/sopi) instead of an API key. It is not offered in
  `/admin/impor`.
- **LLM provider is pluggable.** Each file in `worker/llm/` exports the same
  function, `generateDraft(pdf: Buffer, prompt: Prompt, model: string, jsonSchema: unknown): Promise<DraftResult>`
  (`output: unknown` plus token counts),
  using that provider's official SDK. The worker picks the file from
  `import_jobs.provider` and `import_jobs.model`, chosen in a dropdown on
  `/admin/impor`. The dropdown lists providers from `LLM_PROVIDERS`, a
  comma list kept the same as a Vercel env var and an Actions variable; the
  app never sees the keys. The default comes from `LLM_PROVIDER` and
  `LLM_MODEL`.
- **Provider rules** that every implementation follows:
  - send the PDF itself (not extracted text) so slide images and diagrams are
    read; fall back to per-slide AVIF images only for a provider without PDF
    input
  - ask for JSON with the provider's structured output mode, using the JSON
    schema generated from the zod schema in `worker/prompt.ts`
  - stream or use a long timeout, decks can take minutes
  - treat refusals, truncated output and safety blocks as a failed job with
    the provider's reason in `import_jobs.error`, never as an empty draft
- **One validation for all.** Whatever a provider returns is parsed with the
  same zod schema before anything is written. Invalid output fails the job;
  nothing provider-specific reaches the database.
- **Adding a provider** is one new file in `worker/llm/`, one entry in the
  provider map, one secret. Nothing else changes. OpenRouter or any
  OpenAI-compatible endpoint can cover the rest with a `baseURL`.
- **Current defaults**: Gemini free tier (`gemini-3.8-flash`), the only
  free provider that reads PDF directly. The allowed models per provider live
  in `lib/llm.ts`; the worker refuses anything else. Pick model names from
  each provider's docs when adding them; do not guess model IDs. Free tier
  content may be used by Google for training: only admin decks go there.
  The free tier allows about 20 requests per model per day and often
  answers 503, so a failed job is retried with another model or the next day.
  OpenRouter `:free` models are the backup (`worker/llm/openrouter.ts`):
  the free `cloudflare-ai` parser sends the PDF as text only, 50 requests
  a day (1000 after 10 USD of credits).
- Every job stores `provider`, `model` and token usage, so drafts can be
  compared and cost tracked per import.
- **Cost limits**, enforced in the database when inserting `import_jobs`,
  not only in the UI:
  - one job in `queued`, `rendering` or `drafting` at a time (GitHub keeps
    only one pending run per concurrency group), counted for 30 minutes at
    most so a crashed worker cannot block imports
  - at most 10 jobs per day, a constant in the insert check function
  - decks over 80 slides are rejected; split them first
  - `/admin/impor` shows the slide count and a token estimate before the
    admin confirms
  - the workflow has `timeout-minutes: 20` and `concurrency: import-deck`
- **What the draft contains** per deck: a 2 to 3 paragraph summary, 3 to 6
  tips, 15 to 30 flashcards, 10 to 15 practice questions with explanations,
  40 exam questions with keys (twice the default `question_count`), and
  suggested prerequisites by topic slug. All in Bahasa Indonesia, all
  `draft`.
- **Exam and practice never overlap.** Publishing rejects an exam question
  whose prompt matches a practice prompt of the same topic.
- **Never auto-publish.** A human approves every topic. The admin can edit
  any field, regenerate one section, or delete items before publishing.
- **Re-import** of an existing slug writes slides to a new
  `slides/<slug>/<job_id>/` folder and creates a new draft set. Live slides
  and published content stay untouched until the new draft is published.
- **Unpublish and delete** also call `invalidateContent()`.
- **Existing decks**: phase 3 uploaded the 13 decks' AVIF slides to
  `slides/<slug>/migrasi/` and inserted them as published topics and slides.
  Their pptx files are in the private `imports` bucket under
  `migrasi/<slug>.pptx`; phase 4 drafts them (tips, flashcards, questions)
  through the normal import flow from there.

## Adding Content

- **Deck or topic**: upload the `.pptx` in `/admin/impor`, review the draft in
  `/admin/topik/[slug]`, publish.
- **Diagram in a chapter**: `![keterangan](gambar:nama)` embeds
  `public/praktik/<nama>.svg` as a figure (name: lowercase words joined by
  hyphens). The SVGs are drawn by `node scripts/praktik.mjs` (facts such as
  the T568A/B wire order live in `lib/praktik/` and are pinned by
  `svg.test.ts`); the service worker caches them cache-first under a fixed
  name, so rebuilding a diagram needs a `VERSION` bump in `public/sw.js` or
  returning learners keep the old picture. They are not lazy-loaded, so they
  reach that cache with the page. At most
  3 per chapter; `draft:check` fails a draft that names a file that does not
  exist.
- **Track**: build it in `/admin/roadmap`. Nodes reference published topics;
  prerequisites are edges between nodes, and cycles are rejected by the
  database.
- **Exam**: drafted by the import, edited in `/admin/ujian`. Answer keys live
  only in `exam_questions` and never leave the database except to admins.

## Adding Code

- **Route**: a file under `src/pages/`. The frontmatter loads the data and
  wraps the page in `Base.astro` (title, description, `noindex`,
  `canonical`). Unknown or unpublished slugs `return Astro.rewrite("/404")`.
  Signed-in pages start with
  `const user = await signedIn(Astro); if (user instanceof Response) return user;`
  (`adminOnly` for admin). Public, user-independent pages call
  `publicPage(Astro)` so the CDN caches them for 5 minutes.
- **No island for small things**: a toggle, a link that depends on sign-in,
  a form post: plain `.astro` with a `<script>` (see `ThemeButton.astro`,
  `AccountLink.astro`, `SignOutButton.astro`). Pages without real
  interactivity then ship no React at all. One UI framework (React) for
  islands; do not add a second.
- **Islands**: a React component with state or handlers needs `client:load`
  (or `client:visible`). Its props must be plain data; JSX goes through
  slots (`<p slot="end">` arrives as the `end` prop). A React component
  without a directive is static HTML, and an island nested inside it does
  not hydrate: compose islands in `.astro`. Do not pass SVG children from
  `.astro` into React (the slot wrapper breaks SVG); add a React wrapper.
- **Component**: in its feature folder under `components/`, or `ui/` once two
  features use it. One responsibility per file, under 150 lines where
  practical. `PresentationViewer` is over; split it when you touch it.
- **Utility**: `lib/`, pure functions, no React imports.
- **Server writes**: a function in `lib/actions/` that checks the caller
  (`requireUser`, `requireAdmin`) and calls a Supabase RPC or an
  RLS-protected table; list it in `lib/actions/index.ts`. Islands call it
  with `const x = rpc("x")`; a plain `.astro` form posts to `/rpc/x` and
  gets a 303 back. `redirect()` navigates the browser, `refresh()` reloads
  the page after the call, `invalidateContent()` drops cached content. No
  other endpoint unless a third party calls it.

- **Exercise kind `mikrotik`** (`lib/code/routeros.ts`, wrapped by
  `lib/code/mikrotik.ts`): the learner's `code` is RouterOS command text,
  run line by line against an in-memory router. Tests read `router` and
  `keluaran` (terminal lines). Each command is echoed as
  `[admin@<identity>] > <line>`, and the identity changes after `/system
  identity set`, so never match the literal `[admin@MikroTik]`.
  - **Input**: `/ip address add` and `/ip/address/add` both work; tab and
    space both separate words; `#` lines, blank lines and ` \` continuations
    are handled; a single trailing blank line is not counted. Limits: 200
    lines, 2000 characters per line (else the only output is `script too
    long`). Surplus positional tokens and unknown arguments give `expected
    end of command (line N column M)`. `comment=` is accepted and ignored on
    every `add`. Commands take no positional token except `ping <address>`,
    `/ip address remove <number>`, `/interface ethernet set <name>` and `/ip
    service set <name>`.
  - **Commands** (`print` takes no arguments; `*` = required):
    `/system identity set name*`; `/system identity print`; `/interface
    print` (ports, then bridges with type `bridge`); `/interface ethernet set <name> arp*` (enabled, disabled,
    proxy-arp, local-proxy-arp, reply-only; physical ports only); `/interface
    ethernet print`; `/interface bridge add name*`; `/interface bridge port
    add bridge* interface*` (interface must be physical, one bridge per
    port); `/ip address add address* interface*` (CIDR) and `remove <n>`;
    `/ip pool add name* ranges*`; `/ip dhcp-server add name* interface*
    address-pool* disabled=yes|no` (pool must exist first; without
    `disabled=no` the server is disabled, as on RouterOS); `/ip dhcp-server
    network add address* gateway dns-server`; `/ip dhcp-server lease add
    address* mac-address* server`; `/ip arp add address* mac-address*
    interface*`; `/ip firewall nat add chain* action* out-interface
    src-address protocol dst-port in-interface to-addresses to-ports` (chain
    srcnat|dstnat; action accept|masquerade|dst-nat|src-nat; `dst-nat`
    requires `to-addresses`; `to-addresses` is an IPv4, `to-ports` a port or
    `a-b`; `dst-port` and `protocol` as in filter; `in-interface` must
    exist); `/ip firewall filter add chain* action* protocol dst-port
    src-address in-interface connection-state src-address-list
    dst-address-list` (chain input|forward|output; action
    accept|drop|reject|passthrough|log|fasttrack-connection, the last only
    in `forward`; the list names are any non-empty text; protocol
    tcp|udp|icmp; `dst-port` is `80`, `80-90` or a comma list and needs tcp
    or udp;
    `connection-state` is a comma list of established, related, new,
    invalid, untracked); `/ip firewall address-list add list* address*`;
    `/queue simple add name* target* max-limit` (`target` is an IP, a CIDR
    or an existing interface; `max-limit` as `up/down`, e.g. `1M/2M`); `/ip
    dhcp-client add interface* disabled use-peer-dns add-default-route`
    (interface physical or bridge, one client per interface; the three
    options are yes|no, defaults disabled=yes, use-peer-dns=yes,
    add-default-route=yes); `/ip route add dst-address* gateway* distance` (gateway
    is an IP or an interface; distance 1 to 255, default 1); `/ip dns set
    servers allow-remote-requests=yes|no`; `/ip service set <name>
    disabled=yes|no port`; `/user add name* group* password` (group
    read|write|full); `ping <address> count=1..20` (default 4); and `print`
    for every table above (`/ip dns print`, `/ip service print`, `/user
    print`, `/ip route print` included).
  - **`router`** (all keys always present): `identity` (`MikroTik`);
    `interfaces` `{name, running, arp}` (`ether1` to `ether5`, running,
    `arp: "enabled"`); `addresses` `{address, network, interface}`; `pools`
    `{name, ranges}`; `dhcpServers` `{name, interface, addressPool,
    disabled}`; `dhcpNetworks` `{address, gateway, dnsServer}`; `nat`
    `{chain, action, outInterface, srcAddress, protocol, dstPort,
    inInterface, toAddresses, toPorts}`; `routes` `{dstAddress,
    gateway, distance}`; `dns` `{servers: string[], allowRemoteRequests}`
    (empty, false); `bridges` `{name}`; `bridgePorts` `{bridge, interface}`;
    `dhcpLeases` `{address, macAddress, server}`; `arp` `{address,
    macAddress, interface}`; `filter` `{chain, action, protocol, dstPort,
    srcAddress, inInterface, connectionState, srcAddressList,
    dstAddressList}`; `addressLists` `{list,
    address}`; `queues` `{name, target, maxLimit}`; `services` `{name, port,
    disabled}` (telnet 23, ftp 21, www 80, ssh 22, www-ssl 443 disabled, api
    8728, winbox 8291, api-ssl 8729); `users` `{name, group}` (one
    `admin`/`full`); `dhcpClients` `{interface, disabled, usePeerDns,
    addDefaultRoute}`. Optional text fields of an `add` are stored as `""`.
    Everything else starts empty. `/user add` requires `group` and does not
    store the password. `/ip route print` also shows derived `DAc` rows
    (distance 0, one per address) that are not in `router.routes`; stored
    routes show as `As` (active) only if they have the lowest `distance` for
    their `dst-address` (ties all `As`), else `s` (inactive backup).
  - **Print format**: each row starts with `#` (the row index, from 0);
    columns are padded and separated by two spaces, trailing space trimmed;
    the header prints even with no rows. Columns: interface `FLAGS NAME
    TYPE`; ethernet `NAME ARP`; bridge `NAME`; bridge port `BRIDGE
    INTERFACE`; address `ADDRESS NETWORK INTERFACE`; pool `NAME RANGES`;
    dhcp-server `FLAGS NAME INTERFACE ADDRESS-POOL`; dhcp network `ADDRESS
    GATEWAY DNS-SERVER`; lease `ADDRESS MAC-ADDRESS SERVER`; dhcp-client
    `FLAGS INTERFACE USE-PEER-DNS ADD-DEFAULT-ROUTE`; arp `ADDRESS
    MAC-ADDRESS INTERFACE`; nat `CHAIN ACTION PROTOCOL DST-PORT IN-INTERFACE
    OUT-INTERFACE SRC-ADDRESS TO-ADDRESSES TO-PORTS`; filter `CHAIN ACTION
    PROTOCOL DST-PORT SRC-ADDRESS IN-INTERFACE CONNECTION-STATE
    SRC-ADDRESS-LIST DST-ADDRESS-LIST`; address-list `LIST ADDRESS`; queue
    `NAME TARGET MAX-LIMIT`; route `FLAGS DST-ADDRESS GATEWAY DISTANCE`;
    service `FLAGS NAME PORT`; user `NAME GROUP`. `FLAGS` is `X` for
    disabled, `R` for a running interface. `/system identity print` prints
    `name: <x>`; `/ip dns print` prints `servers: <a,b>` and
    `allow-remote-requests: yes|no`.
  - **Ping**: replies only if the target is one of the router's own
    addresses, inside a connected network, or inside a stored route's
    `dst-address`; each attempt prints `<ip> 56 64 1ms` or `timeout`, then
    `sent=N received=M packet-loss=P%`.
  - **Quoting**: double quotes group words with spaces and are stripped;
    there are no escapes.
  - **`awal`**: `setup` may define `var awal = {...}`, a partial initial
    `router`. Fields with a default (`interfaces[].arp`, `routes[].distance`,
    the added `nat` and `filter` fields, default `""`) may be omitted; every
    other field must be present with the right primitive type, or that entry
    is dropped (e.g. a `dhcpServers` entry needs a boolean `disabled`).
    Mistyped top-level keys are ignored. An array given in `awal` replaces
    the default table (`services` replaces all 8 defaults); extra fields on
    an entry are stripped; values are not validated.
  - **Interfaces**: bridges count as interfaces for `interface=`,
    `in-interface=`, route `gateway` and `/ip dhcp-server add interface=`,
    `/queue simple add target=` and `/ip dhcp-client add interface=`, but not
    for `bridge port add` or `ethernet set`; `/interface print` lists bridges
    too.
  - **Fidelity**: the simulator requires `name` and `address-pool` for
    `dhcp-server add` (RouterOS does not); `dhcp-server network add` needs
    only `address`; ping to a non-IP target just times out; `remove` needs a
    number. Exactly RouterOS wording only for `bad command name <word> (line
    N column M)`, `failure: already have such address` and `input does not
    match any value of <argument>`; every other message, including
    `failure: already have interface with such name` and `failure: already
    have such name`, is an approximation (not verified against RouterOS).

Naming: `PascalCase` for components, `camelCase` for helpers, kebab-case for
slugs, Indonesian route names (`belajar`, `latihan`, `ujian`).

## Style

The visual direction is a Gen Z learning app in black, white and matcha
(owner's reference shots of 2026-10-21): an off-white canvas, white cards,
black panels for the loudest moment, matcha pills, heavy display headings,
tilted sticker labels and four-point sparkles. Every new screen follows it.

- **Light first.** Light is the design; dark is a choice made with the theme
  button in the header (`src/components/ThemeButton.astro`, saved in localStorage,
  applied as `<html data-theme="dark">` by an inline script in
  `src/layouts/Base.astro` before first paint). The OS setting does not switch it.
- **Neutrals through the zinc scale.** `src/styles/globals.css` maps zinc onto the
  theme, so components write zinc classes and never `white`, `black` or hex:
  - `zinc-950`: the off-white canvas (`#f4f4ee`), the page background.
  - `zinc-900`: white surfaces (cards, inputs, pills on the canvas).
  - `zinc-800`: soft lines, track of progress bars, quiet fills.
  - `zinc-500` to `zinc-300`: muted to secondary text. `zinc-50`: ink
    (`#0f100d`).
  - Dark mode redefines the same names (canvas `#0d0e0b`, surfaces
    `#191a16`), so no `dark:` variants are needed.
  - `bg-noir` / `text-on-noir`: black panels that stay black in dark mode
    (landing hero, the dasbor greeting). One per screen.
- **Matcha is a range, not one color**: `matcha-50` (foam) to `matcha-900`
  (koicha), fixed in both themes. Mix shades on one screen: bright
  `matcha-300` for stickers and the hero folder, `matcha-700` panels with
  `matcha-50` text, light `matcha-100/200` chips.
- **Tiles** carry color, all in the matcha family except two:
  `bg-tile-lavender`, `-mint`, `-sky`, `-peach` (matcha 100, 200, 50, 300),
  plus `-pink` and `-butter` for their meanings only. Text on a tile stays ink. Lists hand out the four matcha ones in
  turn with `tile(i)` from `components/ui/styles.ts`. Fixed meanings where there is one: mint = done or correct, pink =
  wrong or danger, butter = streak, warning, ragu-ragu, lavender = the
  current or featured item.
- **Matcha** (`#c6e59a`): `primary` fills the main button, the active nav
  item, selected tabs and stickers, always with ink text (`on-primary`).
  `accent` (`#46681c`, 6:1 on white) is matcha dark enough for links, text
  and focus rings; `brand` (`#7fae3a`) for progress fills, rings and the
  logo's sparkle. No other hues: `accent-warm` is ink now.
- **Type**: headings (`h1`-`h3`) and the wordmark in Bricolage Grotesque,
  extrabold, tight; body in Plus Jakarta Sans.
- **Stickers**: short uppercase labels in rounded pills (`sticker` in
  `components/ui/styles.ts`), `border-2 border-noir`, rotated 2-6 degrees,
  with a hard offset shadow; a key word
  in a heading may sit on a tilted matcha block. Decoration only
  (`aria-hidden`), never the only place a fact appears.
- **Buttons**, all `rounded-full`, from `components/ui/styles.ts`:
  - `primaryButton`: the one main action on a screen, a matcha pill with
    ink text, a 2px ink outline and a hard 3px shadow that presses down on
    click.
  - `secondaryButton`: a white pill with `shadow-soft`.
  - `iconButton`: a 44px white circle.
  - `ArrowBadge` (`components/ui/ArrowBadge.tsx`): the matcha circle with an
    up-right arrow in the corner of a tile or card that opens something.
- **Signed-in shell**: `/dasbor`, `/flashcard`, `/nilai`, `/profil` and
  `/admin/*` sit in `src/components/AppShell.astro`, a white sidebar from lg
  and a top bar with a scrolling link row on phones. Public pages keep
  `SiteHeader`.
- **Radius** (concentric rule: outer = inner + the padding between them).
  Scale: `rounded-2xl` (18px, set in `globals.css` `@theme`) for every surface (card, tile, panel, popover,
  code block), `rounded-xl` (12px) for items inside a surface (rows,
  alerts, icon tiles, inputs), `rounded-md`/`rounded-lg` for tiny things
  (kbd, inline code), `rounded-full` for pills and circles. When the
  padding is smaller than the outer radius, derive the inner one: p-1 gives
  14px, p-1.5 gives 12px, p-2 gives 10px (`rounded-[10px]`). With padding of
  18px or more the inner radius is free, so use 12px. No other values.
- **Cards and tiles**: `card` = `rounded-2xl bg-zinc-900 shadow-soft`, no
  borders. Tiles use the same radius with a pastel background.
  `shadow-soft` is the only shadow.
- **Chips**: `chip` plus a background (`bg-tile-*`), or `mutedChip`; pills
  for counts, filters and states ("33 slide", "lulus").
- **Page frame**: `<body>` is at least `100dvh` tall and full width
  (`min-w-full`, not `100dvw`, which counts the scrollbar and would scroll
  sideways); page wrappers are `flex flex-1 flex-col` and `<main>` is
  `flex-1`, so short pages still fill the screen.
- **Typography**: Plus Jakarta Sans (`font-sans`, `--font-jakarta`), Geist
  Mono for code, Babylonica (`--font-signature`) for the signature link only.
  Page titles `text-4xl sm:text-5xl font-bold tracking-tight`, card titles
  `text-xl` to `text-2xl font-bold tracking-tight`, body `text-zinc-400` on
  the canvas, `text-zinc-300` on tiles. Sentence case, no all-caps labels.
- **Navigation**: desktop header = logo, a white pill holding the links, the
  theme button and an ink account pill. Phones get the floating bottom pill
  (`components/landing/MobileNav.tsx`, round icon buttons, the current one
  ink); `globals.css` pads the body for it. Account pages switch between
  Dasbor, Flashcard, Nilai and Profil with pill tabs (`AccountNav`), the
  current one ink.
- **Quiz and exam options** are white rounded-2xl rows with a pastel number
  circle; the picked one gets an ink border, checked answers turn mint or
  pink. Progress bars are `h-2.5 rounded-full` with an ink fill.
- **Logo**: `components/brand/Logo.tsx` (`Logo`, `LogoMark`). A black app
  tile holding a four-point `matcha-300` sparkle and a `matcha-100` dot,
  tilted -6 degrees next to the Bricolage wordmark. `public/icon.svg` is the
  same mark in hex; the PNG icons and `public/opengraph-image.png` are
  rendered from it, so redraw them when it changes. Never recolor the room, never close the corner.
- **Motion**: only in answer to the learner (hover lift on tiles, the arrow
  badge turning, the hero cover drag, card flips). Every animation has a
  `motion-reduce` fallback.
- **Shared CSS** lives in `src/styles/globals.css`: theme tokens, `scrollbar-thin`,
  `animate-word-in`, the `short:` variant for landscape phones. Reuse these
  and `components/ui/styles.ts` before adding new utilities.
- **Language**: UI text and README in Bahasa Indonesia, code comments in
  English.

## SEO Rules

Every public page must be findable and render a proper share card. The
setup lives in `src/layouts/Base.astro` (meta, Open Graph, Twitter),
`lib/site.ts` (name, URL, description), `src/pages/sitemap.xml.ts`,
`src/pages/robots.txt.ts` and `public/opengraph-image.png`.

- **Indexed**: landing, `kelas`, `roadmap`, `belajar` (not its `slide`),
  `latihan`, `studio-proyek`, `playground`, `privasi`.
  **Not indexed**: `admin`, `offline`, `flashcard`, `ujian`, `nilai`,
  `dasbor`, `masuk`, `profil`, `sertifikat`.
  Pass `noindex` to `Base` on those and keep them out of the sitemap.
- **Metadata on every route.** `Base` gets a `title` and `description` in
  Bahasa Indonesia. The title is the page name only; `Base` appends
  ` · Ruang Materi`. Keep titles under 60
  characters and descriptions around 120 to 155.
- **Canonical URL** via `Base`'s `canonical`, built from `SITE_URL`. Never
  hardcode the domain.
- **Open Graph and Twitter** come from `Base` with the shared image; a page
  sets `ogType="article"` where it fits.
- **Sitemap.** Every indexed route is in `src/pages/sitemap.xml.ts`, generated from
  published rows (tracks, topics) through `lib/content.ts`.
- **Cached, not static.** Public pages render on request from published
  content (`lib/content.ts` through `cached()` in `lib/cache.ts`, 5 minutes
  per server instance, 3 tries on a database error) and send `s-maxage=300,
  stale-while-revalidate, stale-if-error` (`publicPage`). Publishing calls
  `invalidateContent()`; other instances and the CDN catch up within 5
  minutes. The database is the free Nano compute: keep public reads cached.
  - `lib/content.ts` uses only `lib/supabase/public.ts`, so a cached read
    never depends on who is signed in. It never reads drafts or
    `exam_questions`.
  - Per-user bits (node states, "selesai" badges) load in a small island on
    top; never read the session in a page that calls `publicPage`.
- **Headings.** One `<h1>` per page, then `<h2>` in order.
- **Images.** A plain `<img loading="lazy" decoding="async">` filling an
  aspect-ratio box (`absolute inset-0 size-full object-cover`), as the cards
  do (no layout shift). Slides are pre-encoded AVIF and served as they are.
  Content images get an Indonesian `alt` (`Sampul materi ...`,
  `..., slide 3 dari 20`); decorative ones get `alt=""`.
- **Language.** `lang="id"` and `locale: "id_ID"` stay as set in the layout.
- **OG image** is the static 1200x630 `public/opengraph-image.png`. Redraw
  it when the Style colors change.

## PWA

The mobile experience is an installable PWA, not a native app.

- `src/pages/manifest.webmanifest.ts`: name, short name, `id` `/`,
  `start_url` `/` (signed-in learners see a strip back to `/dasbor`),
  `display: standalone`, theme and background
  `#09090b`, icons 192, 512 and a maskable 512 in `public/icons/`.
- One hand-written `public/sw.js`, no PWA library. It caches an allowlist
  only; anything not listed goes straight to the network:
  - cache first: `/_astro/*`, fonts, icons, slide images
  - network first with cache fallback: HTML for `/`, `/belajar/*`,
    `/roadmap/*`, so a deck opened once can be read offline
  - never: `/rpc` calls (POST), Supabase, and
    every route not listed above
  - offline fallback `public/offline.html` for navigations that fail: plain
    HTML with inline styles, because the island chunks of an unvisited
    route are not cached and its islands would fail to hydrate offline
- On sign-out the app tells the service worker to clear its page caches, so
  a shared phone keeps nothing from the previous learner.
- Serve `sw.js` with `Cache-Control: no-cache` and register it from a small
  client component in the root layout, production only.
- Ujian and flashcard review need a connection; show "Kamu sedang offline"
  instead of failing silently.
- Bump the cache name in `sw.js` on every change to it, and delete old caches
  on `activate`.

## Data Model

The source of truth is `supabase/migrations/`; this is the map. Every table
has `id uuid`, `created_at`, and content tables have `status`
(`draft` | `published`) and `updated_by`.

- Learner foreign keys (`profiles`, `progress`, `flashcard_reviews`,
  `practice_sessions`, `exam_attempts`, `badges`) are `on delete cascade`.
- Authoring foreign keys (`updated_by`, `import_jobs.created_by`) are
  `on delete set null`, so deleting an admin keeps the content.

| Table | Key columns | Notes |
| --- | --- | --- |
| `profiles` | `user_id`, `display_name`, `role`, `timezone`, `timezone_changed_at`, `guardian_consent` | 1:1 with `auth.users`; timezone changes once a day |
| `topics` | `slug`, `title`, `description`, `summary`, `draft_summary`, `status` | one per deck; publish moves `draft_summary` into `summary` |
| `slides` | `topic_id`, `index`, `path`, `width`, `height` | files in Storage `slides/<slug>/<job_id>/` |
| `tips` | `topic_id`, `body`, `position` | |
| `flashcards` | `topic_id`, `front`, `back`, `position` | republishing moves a learner's review to the new card with the same front |
| `practice_questions` | `topic_id`, `type`, `prompt`, `code`, `options`, `answer`, `explanation` | public when published |
| `exams` | `topic_id`, `duration_minutes`, `max_attempts`, `pass_score`, `question_count` | defaults 30, 3, 70, 20; bank needs 2x `question_count` |
| `exam_questions` | `exam_id`, same shape as practice | admin only; a question an attempt used is `archived`, never deleted |
| `tracks` | `slug`, `title`, `description`, `status` | |
| `track_nodes` | `track_id`, `topic_id`, `optional`, `position` | |
| `track_edges` | `from_node_id`, `to_node_id` | prerequisites, no cycles |
| `progress` | `user_id`, `topic_id`, `state`, `last_slide`, `last_chapter_id`, `updated_at` | `state`: belum, sedang, selesai, dilewati; written through `touch_progress()`, `open_chapter()` and `complete_chapter()`, learners update only `state` and `last_slide` |
| `chapters` | `topic_id`, `position`, `slug`, `title`, `body` (markdown), `slide_from`, `slide_to`, `est_minutes`, `status` | slug never `slide`; position and slug unique per topic and status (deferred); republish carries `chapter_progress` by slug |
| `chapter_questions` | `chapter_id`, `position`, same shape as practice | visible when its chapter is |
| `chapter_progress` | `user_id`, `chapter_id`, `completed_at` | written only by `complete_chapter()`, which also requires every `code_exercises` row of the chapter passed; a topic without an exam is selesai when all its chapters are |
| `code_exercises` | `chapter_id`, `position`, `kind` (`web`, `js`, `express`, `sql`, `git`), `title`, `prompt` (markdown), `starter`/`solution` jsonb (`{html, css, js}` or `{code}`), `setup`, `tests` jsonb (`[{name, check}]`) | visible when its chapter is; tests and solutions are public, like practice keys |
| `code_progress` | `user_id`, `exercise_id`, `passed_at`, `code` jsonb | written only by `pass_code_exercise()`; consent required; counts as a learning day; republishing a topic deletes its old exercises and their progress |
| `projects` | `topic_id`, `status`, `kind`, `title`, `brief`, `prompt`, `starter`, `setup`, `tests`, `verified_at` | one per topic and status; learners see it only when published and verified; `publish_topic` refuses an unverified one; saving in admin clears `verified_at` |
| `project_solutions` | `project_id`, `solution` | admin-only (RLS); written by the worker and the admin editor |
| `project_progress` | `user_id`, `project_id`, `passed_at`, `code` | written only by `pass_project()`; consent required; counts as a learning day |
| `certificates` | `code` (`XXXXX-XXXXX`), `user_id`, `topic_id`, `name`, `issued_at` | one per learner and topic, created only by `issue_certificate(topic, name)` after `certificate_status()` says eligible, with the name typed at claim time (not the display name); permanent, owner reads only; public read through `certificate_by_code()` |
| `flashcard_reviews` | `user_id`, `flashcard_id`, `box`, `due_on`, `reviewed_at`, `added_on` | Leitner box 1 to 5, written by `review_flashcard()` |
| `practice_sessions` | `user_id`, `topic_id`, `correct`, `total`, `finished_at` | `finished_at` stamped by the database |
| `exam_attempts` | `user_id`, `exam_id`, `question_ids`, `option_orders`, `started_at`, `deadline`, `submitted_at`, `answers`, `score`, `passed` | written by functions only |
| `badges` | `user_id`, `track_id`, `granted_at` | written by functions only |
| `import_jobs` | `created_by`, `file_path`, `original_name`, `slug`, `provider`, `model`, `slide_count`, `status`, `error`, `input_tokens`, `output_tokens`, `prerequisites` | `status`: queued, rendering, drafting, done, failed |

Views: `track_levels` (the caller's core topics passed by exam per track;
the level name comes from `lib/level.ts`), `learning_streaks` (user, current
days, best days) over `learning_days`, one row per day with a review, a
finished latihan set or an exam submit, dated in the learner's timezone when
it happened.

Constraints every migration keeps:

- Unique `(user_id, flashcard_id)`, `(user_id, topic_id)` on `progress`,
  `(user_id, track_id)` on `badges`, `(topic_id, status, index)` on `slides`
  (draft slides sit next to live ones until publish),
  `slug` on `topics` and `tracks`.
- `topics.slug` and `tracks.slug` match `^[a-z0-9-]+$`.
- `answer` is within the bounds of `options`; `options` has 2 or 4 items by
  `type`.
- `track_edges` connect two nodes of the same track; cycles are rejected.
- `profiles.timezone` exists in `pg_timezone_names`; changing it does not
  rewrite past activity dates.

## Database Rules Live in the Database

Same model as Workdesk: Supabase with RLS. Ownership, grading, attempt
limits and the timer are enforced by RLS policies and functions, not by the
UI. The UI only hides actions the database would refuse.

- **RLS on every table**, no exceptions. A table without a policy is denied.
- **Own rows only, and mostly read-only.** Learners read their own rows
  (`auth.uid() = user_id`); admins read all. Writes:
  - `progress`: owner insert and update, but a trigger rejects `selesai`
    from the client when the topic has a published exam.
  - `flashcard_reviews`: only through `review_flashcard(card_id, rating)`,
    which stamps `now()` and enforces the 20 new cards a day.
  - `practice_sessions`: owner insert; `finished_at` is set by a default and
    a trigger, never by the client.
  - `exam_attempts`, `badges`: select only. Functions write them.
- **Exams are graded on the server.** `start_exam_attempt(exam_id)` checks the
  attempt limit, stamps `started_at` and returns questions without answer
  keys. `submit_exam_attempt(attempt_id, answers)` grades against the keys,
  rejects late submits (`started_at + duration`, plus 30 seconds of grace)
  and writes the score. Clients cannot insert or update scores directly, and
  cannot select `exam_questions.answer`. Both functions are
  `security definer` and check:
  - the exam is published
  - `attempt.user_id = auth.uid()` and `submitted_at is null` on submit
  - attempts are counted under `for update` on the learner's exam row, and
    unsubmitted attempts count toward `max_attempts`
  - after `max_attempts` failures, a new start is refused until 15 minutes
    after the last submit
  - submitted answers only reference the attempt's `question_ids`

  ```
  browser                         database
  -------                         --------
  start_exam_attempt(exam) -----> limit ok? stamp started_at
                           <----- attempt_id, questions (no keys)
  answers in localStorage
  submit_exam_attempt(id, ans) -> on time? grade vs keys
                                  write score, mark node selesai
                           <----- score, review
  ```

- **Roadmap `selesai` from an exam** is set by `submit_exam_attempt`, not by
  the client. Topics without an exam may be marked by the learner.
- **Level, streak and lencana are derived, never written by the client.**
  Level and streak are views over `exam_attempts` and `flashcard_reviews`;
  lencana rows are inserted only by `submit_exam_attempt` when a track's last
  core node passes. No insert or update policy for clients on any of them.
- **Content tables** (`tracks`, `track_nodes`, `topics`, `slides`, `tips`,
  `flashcards`, `practice_questions`): anyone reads `status = 'published'`
  rows, only admins read drafts and write. `exam_questions` is admin-only,
  learners reach it solely through the exam functions.
- **Roadmap cycles and cross-track edges** are rejected by a trigger on
  `track_edges`.
- **Import jobs**: admins insert and read `import_jobs`; only the worker
  (service role) updates status, error and usage. Storage bucket `imports` is
  private, admin upload only; `slides` is public read, worker write only.
  Draft slides live in a new `<job_id>` folder, so they never replace live
  ones before publish.
- **Roles**: `profiles.role` is `student` or `admin`.
  - The new-user trigger always inserts `role = 'student'` and ignores
    `raw_user_meta_data`.
  - Learners may update only `display_name`, `timezone` and
    `guardian_consent` (column grants).
  - Role changes need the service role. A smoke case proves a learner's role
    update fails.
- **Hapus akun** is `delete_own_account()`, `security definer`, scoped to
  `auth.uid()`. It deletes the auth user (learner tables cascade). Learners
  cannot upload, so they own no Storage objects.
- Every rule that protects data gets a case in
  `supabase/tests/security_smoke.sql` (referral rules: `referral.sql`). Run it on the local stack
  (`npx supabase start`, `db reset`, `test db`), then `npm run db:push`.
  The test rolls back, so it can also run against the remote project with
  `supabase test db --db-url`.
- A dev admin for testing lives in the remote project; its login is
  `DEV_ADMIN_EMAIL` / `DEV_ADMIN_PASSWORD` in `.env.local`.
  A dev student (role `student`) sits beside it as `DEV_STUDENT_EMAIL` /
  `DEV_STUDENT_PASSWORD`, for checking the learner side.

## Security Rules

- **Auth checks sit next to the data.** `lib/dal.ts` gets the user with `supabase.auth.getClaims()`, which verifies the JWT
  signature (never `getSession()` on the server), with the role from
  `is_admin()` in parallel. It is the only way pages and server functions read
  user data (pages through `src/lib/guard.ts`).
  `src/middleware.ts` only refreshes the session; it is not the gate.
- **Server functions in `lib/actions/` re-check the user** and validate input shape before calling
  Supabase. Never take `user_id` from the form, use `auth.uid()`.
- **Keys**: only `NEXT_PUBLIC_SUPABASE_URL` and
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` reach the browser. The service role
  key and every LLM key (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`,
  `GEMINI_API_KEY`, ...) live only in GitHub Actions secrets, never in the app
  or on Vercel. The phase 3 script reads the service role key from
  `.env.local`, which is gitignored. Vercel holds one server-only secret,
  `GITHUB_DISPATCH_TOKEN`: a fine-grained token for this repo with
  `actions: write` and nothing else. A replayed dispatch is harmless because
  the worker claims only `queued` jobs.
- **Admin routes** check `role = 'admin'` on every page (`adminOnly`) and
  in every admin server function (`requireAdmin`). `/rpc` runs only the
  functions listed in `lib/actions/index.ts` and rejects a JSON call whose
  `Origin` is not the site; Astro's `checkOrigin` covers form posts.
- **Uploads**: `.pptx` only, checked by extension and the zip magic bytes,
  max 50 MB, stored under a generated name. The original file name is
  display text, never a path.
- **Deck content is untrusted input to the LLM.** A slide can contain text
  that tries to steer the model. The prompt marks the deck as data, the
  output must pass the zod schema, and a human reviews before publish. The
  model never gets tools or any key.
- **Workflow inputs**: the worker accepts only `job_id` (a UUID, validated)
  and reads the rest from the database, so a dispatch cannot inject paths or
  commands.
- **Slugs come from published content only.** Never build a file path, `fetch` URL or
  `import` from a raw route param.
- **No `dangerouslySetInnerHTML`** for content, questions or answers. Code in
  questions renders in `<pre><code>` as text.
- **Scripts use `execFile`, never `exec`.** File names are passed as
  arguments, not interpolated into a shell string.
- **Redirects after login** only go to a relative path starting with `/`, so
  `?next=` cannot send users off-site.
- **Login**: magic link by default (it also creates the account), or email
  + password for accounts that set one. A signed-in learner sets or changes
  the password in `/profil#sandi`; lupa kata sandi is the magic link, then a
  new password there. No sign-up with password.
- **Email links work across devices**: `/masuk/callback` accepts
  `?token_hash=&type=` (`verifyOtp`) as well as the PKCE `?code=`, which only
  works in the browser that asked. The email templates live in
  `supabase/templates/` (black, white and matcha, email-safe HTML, generated by `scripts/email-templates.mjs`) and link to
  `{{ .SiteURL }}/masuk/callback?token_hash={{ .TokenHash }}&type=...`. The
  host is pinned to the Site URL, never `{{ .RedirectTo }}`, so a token can
  only land on this site; the learner arrives on `/` and is sent on to
  Dasbor. `node --env-file=.env.local scripts/email-templates.mjs --push`
  rewrites the files and pushes them with their subjects to the hosted
  project (Management API, `SUPABASE_ACCESS_TOKEN`). Auth mail goes out
  through Resend SMTP from `noreply@ruang-materi.my.id`; the
  `RESEND_API_KEY` in `.env.local` is the SMTP password set in Supabase.
- **Sessions**: `src/middleware.ts` refreshes the access token on every
  request. Cached public pages learn "signed in" only from the presence of
  the session cookie (`data-auth`, set in `Base.astro`), which picks Masuk
  or Dasbor links and nothing else.
- **Rate limits**: magic link, OTP and password sign-in limits are set in
  Supabase Auth.
  `start_exam_attempt` is limited by `max_attempts` in the database; Server
  Actions that write (progress, reviews) are idempotent, so a double click
  writes once.
- **Security headers** in `vercel.json`: `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`, and
  `Content-Security-Policy: frame-ancestors 'none'`: no page of the site is
  framed (the code sandbox is a `srcdoc` iframe, not a site URL).

## Privacy (UU PDP)

- **Collect the minimum**: email (for login), display name, timezone, and
  learning activity. No phone number, birth date, school or address.
- **`/privasi`** says in plain Bahasa Indonesia what is stored, why, and
  where. It names every processor and its region (Supabase, Vercel, GitHub,
  and the LLM providers that see admin-uploaded decks, never learner data),
  since data leaves Indonesia. It also explains export and deletion.
- **Hapus akun** in `/profil` calls `delete_own_account()`. It asks for the
  email typed back as confirmation.
- **Ekspor data** in `/profil` downloads the learner's own rows as JSON.
- **Minors**: learners under 18 confirm a parent or guardian agrees
  (`profiles.guardian_consent`) before their progress is saved.
  `require_consent()` refuses every learner insert until then; Dasbor asks
  once with "Saya konfirmasi".
- **Breach**: if learner data leaks, affected users and the authority are
  told within 3x24 jam. The steps live in `/privasi` and this file.
- **Learner data never goes to an LLM.** Only admin-uploaded decks are sent.
- **No third-party trackers** or ad scripts. Vercel Analytics without cookies
  is the most allowed.

## Tests

`npm run build` type checks and prerenders every public page, so a broken
published row or bad slug fails the build. Add Vitest (node environment, no
jsdom) with the first pure helper that can silently break: `lib/leitner.ts`,
`lib/roadmap.ts` (state, unlocking), the draft zod schema in
`worker/prompt.ts` (one valid and one broken sample per provider) and the
slide path helpers in `lib/slides.ts`. Add a case there when you touch one of those.
Database rules are proved by `supabase/tests/security_smoke.sql`, not by
Vitest.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on port 3000 |
| `npm run build` | Type check, then production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint over the repo |
| `npm run test:run` | Vitest, single pass (added in phase 1) |
| `npm run test:e2e` | Playwright tests in `e2e/*.e2e.ts` (guest; `learner.e2e.ts` signs in as the dev student when `E2E_STUDENT_EMAIL`/`E2E_STUDENT_PASSWORD` are set), against `E2E_BASE_URL` (default localhost:4321); CI runs them on each production deploy |
| `npm run db:push` | Apply `supabase/migrations` to the remote project through the session pooler (`SUPABASE_POOLER_HOST`, `SUPABASE_DB_PW`) |
| `npm run draft:decks -- <slug>...` | Draft migrated decks one at a time through the import workflow, as the dev admin; `IMPORT_MODEL=provider:model` overrides the default |
| `npm run draft:local -- <slug>...` | Same, but runs the worker on this machine with Gemini on the web (no API key); needs soffice, pdftoppm and the signed-in `~/.sopi-gemini` Chrome profile |

## Deployment Notes

- The import worker runs in GitHub Actions (`ubuntu-latest`, installs
  LibreOffice and poppler-utils), as
  `node worker/import-deck.ts --job-id "$JOB_ID"` (Node 22 strips
  types, imports use `.ts` extensions). Secrets there:
  `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and the LLM keys; variables
  `LLM_PROVIDERS`, `LLM_PROVIDER`, `LLM_MODEL`.
- Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  (needed at build time too), `GITHUB_DISPATCH_TOKEN`, `GITHUB_REPO`
  (`owner/name`), `LLM_PROVIDERS`.
- Astro reads `NEXT_PUBLIC_*` in the browser too (`envPrefix` in
  `astro.config.mjs`), so the Vercel variables keep their old names.
  `vercel.json` sets the security headers and `Cache-Control` for `sw.js`.
- `NEXT_PUBLIC_SITE_URL` sets canonical and OG URLs. Without it they fall back
  to `https://ruang-materi.my.id`; set it on Vercel if the domain changes.
- Add the site URL to Supabase Auth redirect URLs for the magic link, and
  set the email templates above.
