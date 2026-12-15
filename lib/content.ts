import { cached } from "@/lib/cache";
import { publicClient } from "@/lib/supabase/public";
import type { RoadmapEdge, RoadmapNode } from "@/lib/roadmap";
import { slideUrl, type Presentation } from "@/lib/slides";
import type { Check } from "@/lib/code/check-node";
import type { ExerciseFiles, SandboxKind } from "@/lib/code/sandbox-doc";

// Cached reads of published content (lib/cache.ts). RLS on the anon client
// hides drafts and exam_questions; publishing calls invalidateContent().

export type ChapterSummary = { id: string; slug: string; title: string; position: number; estMinutes: number; quizCount: number; exerciseCount: number };
export type ChapterQuestion = {
  id: string;
  type: "pilihan_ganda" | "benar_salah" | "baca_kode";
  prompt: string;
  code: string | null;
  options: string[];
  answer: number;
  explanation: string;
};
export type CodeExerciseData = {
  id: string;
  kind: SandboxKind;
  title: string;
  prompt: string;
  starter: ExerciseFiles;
  solution: ExerciseFiles;
  setup: string;
  tests: Check[];
};
export type Chapter = Omit<ChapterSummary, "quizCount" | "exerciseCount"> & {
  body: string;
  slideFrom: number | null;
  slideTo: number | null;
  questions: ChapterQuestion[];
  exercises: CodeExerciseData[];
};

export type Topic = Presentation & {
  id: string;
  summary: string;
  tips: string[];
  practiceCount: number;
  cardCount: number;
  chapters: ChapterSummary[];
  hasExam: boolean;
  // The final project, once published and verified (RLS hides the rest).
  project: { id: string; title: string } | null;
};

type Row = {
  id: string;
  slug: string;
  title: string;
  description: string;
  summary: string;
  slides: { index: number; path: string; width: number; height: number }[];
  tips: { body: string; position: number }[];
  practice_questions: { count: number }[];
  flashcards: { count: number }[];
  chapters: { id: string; slug: string; title: string; position: number; est_minutes: number; chapter_questions: { count: number }[]; code_exercises: { count: number }[] }[];
  projects: { id: string; title: string }[];
  // exams.topic_id is unique, so PostgREST embeds one object; RLS returns
  // it only when the exam is published.
  exams: { id: string } | null;
};

const SELECT =
  "id, slug, title, description, summary, slides(index, path, width, height), tips(body, position), practice_questions(count), flashcards(count), chapters(id, slug, title, position, est_minutes, chapter_questions(count), code_exercises(count)), projects(id, title), exams(id)";

function toTopic(row: Row): Topic {
  const slides = row.slides
    .toSorted((a, b) => a.index - b.index)
    .map(({ path, ...s }) => ({ ...s, src: slideUrl(path) }));
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    summary: row.summary,
    slideCount: slides.length,
    slides,
    tips: row.tips.toSorted((a, b) => a.position - b.position).map((t) => t.body),
    practiceCount: row.practice_questions[0]?.count ?? 0,
    cardCount: row.flashcards[0]?.count ?? 0,
    chapters: row.chapters
      .toSorted((a, b) => a.position - b.position)
      .map((c) => ({
        id: c.id,
        slug: c.slug,
        title: c.title,
        position: c.position,
        estMinutes: c.est_minutes,
        quizCount: c.chapter_questions[0]?.count ?? 0,
        exerciseCount: c.code_exercises[0]?.count ?? 0,
      })),
    hasExam: row.exams !== null,
    project: row.projects[0] ?? null,
  };
}

// What the lists (home, /kelas, sitemap) show. SELECT would send every slide,
// tip and per-chapter count of every class: twice the bytes and the slowest
// anon query.
export type TopicSummary = Pick<Topic, "slug" | "title" | "description" | "slideCount" | "slides" | "practiceCount"> & {
  chapters: Pick<ChapterSummary, "slug" | "estMinutes">[];
};

const LIST_SELECT =
  "slug, title, description, cover:slides(index, path, width, height), slide_count:slides(count), practice_questions(count), chapters(slug, position, est_minutes)";

type ListRow = Pick<Row, "slug" | "title" | "description" | "practice_questions"> & {
  cover: Row["slides"];
  slide_count: { count: number }[];
  chapters: { slug: string; position: number; est_minutes: number }[];
};

export function getTopics(): Promise<TopicSummary[]> {
  return cached(`getTopics`, async () => {
    const { data, error } = await publicClient
      .from("topics")
      .select(LIST_SELECT)
      .order("created_at")
      .order("index", { referencedTable: "cover" })
      .limit(1, { referencedTable: "cover" });
    if (error) throw new Error(`getTopics: ${error.message}`);
    return (data as unknown as ListRow[])
      .map((row) => ({
        slug: row.slug,
        title: row.title,
        description: row.description,
        slideCount: row.slide_count[0]?.count ?? 0,
        slides: row.cover.map(({ path, ...s }) => ({ ...s, src: slideUrl(path) })),
        practiceCount: row.practice_questions[0]?.count ?? 0,
        chapters: row.chapters.toSorted((a, b) => a.position - b.position).map((c) => ({ slug: c.slug, estMinutes: c.est_minutes })),
      }))
      // A topic without published slides cannot render, leave it out.
      .filter((t) => t.slideCount > 0);
  });
}

export function getTopic(slug: string): Promise<Topic | null> {
  return cached(`getTopic:${JSON.stringify([slug])}`, async () => {
    const { data, error } = await publicClient.from("topics").select(SELECT).eq("slug", slug).maybeSingle();
    if (error) throw new Error(`getTopic: ${error.message}`);
    const topic = data ? toTopic(data as unknown as Row) : null;
    return topic && topic.slideCount > 0 ? topic : null;
  });
}

type ChapterRow = {
  id: string;
  slug: string;
  title: string;
  position: number;
  est_minutes: number;
  body: string;
  slide_from: number | null;
  slide_to: number | null;
  chapter_questions: (ChapterQuestion & { position: number })[];
  code_exercises: (Omit<CodeExerciseData, "kind"> & { kind: string; position: number })[];
};

// Kinds this build can run (sql and git arrive in later phases); an
// exercise without checks is unfinished. Same rule as counted_exercise().
const RUNNABLE = new Set<string>(["web", "js", "express", "python", "mikrotik", "php"]);

export function getChapter(topicSlug: string, chapterSlug: string): Promise<Chapter | null> {
  return cached(`getChapter:${JSON.stringify([topicSlug, chapterSlug])}`, async () => {
    const { data, error } = await publicClient
      .from("chapters")
      .select(
        "id, slug, title, position, est_minutes, body, slide_from, slide_to, chapter_questions(id, position, type, prompt, code, options, answer, explanation), code_exercises(id, position, kind, title, prompt, starter, solution, setup, tests), topics!inner(slug)"
      )
      .eq("topics.slug", topicSlug)
      .eq("slug", chapterSlug)
      .maybeSingle();
    if (error) throw new Error(`getChapter: ${error.message}`);
    if (!data) return null;
    const c = data as unknown as ChapterRow;
    return {
      id: c.id,
      slug: c.slug,
      title: c.title,
      position: c.position,
      estMinutes: c.est_minutes,
      body: c.body,
      slideFrom: c.slide_from,
      slideTo: c.slide_to,
      questions: c.chapter_questions
        .toSorted((a, b) => a.position - b.position)
        .map((q) => ({ id: q.id, type: q.type, prompt: q.prompt, code: q.code, options: q.options, answer: q.answer, explanation: q.explanation })),
      exercises: c.code_exercises
        .filter((e) => RUNNABLE.has(e.kind) && e.tests.length > 0)
        .toSorted((a, b) => a.position - b.position)
        .map((e) => ({ id: e.id, kind: e.kind as SandboxKind, title: e.title, prompt: e.prompt, starter: e.starter, solution: e.solution, setup: e.setup, tests: e.tests })),
    };
  });
}

// steps: the class titles in path order, for the card. classes: for /kelas,
// so it needs no getTrack() per roadmap.
export type TrackSummary = { slug: string; icon: string | null; title: string; description: string; nodeCount: number; steps: string[]; classes: { slug: string; position: number }[] };
export type Track = { slug: string; title: string; description: string; nodes: RoadmapNode[]; edges: RoadmapEdge[] };

type TrackRow = {
  slug: string;
  title: string;
  description: string;
  track_nodes: {
    id: string;
    optional: boolean;
    position: number;
    topics: { id: string; slug: string; title: string; summary: string; practice_questions: { count: number }[]; flashcards: { count: number }[]; exams: unknown };
    track_edges: { to_node_id: string }[];
  }[];
};

const TRACK_SELECT =
  "slug, title, description, track_nodes(id, optional, position, topics(id, slug, title, summary, practice_questions(count), flashcards(count), exams(id)), track_edges!track_edges_from_node_id_fkey(to_node_id))";

function toTrack(row: TrackRow): Track {
  const nodes = row.track_nodes.map((n) => ({
    id: n.id,
    topicId: n.topics.id,
    slug: n.topics.slug,
    title: n.topics.title,
    summary: n.topics.summary,
    optional: n.optional,
    position: n.position,
    practiceCount: n.topics.practice_questions[0]?.count ?? 0,
    cardCount: n.topics.flashcards[0]?.count ?? 0,
    hasExam: !!n.topics.exams,
  }));
  // RLS already hides edges to unpublished nodes; this only guards a stale read.
  const ids = new Set(nodes.map((n) => n.id));
  const edges = row.track_nodes.flatMap((n) =>
    n.track_edges.filter((e) => ids.has(e.to_node_id)).map((e) => ({ from: n.id, to: e.to_node_id }))
  );
  return { slug: row.slug, title: row.title, description: row.description, nodes, edges };
}

export function getTracks(): Promise<TrackSummary[]> {
  return cached(`getTracks`, async () => {
    const { data, error } = await publicClient
      .from("tracks")
      .select("slug, icon, title, description, track_nodes(position, topics(slug, title))")
      .order("created_at");
    if (error) throw new Error(`getTracks: ${error.message}`);
    return data
      .map((t) => {
        const nodes = (t.track_nodes as unknown as { position: number; topics: { slug: string; title: string } | null }[]).filter((n) => n.topics).toSorted((a, b) => a.position - b.position);
        return { slug: t.slug, icon: t.icon, title: t.title, description: t.description, nodeCount: nodes.length, steps: nodes.map((n) => n.topics!.title), classes: nodes.map((n) => ({ slug: n.topics!.slug, position: n.position })) };
      })
      .filter((t) => t.nodeCount > 0);
  });
}

export function getTrack(slug: string): Promise<Track | null> {
  return cached(`getTrack:${JSON.stringify([slug])}`, async () => {
    const { data, error } = await publicClient.from("tracks").select(TRACK_SELECT).eq("slug", slug).maybeSingle();
    if (error) throw new Error(`getTrack: ${error.message}`);
    const track = data ? toTrack(data as unknown as TrackRow) : null;
    return track && track.nodes.length > 0 ? track : null;
  });
}

export type Question = {
  id: string;
  type: "pilihan_ganda" | "benar_salah" | "baca_kode";
  prompt: string;
  code: string | null;
  options: string[];
  answer: number;
  explanation: string;
};
export type Flashcard = { id: string; front: string; back: string };
type TopicRef = { id: string; slug: string; title: string };

// Practice keys are public on purpose: latihan gives instant feedback.
// chapterQuestions (published chapters' quizzes) and passScore feed the
// exam-prep simulation; the exam bank itself is never read here.
export function getPractice(
  slug: string
): Promise<(TopicRef & { questions: Question[]; chapterQuestions: Question[]; hasExam: boolean; passScore: number | null }) | null> {
  return cached(`getPractice:${slug}`, async () => {
    const { data, error } = await publicClient
      .from("topics")
      .select(
        "id, slug, title, exams(id, pass_score), practice_questions(id, type, prompt, code, options, answer, explanation), chapters(chapter_questions(id, type, prompt, code, options, answer, explanation))"
      )
      .eq("slug", slug)
      .order("created_at", { referencedTable: "practice_questions" })
      .maybeSingle();
    if (error) throw new Error(`getPractice: ${error.message}`);
    if (!data) return null;
    const { practice_questions: questions, exams, chapters, ...topic } = data as unknown as TopicRef & {
      practice_questions: Question[];
      exams: { id: string; pass_score: number } | null;
      chapters: { chapter_questions: Question[] }[];
    };
    // RLS returns the exam only when it is published.
    return {
      ...topic,
      questions,
      chapterQuestions: chapters.flatMap((c) => c.chapter_questions),
      hasExam: !!exams,
      passScore: exams?.pass_score ?? null,
    };
  });
}

export function getDeck(slug: string): Promise<(TopicRef & { cards: Flashcard[] }) | null> {
  return cached(`getDeck:${slug}`, async () => {
    const { data, error } = await publicClient
      .from("topics")
      .select("id, slug, title, flashcards(id, front, back)")
      .eq("slug", slug)
      .order("position", { referencedTable: "flashcards" })
      .maybeSingle();
    if (error) throw new Error(`getDeck: ${error.message}`);
    if (!data) return null;
    const { flashcards: cards, ...topic } = data as TopicRef & { flashcards: Flashcard[] };
    return { ...topic, cards };
  });
}

export type ProjectData = Omit<CodeExerciseData, "solution"> & { brief: string; topicTitle: string };

// The published, verified project of a published topic (RLS), without its
// solution: learners never read it.
export function getProject(topicSlug: string): Promise<ProjectData | null> {
  return cached(`getProject:${topicSlug}`, async () => {
    const { data, error } = await publicClient
      .from("projects")
      .select("id, kind, title, brief, prompt, starter, setup, tests, topics!inner(slug, title)")
      .eq("topics.slug", topicSlug)
      .maybeSingle();
    if (error) throw new Error(`getProject: ${error.message}`);
    if (!data || !RUNNABLE.has(data.kind)) return null;
    const { topics, ...p } = data as unknown as Omit<ProjectData, "topicTitle"> & { topics: { title: string } };
    return { ...p, topicTitle: topics.title };
  });
}

export type Certificate = { code: string; name: string; topicTitle: string; topicSlug: string; issuedAt: string };

// Public by code, through certificate_by_code(); not cached, a learner may
// delete theirs.
export async function getCertificate(code: string): Promise<Certificate | null> {
  const { data, error } = await publicClient.rpc("certificate_by_code", { p_code: code });
  if (error) throw new Error(`getCertificate: ${error.message}`);
  const row = (data as { code: string; name: string; topic_title: string; topic_slug: string; issued_at: string }[])[0];
  return row ? { code: row.code, name: row.name, topicTitle: row.topic_title, topicSlug: row.topic_slug, issuedAt: row.issued_at } : null;
}

export type SearchHit = { kind: "kelas" | "bab"; href: string; title: string; context: string; snippet: string };

// Ranked full-text search through search_content() (migration
// 20261128070000): every word must match, the last as a prefix. Not cached:
// every query differs.
export const cleanQuery = (q: string) => q.replace(/[%_,()*\\"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);

export async function searchContent(raw: string): Promise<SearchHit[]> {
  const q = cleanQuery(raw);
  if (q.length < 2) return [];
  const { data, error } = await publicClient.rpc("search_content", { p_q: q });
  if (error) throw new Error(`searchContent: ${error.message}`);
  const rows = (data ?? []) as { kind: "kelas" | "bab"; topic_slug: string; topic_title: string; slug: string | null; title: string; body: string }[];
  const words = q.toLowerCase().split(" ");
  const snippet = (text: string) => {
    const lower = text.toLowerCase();
    const at = [q.toLowerCase(), ...words].map((w) => lower.indexOf(w)).find((i) => i >= 0) ?? -1;
    if (at < 0) return "";
    let clean = text.slice(Math.max(0, at - 60), at + 120).replace(/[#*`>\[\]!]/g, "").replace(/\s+/g, " ").trim();
    if (at > 60) clean = clean.replace(/^\S+\s/, ""); // drop a word cut in half
    return `${at > 60 ? "..." : ""}${clean}...`;
  };
  return rows.map((r) =>
    r.kind === "kelas"
      ? { kind: "kelas", href: `/belajar/${r.topic_slug}`, title: r.title, context: "Kelas", snippet: snippet(r.body) }
      : { kind: "bab", href: `/belajar/${r.topic_slug}/${r.slug}`, title: r.title, context: r.topic_title, snippet: snippet(r.body) },
  );
}

export type SimInfo = { name: string; title: string; topicSlug: string; topicTitle: string; chapterSlug: string; chapterTitle: string; body: string };

// Every simulation a published chapter embeds with ![judul](sim:nama), first
// chapter wins. Feeds /simulasi (standalone pages for search engines).
export function getSims(): Promise<SimInfo[]> {
  return cached(`getSims`, async () => {
    const { data, error } = await publicClient.from("chapters").select("slug, title, body, position, topics!inner(slug, title, created_at)").like("body", "%(sim:%");
    if (error) throw new Error(`getSims: ${error.message}`);
    const rows = data as unknown as { slug: string; title: string; body: string; position: number; topics: { slug: string; title: string; created_at: string } }[];
    const seen = new Map<string, SimInfo>();
    for (const c of rows.toSorted((a, b) => a.topics.created_at.localeCompare(b.topics.created_at) || a.position - b.position)) {
      for (const m of c.body.matchAll(/!\[([^\]]*)\]\(sim:([a-z0-9]+(?:-[a-z0-9]+)*)\)/g)) {
        if (!seen.has(m[2])) seen.set(m[2], { name: m[2], title: m[1] || c.title, topicSlug: c.topics.slug, topicTitle: c.topics.title, chapterSlug: c.slug, chapterTitle: c.title, body: c.body });
      }
    }
    return [...seen.values()];
  });
}
