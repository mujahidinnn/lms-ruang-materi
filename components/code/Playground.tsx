"use client";

import { AArrowDown, AArrowUp, Copy, Download, Globe, Maximize2, Minimize2, Play, RotateCcw, Share2, WrapText } from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import type { EditorLanguage } from "@/components/code/CodeEditor";
import MikrotikTerminal from "@/components/code/MikrotikTerminal";
import { useSandbox, type RunResult } from "@/components/code/useSandbox";
import { primaryButton } from "@/components/ui/styles";
import { decodeShare, encodeShare, splitDocument } from "@/lib/code/playground";
import type { ExerciseFiles, SandboxKind } from "@/lib/code/sandbox-doc";

const CodeEditor = lazy(() => import("@/components/code/CodeEditor"));
const skeleton = <div className="size-full animate-pulse bg-zinc-950" />;

type Mode = Extract<SandboxKind, "web" | "js" | "python" | "php" | "express" | "mikrotik">;
type Part = keyof ExerciseFiles;
type Example = { label: string; files: ExerciseFiles };
type ModeCfg = { id: Mode; label: string; parts: Part[]; file: string; lang: EditorLanguage; examples: Example[] };

const page = (title: string, body: string) => `<!DOCTYPE html>\n<html lang="id">\n<head>\n  <meta charset="UTF-8">\n  <title>${title}</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n${body}\n\n  <script src="script.js"></script>\n</body>\n</html>`;
const MODES: ModeCfg[] = [
  {
    id: "web", label: "Web", parts: ["html", "css", "js"], file: "index.html", lang: "html",
    examples: [
      { label: "Tombol interaktif", files: { html: page("Tombol interaktif", '  <h1>Halo, Ruang Materi!</h1>\n  <button id="tombol">Klik aku</button>'), css: "body {\n  font-family: system-ui;\n  padding: 1rem;\n}\n\nbutton {\n  padding: .5rem 1rem;\n}", js: 'document.getElementById("tombol").onclick = () => {\n  document.querySelector("h1").textContent = "Kamu mengklik!";\n};' } },
      { label: "Kartu profil", files: { html: page("Kartu profil", '  <article class="kartu">\n    <div class="avatar">R</div>\n    <h2>Rani</h2>\n    <p>Belajar web dari nol</p>\n  </article>'), css: "body {\n  display: grid;\n  place-items: center;\n  min-height: 100vh;\n  margin: 0;\n  background: #f2f3ed;\n  font-family: system-ui;\n}\n\n.kartu {\n  background: white;\n  padding: 2rem;\n  border-radius: 1.25rem;\n  text-align: center;\n  box-shadow: 0 8px 24px #0002;\n}\n\n.avatar {\n  width: 4rem;\n  height: 4rem;\n  margin: 0 auto 1rem;\n  display: grid;\n  place-items: center;\n  border-radius: 50%;\n  background: #b7d97a;\n  font-size: 1.5rem;\n  font-weight: 700;\n}", js: "" } },
      { label: "Hitung klik", files: { html: page("Hitung klik", '  <p>Jumlah klik: <b id="n">0</b></p>\n  <button id="tambah">Tambah</button>'), css: "body {\n  font-family: system-ui;\n  padding: 1rem;\n}\n\nb {\n  font-size: 2rem;\n}", js: 'let n = 0;\ndocument.getElementById("tambah").onclick = () => {\n  document.getElementById("n").textContent = ++n;\n};' } },
      { label: "Daftar tugas", files: { html: page("Daftar tugas", '  <h1>Tugas hari ini</h1>\n  <form id="form">\n    <input id="isi" placeholder="Tulis tugas" required>\n    <button>Tambah</button>\n  </form>\n  <ul id="daftar"></ul>'), css: "body {\n  font-family: system-ui;\n  max-width: 28rem;\n  margin: 2rem auto;\n}\n\nli {\n  cursor: pointer;\n  padding: .25rem 0;\n}\n\nli.selesai {\n  text-decoration: line-through;\n  color: #888;\n}", js: 'const daftar = document.getElementById("daftar");\n\ndocument.getElementById("form").onsubmit = (e) => {\n  e.preventDefault();\n  const isi = document.getElementById("isi");\n  const li = document.createElement("li");\n  li.textContent = isi.value;\n  li.onclick = () => li.classList.toggle("selesai");\n  daftar.append(li);\n  isi.value = "";\n};' } },
    ],
  },
  {
    id: "js", label: "JavaScript", parts: ["code"], file: "kode.js", lang: "javascript",
    examples: [
      { label: "Array dan map", files: { code: "const angka = [1, 2, 3, 4, 5];\nconsole.log(angka.map((n) => n * 2));" } },
      { label: "Fungsi", files: { code: "function sapa(nama) {\n  return `Halo, ${nama}!`;\n}\nconsole.log(sapa(\"Ruang Materi\"));" } },
      { label: "Objek", files: { code: "const murid = { nama: \"Rani\", kelas: [\"HTML\", \"Git\"] };\nfor (const k of murid.kelas) console.log(`${murid.nama} belajar ${k}`);" } },
      { label: "Filter dan reduce", files: { code: "const belanja = [\n  { barang: \"Pulpen\", harga: 3500 },\n  { barang: \"Buku\", harga: 5000 },\n  { barang: \"Tas\", harga: 120000 },\n];\n\nconst murah = belanja.filter((b) => b.harga < 10000);\nconsole.log(murah.map((b) => b.barang));\n\nconst total = belanja.reduce((jumlah, b) => jumlah + b.harga, 0);\nconsole.log(\"Total:\", total);" } },
      { label: "Async/await", files: { code: "const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));\n\nasync function masak() {\n  console.log(\"Rebus air...\");\n  await tunggu(10);\n  console.log(\"Masukkan mi...\");\n  await tunggu(10);\n  console.log(\"Mi siap!\");\n}\n\nmasak();" } },
    ],
  },
  {
    id: "python", label: "Python", parts: ["code"], file: "main.py", lang: "python",
    examples: [
      { label: "Perulangan", files: { code: "for i in range(1, 6):\n    print(i, \"kuadrat =\", i * i)" } },
      { label: "Fungsi", files: { code: "def sapa(nama):\n    return f\"Halo, {nama}!\"\n\nprint(sapa(\"Ruang Materi\"))" } },
      { label: "Dictionary", files: { code: "nilai = {\"Rani\": 90, \"Budi\": 85}\nfor nama, n in nilai.items():\n    print(nama, \"mendapat\", n)" } },
      { label: "List comprehension", files: { code: "angka = range(1, 11)\ngenap = [n for n in angka if n % 2 == 0]\nprint(\"Genap:\", genap)\nprint(\"Jumlah:\", sum(genap))" } },
      { label: "Class", files: { code: "class Rekening:\n    def __init__(self, pemilik, saldo=0):\n        self.pemilik = pemilik\n        self.saldo = saldo\n\n    def setor(self, jumlah):\n        self.saldo += jumlah\n        return self\n\nr = Rekening(\"Rani\").setor(50000).setor(25000)\nprint(r.pemilik, \"punya saldo\", r.saldo)" } },
    ],
  },
  {
    id: "php", label: "PHP", parts: ["code"], file: "index.php", lang: "php",
    examples: [
      { label: "Halo PHP", files: { code: "<?php\n$nama = \"Ruang Materi\";\necho \"Halo, $nama!\\n\";\necho \"PHP versi \" . PHP_VERSION . \"\\n\";" } },
      { label: "Array", files: { code: "<?php\n$nilai = [\"Rani\" => 90, \"Budi\" => 85, \"Sari\" => 78];\n\nforeach ($nilai as $nama => $n) {\n    $status = $n >= 80 ? \"lulus\" : \"remedial\";\n    echo \"$nama: $n ($status)\\n\";\n}\n\necho \"Rata-rata: \" . array_sum($nilai) / count($nilai) . \"\\n\";" } },
      { label: "Fungsi", files: { code: "<?php\nfunction rupiah(int $angka): string {\n    return \"Rp \" . number_format($angka, 0, \",\", \".\");\n}\n\necho rupiah(125000) . \"\\n\";" } },
      { label: "Class", files: { code: "<?php\nclass Produk {\n    public function __construct(\n        public string $nama,\n        public int $harga,\n    ) {}\n\n    public function diskon(int $persen): int {\n        return $this->harga - intdiv($this->harga * $persen, 100);\n    }\n}\n\n$p = new Produk(\"Buku Tulis\", 5000);\necho \"{$p->nama} setelah diskon: {$p->diskon(10)}\\n\";\necho json_encode($p) . \"\\n\";" } },
    ],
  },
  {
    id: "express", label: "Express", parts: ["code"], file: "server.js", lang: "javascript",
    examples: [
      { label: "Route pertama", files: { code: "const express = require(\"express\");\nconst app = express();\n\napp.get(\"/\", (req, res) => res.send(\"Halo dari Express\"));\napp.get(\"/halo/:nama\", (req, res) => {\n  res.json({ pesan: `Halo, ${req.params.nama}!` });\n});\n\napp.listen(3000);\n\n// request(method, path) menirukan permintaan HTTP ke app di atas.\n(async () => {\n  console.log(await request(\"GET\", \"/\"));\n  console.log(await request(\"GET\", \"/halo/Rani\"));\n  console.log(await request(\"GET\", \"/tidak-ada\"));\n})();" } },
      { label: "API CRUD", files: { code: "const express = require(\"express\");\nconst app = express();\napp.use(express.json());\n\nconst tugas = [{ id: 1, judul: \"Belajar Express\" }];\n\napp.get(\"/tugas\", (req, res) => res.json(tugas));\napp.post(\"/tugas\", (req, res) => {\n  if (!req.body.judul) return res.status(400).json({ error: \"judul wajib diisi\" });\n  const baru = { id: tugas.length + 1, judul: req.body.judul };\n  tugas.push(baru);\n  res.status(201).json(baru);\n});\napp.delete(\"/tugas/:id\", (req, res) => {\n  const i = tugas.findIndex((t) => t.id === Number(req.params.id));\n  if (i < 0) return res.sendStatus(404);\n  tugas.splice(i, 1);\n  res.sendStatus(204);\n});\n\napp.listen(3000);\n\n// request(method, path, body) menirukan permintaan HTTP.\n(async () => {\n  console.log(await request(\"POST\", \"/tugas\", { judul: \"Kerjakan PR\" }));\n  console.log(await request(\"POST\", \"/tugas\", {}));\n  console.log(await request(\"DELETE\", \"/tugas/1\"));\n  console.log(await request(\"GET\", \"/tugas\"));\n})();" } },
      { label: "Middleware", files: { code: "const express = require(\"express\");\nconst app = express();\n\n// Middleware: jalan sebelum setiap route.\napp.use((req, res, next) => {\n  console.log(`${req.method} ${req.path}`);\n  next();\n});\n\nconst wajibToken = (req, res, next) => {\n  if (req.headers.authorization !== \"Bearer rahasia\") return res.status(401).json({ error: \"token salah\" });\n  next();\n};\n\napp.get(\"/profil\", wajibToken, (req, res) => res.json({ nama: \"Rani\" }));\n\napp.listen(3000);\n\n(async () => {\n  console.log(await request(\"GET\", \"/profil\"));\n  console.log(await request(\"GET\", \"/profil\", undefined, { Authorization: \"Bearer rahasia\" }));\n})();" } },
    ],
  },
  {
    id: "mikrotik", label: "MikroTik", parts: ["code"], file: "konfigurasi.rsc", lang: "plain",
    examples: [
      { label: "Alamat IP", files: { code: "/system identity set name=Router-Sekolah\n/ip address add address=192.168.10.1/24 interface=ether2\n/ip address print" } },
      { label: "DHCP server", files: { code: "/ip address add address=192.168.10.1/24 interface=ether2\n/ip pool add name=pool-lab ranges=192.168.10.10-192.168.10.100\n/ip dhcp-server add name=dhcp-lab interface=ether2 address-pool=pool-lab\n/ip dhcp-server network add address=192.168.10.0/24 gateway=192.168.10.1 dns-server=8.8.8.8\n/ip dhcp-server print" } },
      { label: "Internet (NAT)", files: { code: "/ip dhcp-client add interface=ether1\n/ip address add address=192.168.10.1/24 interface=ether2\n/ip dns set servers=8.8.8.8,1.1.1.1 allow-remote-requests=yes\n/ip firewall nat add chain=srcnat out-interface=ether1 action=masquerade\n/ip firewall nat print" } },
      { label: "Rute statis", files: { code: "/ip address add address=10.0.12.1/30 interface=ether1\n/ip route add dst-address=192.168.3.0/24 gateway=10.0.12.2\n/ip route print" } },
    ],
  },
];
const LABEL: Record<Part, string> = { html: "index.html", css: "style.css", js: "script.js", code: "kode" };
const PART_LANG: Record<Part, EditorLanguage> = { html: "html", css: "css", js: "javascript", code: "javascript" };
const fileName = (cfg: ModeCfg, p: Part) => (p === "code" ? cfg.file : LABEL[p]);
// "web-files": the web draft is html/css/js again; "web-html" (one full file) is still read as the html part.
const key = (m: Mode) => `ruang-materi:playground:${m === "web" ? "web-files" : m}`;
const mod = (id: string) => MODES.find((m) => m.id === id);

function read(m: Mode): ExerciseFiles {
  const first = mod(m)!.examples[0].files;
  try {
    const saved = localStorage.getItem(key(m));
    if (saved) return JSON.parse(saved);
    const old = m === "web" && localStorage.getItem("ruang-materi:playground:web-html");
    return old ? { css: "", js: "", ...JSON.parse(old) } : first;
  } catch {
    return first;
  }
}

const panel = "flex min-h-0 flex-col overflow-hidden rounded-2xl border-2 border-noir bg-zinc-900";
const bar = "flex min-h-14 flex-wrap items-center gap-x-2 gap-y-1 border-b-2 border-noir bg-zinc-800 px-3 py-1.5";
const foot = "flex min-h-12 items-center gap-1 border-t-2 border-noir bg-zinc-800 px-2 text-xs text-zinc-400";
const ghost = "inline-flex min-h-9 min-w-9 items-center justify-center gap-1.5 rounded-full px-2.5 text-sm font-medium text-zinc-300 hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-accent";
const VIEW = "ruang-materi:playground:view";
const SIZE = { min: 12, max: 24, step: 2, base: 14 };
const LOADING: Partial<Record<Mode, string>> = { python: "Python", php: "PHP" };

// A free editor with no exercise attached. Drafts stay in this browser; a
// shared link carries one in the URL hash. Web results update while typing,
// the other modes run on demand.
export default function Playground() {
  const [mode, setMode] = useState<Mode>("web");
  const cfg = mod(mode)!;
  const [files, setFiles] = useState<ExerciseFiles>(cfg.examples[0].files);
  const [part, setPart] = useState<Part>(cfg.parts[0]);
  const [version, setVersion] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [out, setOut] = useState<RunResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState<string[]>([]);
  const [tabTitle, setTabTitle] = useState("");
  const [shared, setShared] = useState("");
  const [full, setFull] = useState(false);
  const [view, setView] = useState({ size: SIZE.base, wrap: true });
  const root = useRef<HTMLElement>(null);
  const preview = useRef<HTMLIFrameElement>(null);
  const { run } = useSandbox();

  useEffect(() => {
    // A shared link wins over the saved draft, but is only saved once edited.
    decodeShare(location.hash).then((s) => {
      try { setView((v) => ({ ...v, ...JSON.parse(localStorage.getItem(VIEW) ?? "{}") })); } catch {}
      const m = s && mod(s.mode);
      if (m) load(m.id, s.files);
      else setFiles(read("web"));
      setMounted(true);
    });
    const onFull = () => setFull(document.fullscreenElement === root.current);
    document.addEventListener("fullscreenchange", onFull);
    return () => document.removeEventListener("fullscreenchange", onFull);
  }, []);

  const go = useCallback(async () => {
    setBusy(true);
    const loading = LOADING[mode];
    if (loading) setOut({ logs: [`Menyiapkan ${loading} (sekali per kunjungan, beberapa detik)...`], results: [] });
    if (mode === "web") {
      const { files: parts, notes: n, title } = splitDocument(files.html ?? "", { "style.css": files.css ?? "", "script.js": files.js ?? "" });
      setNotes(n);
      setTabTitle(title);
      setOut(await run({ kind: "web", files: parts, setup: "", tests: [], previewEl: preview.current, early: true }));
    } else {
      setNotes([]);
      setOut(await run({ kind: mode, files, setup: "", tests: [] }));
    }
    setBusy(false);
  }, [mode, files, run]);

  // Web: show the page as soon as the editor is ready and after every pause in typing.
  useEffect(() => {
    if (mode !== "web" || !mounted) return;
    const t = setTimeout(go, 600);
    return () => clearTimeout(t);
  }, [mode, mounted, files, go]);

  function load(next: Mode, f: ExerciseFiles) {
    setMode(next);
    setPart(mod(next)!.parts[0]);
    setFiles(f);
    setVersion((v) => v + 1);
    setOut(null);
    setNotes([]);
    setTabTitle("");
    setShared("");
  }

  function save(f: ExerciseFiles) {
    try { localStorage.setItem(key(mode), JSON.stringify(f)); } catch {}
  }

  function edit(p: Part, v: string) {
    const next = { ...files, [p]: v };
    setFiles(next);
    save(next);
    setShared("");
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  }

  function reset() {
    try { localStorage.removeItem(key(mode)); } catch {}
    load(mode, cfg.examples[0].files);
  }

  function example(f: ExerciseFiles) {
    save(f);
    load(mode, f);
  }

  async function share() {
    const url = `${location.origin}${location.pathname}#kode=${await encodeShare(mode, files)}`;
    history.replaceState(null, "", url);
    try {
      await navigator.clipboard.writeText(url);
      setShared("Tautan disalin");
    } catch {
      setShared("Salin tautan dari bilah alamat");
    }
  }

  function look(next: Partial<typeof view>) {
    const v = { ...view, ...next };
    setView(v);
    try { localStorage.setItem(VIEW, JSON.stringify(v)); } catch {}
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(files[part] ?? "");
      setShared("Kode disalin");
    } catch {
      setShared("Gagal menyalin, blok kodenya lalu tekan Ctrl + C");
    }
  }

  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([files[part] ?? ""], { type: "text/plain" }));
    a.download = fileName(cfg, part);
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function toggleFull() {
    if (document.fullscreenElement) document.exitFullscreen();
    else root.current?.requestFullscreen().catch(() => {});
  }

  const tab = (on: boolean) => `min-h-9 shrink-0 rounded-full px-2 font-mono text-[13px] font-semibold sm:px-3 sm:text-sm focus-visible:outline-2 focus-visible:outline-accent ${on ? "bg-noir text-on-noir" : "text-zinc-300 hover:bg-zinc-700"}`;
  const height = full ? "min-h-0 flex-1" : "h-[24rem] lg:h-[clamp(28rem,calc(100dvh-23.5rem),52rem)]";

  return (
    <section ref={root} aria-label="Playground kode" className={`flex flex-col gap-4 ${full ? "h-dvh bg-zinc-950 p-4" : ""}`}>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div role="tablist" aria-label="Bahasa" className="grid grid-cols-3 gap-0.5 rounded-3xl border-2 border-noir bg-zinc-900 p-1 sm:flex sm:self-start sm:rounded-full">
          {MODES.map((m) => (
            <button key={m.id} type="button" role="tab" aria-selected={mode === m.id} onClick={() => load(m.id, read(m.id))} className={`min-h-10 rounded-full px-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-accent lg:px-5 ${mode === m.id ? "bg-noir text-on-noir" : "text-zinc-300 hover:bg-zinc-800"}`}>{m.label}</button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-zinc-400">
          Contoh
          {/* Value stays empty so picking the same example again reloads it. */}
          <select value="" onChange={(e) => example(cfg.examples[Number(e.target.value)].files)} className="min-h-11 min-w-0 flex-1 cursor-pointer rounded-full border-2 border-noir bg-zinc-900 pr-2 pl-4 text-sm font-semibold text-zinc-100 focus-visible:outline-2 focus-visible:outline-accent md:w-56 md:flex-none">
            <option value="" disabled>Pilih contoh kode</option>
            {cfg.examples.map((e, i) => <option key={e.label} value={i}>{e.label}</option>)}
          </select>
        </label>
      </div>

      <div className={`grid gap-4 lg:grid-cols-2 ${full ? "min-h-0 flex-1 grid-rows-2 lg:grid-rows-1" : ""}`}>
        <div className={panel} onKeyDownCapture={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); e.stopPropagation(); go(); } }}>
          <div className={bar}>
            {cfg.parts.length > 1 ? (
              <div role="tablist" aria-label="Berkas" className="flex max-w-full gap-1 overflow-x-auto [scrollbar-width:none]">
                {cfg.parts.map((p) => <button key={p} type="button" role="tab" aria-selected={part === p} onClick={() => setPart(p)} className={tab(part === p)}>{LABEL[p]}</button>)}
              </div>
            ) : <span className="px-1 font-mono text-sm font-semibold text-zinc-300">{cfg.file}</span>}
            <span className="ml-auto flex items-center">
              <button type="button" onClick={share} className={ghost} title="Salin tautan berisi kode ini" aria-label="Bagikan"><Share2 aria-hidden className="size-4" /></button>
              <button type="button" onClick={download} className={ghost} title={`Unduh ${fileName(cfg, part)}`} aria-label="Unduh"><Download aria-hidden className="size-4" /></button>
              <button type="button" onClick={reset} className={ghost} title="Kembalikan ke contoh pertama" aria-label="Reset"><RotateCcw aria-hidden className="size-4" /></button>
              <button type="button" onClick={toggleFull} className={ghost} title={full ? "Keluar layar penuh" : "Layar penuh"} aria-label={full ? "Keluar layar penuh" : "Layar penuh"} aria-pressed={full}>{full ? <Minimize2 aria-hidden className="size-4" /> : <Maximize2 aria-hidden className="size-4" />}</button>
              {mode !== "web" && <button type="button" onClick={go} disabled={busy} className={`${primaryButton} ml-1 min-h-9! px-4! text-sm`} title="Ctrl + Enter"><Play aria-hidden className="size-4" />{busy ? "Berjalan..." : "Jalankan"}</button>}
            </span>
          </div>
          <p aria-live="polite" className={shared ? "border-b-2 border-noir bg-tile-butter px-4 py-2 text-sm text-zinc-50" : "sr-only"}>{shared}</p>
          <div className={`${height} [&_.cm-editor]:h-full! [&_.cm-editor]:max-h-none! [&_.cm-editor]:min-h-0! [&_.cm-scroller]:overflow-auto [&_.code-editor]:h-full [&_.code-editor]:rounded-none`}>
            {mounted ? (
              <Suspense fallback={skeleton}>
                <CodeEditor key={`${mode}-${part}-${version}`} wrap={view.wrap} fontSize={view.size} value={files[part] ?? ""} onChange={(v) => edit(part, v)} language={part === "code" ? cfg.lang : PART_LANG[part]} label={`Editor ${fileName(cfg, part)}`} />
              </Suspense>
            ) : skeleton}
          </div>
          <div className={foot}>
            <span role="group" aria-label="Ukuran huruf" className="inline-flex items-center">
              <button type="button" onClick={() => look({ size: view.size - SIZE.step })} disabled={view.size <= SIZE.min} className={`${ghost} disabled:opacity-40`} title="Perkecil huruf" aria-label="Perkecil huruf"><AArrowDown aria-hidden className="size-4" /></button>
              <button type="button" onClick={() => look({ size: SIZE.base })} className={`${ghost} min-w-14! text-xs! tabular-nums`} title="Kembalikan ukuran huruf" aria-label={`Ukuran huruf ${view.size}, kembalikan ke ${SIZE.base}`}>{view.size}px</button>
              <button type="button" onClick={() => look({ size: view.size + SIZE.step })} disabled={view.size >= SIZE.max} className={`${ghost} disabled:opacity-40`} title="Perbesar huruf" aria-label="Perbesar huruf"><AArrowUp aria-hidden className="size-4" /></button>
            </span>
            <span aria-hidden className="mx-1 h-5 w-px bg-zinc-700" />
            <button type="button" onClick={() => look({ wrap: !view.wrap })} className={`${ghost} ${view.wrap ? "bg-zinc-700" : ""}`} title="Bungkus baris panjang" aria-label="Bungkus baris panjang" aria-pressed={view.wrap}><WrapText aria-hidden className="size-4" /></button>
            <button type="button" onClick={copy} className={`${ghost} ml-auto`} title="Salin kode"><Copy aria-hidden className="size-4" />Salin</button>
          </div>
        </div>

        <div className={panel}>
          <div className={bar}>
            {mode === "web" ? (
              <>
                <h2 className="sr-only">Hasil</h2>
                <div className="flex min-h-9 min-w-0 items-center gap-2 rounded-full bg-zinc-900 px-3.5 text-sm font-medium" title="Judul tab browser, dari tag <title>">
                  <Globe aria-hidden className="size-4 shrink-0 text-zinc-400" />
                  <span className={`truncate ${tabTitle ? "" : "text-zinc-500"}`}>{tabTitle || "Tanpa judul, tambahkan <title>"}</span>
                </div>
              </>
            ) : <h2 className="px-1 text-sm font-bold">{mode === "mikrotik" ? "Terminal" : "Keluaran"}</h2>}
          </div>
          {mode === "web" && notes.length > 0 && (
            <ul className="grid gap-1 border-b-2 border-noir bg-tile-butter px-4 py-3 text-sm text-zinc-50">
              {notes.map((n) => <li key={n}><span className="font-semibold">Catatan:</span> {n}</li>)}
            </ul>
          )}
          {mode === "web" ? (
            <iframe ref={preview} title="Hasil" sandbox="allow-scripts" className={`${height} w-full border-0 bg-white`} />
          ) : (
            <div aria-live="polite" style={{ fontSize: view.size }} className={`${height} overflow-auto [&_figure]:text-[length:inherit] [&_figure]:leading-[1.7] ${mode === "mikrotik" ? "bg-noir" : "bg-zinc-950 p-4"}`}>
              {out?.error && <p className={`rounded-xl bg-tile-pink px-4 py-3 text-sm ${mode === "mikrotik" ? "m-4" : "mb-3"}`}><span className="font-semibold">Error:</span> {out.error}</p>}
              {out && out.logs.length > 0 && (mode === "mikrotik" && !busy
                ? <MikrotikTerminal lines={out.logs.flatMap((l) => l.split("\n"))} />
                : <pre className={`${mode === "mikrotik" ? "p-4 text-on-noir" : ""}`}><code className="font-mono">{out.logs.join("\n")}</code></pre>)}
              {!out && <p className={`text-sm text-zinc-500 ${mode === "mikrotik" ? "p-4" : ""}`}>Tekan Jalankan, hasilnya muncul di sini.</p>}
              {out && !out.error && out.logs.length === 0 && <p className={`text-sm text-zinc-500 ${mode === "mikrotik" ? "p-4" : ""}`}>{mode === "mikrotik" ? "Perintah berjalan tanpa keluaran. Tambahkan perintah print, misalnya /ip address print." : <>Kode berjalan tanpa keluaran. Coba <code className="font-mono">{mode === "python" ? "print" : mode === "php" ? "echo" : "console.log"}</code>.</>}</p>}
            </div>
          )}
          {mode === "web" && out?.error && <p className="border-t-2 border-noir bg-tile-pink px-4 py-3 text-sm"><span className="font-semibold">Error:</span> {out.error}</p>}
          {mode === "web" && out && out.logs.length > 0 && <pre style={{ fontSize: view.size }} className="max-h-32 overflow-auto border-t-2 border-noir bg-zinc-950 px-4 py-3"><code className="font-mono">{out.logs.join("\n")}</code></pre>}
          <p className={`${foot} px-4!`}>{mode === "web" ? "Diperbarui otomatis saat kamu mengetik" : "Tekan Ctrl + Enter untuk menjalankan"}</p>
        </div>
      </div>
    </section>
  );
}
