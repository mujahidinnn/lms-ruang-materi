import { getCurrentUser } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";

// The newest web announcement of the last 30 days for the signed-in caller
// (RLS picks the audience). Asked by the browser, since many pages are cached.
export async function pengumumanTerbaru() {
  if (!(await getCurrentUser())) return null;
  const { data } = await (await createClient())
    .from("announcements")
    .select("id, title, body, link_url")
    .eq("on_web", true)
    .gte("created_at", new Date(Date.now() - 30 * 864e5).toISOString())
    .order("created_at", { ascending: false })
    .limit(1);
  return data?.[0] ?? null;
}
