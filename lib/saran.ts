// Google-style suggestions under a search input: debounced fetch of /saran.json,
// grouped Kelas / Bab, arrow keys + Enter + Escape, ARIA combobox.
// ponytail: no result history or typo tolerance; FTS prefix matching only.
type Item = { title: string; context: string; href: string };

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function pasangSaran(input: HTMLInputElement, { searchAll = true } = {}) {
  const host = input.closest("label") ?? input.parentElement!;
  host.classList.add("relative");
  const box = document.createElement("ul");
  box.id = `saran-${Math.random().toString(36).slice(2, 8)}`;
  box.setAttribute("role", "listbox");
  box.hidden = true;
  box.className = "absolute inset-x-0 top-full z-30 mt-2 max-h-[min(24rem,45dvh)] overflow-y-auto overscroll-contain scrollbar-thin rounded-2xl border-2 border-noir bg-zinc-900 p-2 text-left shadow-hard-lg";
  host.appendChild(box);
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-expanded", "false");
  input.setAttribute("aria-controls", box.id);
  input.autocomplete = "off";

  let rows: HTMLElement[] = [];
  let active = -1;
  let timer: number;
  let seq = 0;

  const close = () => { box.hidden = true; active = -1; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); };
  const mark = (t: string, q: string) => {
    const at = t.toLowerCase().indexOf(q.toLowerCase());
    return at < 0 ? esc(t) : `${esc(t.slice(0, at))}<mark class="bg-matcha-300 text-noir rounded-sm">${esc(t.slice(at, at + q.length))}</mark>${esc(t.slice(at + q.length))}`;
  };
  const row = (href: string, html: string, sub = "") =>
    `<li role="option" id="${box.id}-${rows.length}" data-href="${esc(href)}" class="cursor-pointer rounded-xl px-3 py-2 aria-selected:bg-zinc-800 hover:bg-zinc-800"><span class="block text-sm font-semibold">${html}</span>${sub ? `<span class="block text-xs text-zinc-400">${esc(sub)}</span>` : ""}</li>`;
  const select = (i: number) => {
    rows[active]?.setAttribute("aria-selected", "false");
    active = rows.length ? (i + rows.length) % rows.length : -1;
    const el = rows[active];
    el?.setAttribute("aria-selected", "true");
    el?.scrollIntoView({ block: "nearest" });
    el ? input.setAttribute("aria-activedescendant", el.id) : input.removeAttribute("aria-activedescendant");
  };
  const go = (href: string) => { location.href = href; };
  const full = () => `/cari?q=${encodeURIComponent(input.value.trim())}`;

  function render(q: string, d: { kelas: Item[]; bab: Item[] }) {
    let html = "";
    rows = [];
    const group = (label: string, items: Item[], sub: (i: Item) => string) => {
      if (!items.length) return;
      html += `<li role="presentation" class="px-3 pt-2 pb-1 text-xs font-bold tracking-wide text-zinc-500 uppercase">${label}</li>`;
      for (const i of items) { html += row(i.href, mark(i.title, q), sub(i)); rows.push(null as never); }
    };
    // rows is only used for counting ids while building; real nodes are read back below
    group("Kelas", d.kelas, () => "");
    group("Bab", d.bab, (i) => i.context);
    if (searchAll) html += row(full(), `Cari "${esc(q)}" di semua materi`);
    box.innerHTML = html;
    rows = [...box.querySelectorAll<HTMLElement>('[role="option"]')];
    active = -1;
    box.hidden = !rows.length;
    input.setAttribute("aria-expanded", String(!box.hidden));
  }

  input.addEventListener("input", () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 2) return close();
    timer = window.setTimeout(async () => {
      const mine = ++seq;
      try {
        const d = await (await fetch(`/saran.json?q=${encodeURIComponent(q)}`)).json();
        if (mine === seq && input.value.trim() === q) render(q, d);
      } catch { /* offline: the page keeps its own filter */ }
    }, 160);
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") return close();
    if (box.hidden) return;
    if (e.key === "ArrowDown") { e.preventDefault(); select(active + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); select(active < 0 ? -1 : active - 1); }
    else if (e.key === "Enter" && active >= 0) { e.preventDefault(); go(rows[active].dataset.href!); }
  });
  box.addEventListener("mousedown", (e) => e.preventDefault()); // keep focus so blur does not close first
  box.addEventListener("click", (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>("[data-href]");
    if (li) go(li.dataset.href!);
  });
  input.addEventListener("blur", () => setTimeout(close, 100));
  input.addEventListener("focus", () => { if (input.value.trim().length >= 2 && rows.length) box.hidden = false; });
}
