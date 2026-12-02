import { rpc } from "@/lib/rpc";

const SEEN = "ruang-materi:pengumuman-modal"; // the id last closed in this browser
const CHECKED = "ruang-materi:pengumuman-cek";

// auto: a page load, which opens an unseen announcement once. Admins only get
// that on the Dashboard. Without auto: the Dashboard bar was clicked.
async function open(auto: boolean) {
  const admin = "admin" in document.documentElement.dataset;
  if (auto && admin && location.pathname !== "/dasbor") return;
  // ponytail: with nothing new, ask again after 5 minutes per tab.
  if (auto && Date.now() - Number(sessionStorage.getItem(CHECKED) ?? 0) < 3e5) return;
  const notice = await rpc("pengumumanTerbaru")();
  if (!notice || (auto && localStorage.getItem(SEEN) === notice.id)) return sessionStorage.setItem(CHECKED, String(Date.now()));
  // Dev only: pages without a React island lack the Fast Refresh preamble.
  if (import.meta.env.DEV) await import("@vitejs/plugin-react/preamble");
  (await import("@/components/app/PengumumanModal")).show(notice, () => localStorage.setItem(SEEN, notice.id));
}

export function watchPengumuman() {
  document.addEventListener("click", (e) => {
    if ((e.target as Element).closest?.("[data-buka-pengumuman]")) open(false).catch(() => {});
  });
  open(true).catch(() => {});
}
