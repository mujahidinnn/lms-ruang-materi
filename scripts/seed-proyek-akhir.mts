// Loads a class's final project from content/proyek-akhir/<slug>.json into the
// live database (service role), after running it: the solution must pass every
// check and the starter must not. Safe to run again: the project is updated and
// goes live verified.
//
//   node --env-file=.env.local scripts/seed-proyek-akhir.mts <slug> [--dry]
import { readFile } from "node:fs/promises";
import { draftSchema, failingChecks } from "../worker/prompt.ts";

const slug = process.argv[2];
if (!slug) throw new Error("usage: seed-proyek-akhir.ts <slug> [--dry]");
const parsed = draftSchema.shape.project.unwrap().safeParse(JSON.parse(await readFile(`content/proyek-akhir/${slug}.json`, "utf8")));
if (!parsed.success) {
  for (const i of parsed.error.issues.slice(0, 20)) console.log("SKEMA", i.path.join("."), i.message);
  process.exit(1);
}
const { solution, ...p } = parsed.data;
if (p.kind === "web") throw new Error("kind web tidak bisa diuji di sini");

const bad = await failingChecks(parsed.data);
if (bad.length) throw new Error(`solusi gagal: ${bad.join("; ")}`);
const starterFails = (await failingChecks({ ...parsed.data, solution: p.starter })).length;
if (!starterFails) throw new Error("kode awal sudah lolos semua pemeriksaan");
console.log(`${slug}: ${p.tests.length} pemeriksaan, solusi lolos, kode awal gagal ${starterFails}/${p.tests.length}`);
if (process.argv.includes("--dry")) process.exit(0);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key!, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=representation" };
const api = async (path: string, init?: RequestInit) => {
  const r = await fetch(`${url}/rest/v1/${path}`, { headers: H, ...init });
  const body = await r.json().catch(() => null);
  if (!r.ok) throw new Error(`${path}: ${r.status} ${JSON.stringify(body)}`);
  return body;
};
const topic = (await api(`topics?slug=eq.${slug}&select=id,status`))[0];
if (!topic) throw new Error(`topik ${slug} tidak ada`);
const row = { ...p, status: topic.status === "published" ? "published" : "draft", verified_at: new Date().toISOString() };
const existing = (await api(`projects?topic_id=eq.${topic.id}&select=id`))[0];
const id = existing
  ? (await api(`projects?id=eq.${existing.id}`, { method: "PATCH", body: JSON.stringify(row) }))[0].id
  : (await api("projects", { method: "POST", body: JSON.stringify({ topic_id: topic.id, ...row }) }))[0].id;
await api("project_solutions?on_conflict=project_id", { method: "POST", headers: { ...H, Prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ project_id: id, solution }) });
console.log(`${slug}: proyek ${existing ? "diperbarui" : "ditambahkan"}, status ${row.status}`);
