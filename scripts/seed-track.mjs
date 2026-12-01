// Builds a roadmap track from content/tracks/<slug>.json with the service
// role, then publishes it. Topics that are not published yet are skipped, so
// running it again after a new class is published adds that node. Nodes and
// edges the file no longer lists are left alone (edit those in /admin/roadmap).
//
//   node --env-file=.env.local scripts/seed-track.mjs teknik-komputer-dan-jaringan
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

const slug = process.argv[2];
if (!slug) throw new Error("usage: seed-track.mjs <slug>");
const spec = JSON.parse(await readFile(`content/tracks/${slug}.json`, "utf8"));
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

const { data: found } = await db.from("tracks").select("id").eq("slug", slug).maybeSingle();
const row = { slug, title: spec.title, description: spec.description, icon: spec.icon ?? null };
const track = found ? ok(await db.from("tracks").update(row).eq("id", found.id).select("id").single()) : ok(await db.from("tracks").insert(row).select("id").single());

const topics = ok(await db.from("topics").select("id, slug").eq("status", "published").in("slug", spec.nodes.map((n) => n.slug)));
const topicId = new Map(topics.map((t) => [t.slug, t.id]));
const nodes = new Map(ok(await db.from("track_nodes").select("id, topic_id").eq("track_id", track.id)).map((n) => [n.topic_id, n.id]));

const nodeId = new Map();
for (const [position, n] of spec.nodes.entries()) {
  const tid = topicId.get(n.slug);
  if (!tid) { console.log("lewati (belum terbit):", n.slug); continue; }
  const fields = { track_id: track.id, topic_id: tid, position, optional: !!n.optional, status: "published" };
  const id = nodes.get(tid) ?? ok(await db.from("track_nodes").insert(fields).select("id").single()).id;
  if (nodes.has(tid)) ok(await db.from("track_nodes").update(fields).eq("id", id));
  nodeId.set(n.slug, id);
}
for (const n of spec.nodes) {
  for (const from of n.after ?? []) {
    if (!nodeId.has(from) || !nodeId.has(n.slug)) continue;
    ok(await db.from("track_edges").upsert({ from_node_id: nodeId.get(from), to_node_id: nodeId.get(n.slug), status: "published" }, { onConflict: "from_node_id,to_node_id" }));
  }
}
ok(await db.from("tracks").update({ status: "published" }).eq("id", track.id));
console.log(`${slug}: ${nodeId.size}/${spec.nodes.length} kelas terbit di roadmap`);
