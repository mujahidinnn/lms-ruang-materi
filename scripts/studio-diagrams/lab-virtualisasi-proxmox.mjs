// Diagrams for Studio Proyek "lab-virtualisasi-proxmox", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/lab-virtualisasi-proxmox.mjs
import { mkdirSync, writeFileSync } from "node:fs";

const INK = "#0f100d", M1 = "#e3edc8", M3 = "#b5d36f", PINK = "#f4b6c2", GREY = "#eef0ea";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const frame = (title, height, body, defs = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 ${height}" width="1200" height="${height}" role="img" aria-labelledby="t" font-family="system-ui, 'Segoe UI', Roboto, sans-serif">
<title id="t">${esc(title)}</title>
<defs>${defs}</defs>
<rect width="1200" height="${height}" fill="#ffffff"/>
${body}
</svg>
`;
const text = (x, y, s, { size = 28, weight = 600, anchor = "start", fill = INK, mono = false } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}"${mono ? ' font-family="ui-monospace, Menlo, Consolas, monospace"' : ""}>${esc(s)}</text>`;
const box = (x, y, w, h, { fill = "#ffffff", r = 14, sw = 4, dash } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${INK}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
const line = (x1, y1, x2, y2, { sw = 4, dash } = {}) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="${sw}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
const AH = '<marker id="ah" markerWidth="14" markerHeight="14" refX="11" refY="7" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L14 7L0 14z" fill="#0f100d"/></marker>';
const arrow = (x1, y1, x2, y2, o = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="${o.sw ?? 4}" stroke-linecap="round"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""} marker-end="url(#ah)"/>`;
const S = (o = {}) => ({ size: 20, weight: 500, ...o });
const M = (o = {}) => ({ size: 17, weight: 600, mono: true, ...o });
const label = (x, y, s, size = 16) => `<rect x="${x - s.length * size * 0.31}" y="${y - size - 2}" width="${s.length * size * 0.62}" height="${size + 10}" fill="#ffffff"/>` + text(x, y, s, M({ size, anchor: "middle" }));

function anggaranRam() {
  const X = 60, K = 13; // 13 px per GiB
  const gib = (g) => `${String(g).replace(".", ",")} GiB`;
  let b = text(600, 54, "Anggaran RAM host 64 GiB untuk 30 VM siswa", { size: 31, weight: 800, anchor: "middle" });
  const bar = (y, judul, seg) => {
    let s = text(X, y - 14, judul, S({ size: 21, weight: 800 })), x = X;
    for (const [g, nama, fill] of seg) {
      const w = g * K;
      s += `<rect x="${x}" y="${y}" width="${w}" height="74" fill="${fill}" stroke="${INK}" stroke-width="3"/>`;
      s += text(x + w / 2, y + 32, nama, S({ size: w > 70 ? 17 : 15, weight: 700, anchor: "middle" })) + text(x + w / 2, y + 58, w > 70 ? gib(g) : String(g).replace(".", ","), M({ size: 15, anchor: "middle" }));
      x += w;
    }
    return s;
  };
  const catatan = (y, s) => `<rect x="${X - 4}" y="${y - 22}" width="${s.length * 9.6}" height="32" fill="#ffffff"/>` + text(X, y, s, S({ size: 18 }));
  const x64 = X + 64 * K, x80 = X + 51.2 * K;
  b += line(x64, 100, x64, 440, { sw: 5 }) + line(x80, 100, x80, 440, { sw: 3, dash: "10 8" });
  b += text(x64 + 8, 470, "64 GiB fisik", S({ size: 18, weight: 800 })) + text(x80 - 8, 470, "80% = 51,2 GiB", S({ size: 18, anchor: "end" }));
  b += bar(130, "Kalau semua VM memakai RAM maksimum (memory)", [[4, "host", GREY], [6.4, "ARC", "#ffffff"], [60, "30 VM siswa x 2 GiB", M3], [8, "guru", M1]]);
  b += `<rect x="${x64}" y="212" width="${14.4 * K}" height="14" fill="${PINK}" stroke="${INK}" stroke-width="3"/>`;
  b += text(x64 - 10, 226, "kurang 14,4 GiB", S({ size: 16, weight: 800, anchor: "end" }));
  b += catatan(262, "78,4 GiB: tidak muat. Tanpa ballooning, host masuk swap atau OOM killer mematikan VM.");
  b += bar(330, "Kalau balon dipompa sampai RAM minimum (balloon)", [[4, "host", GREY], [6.4, "ARC", "#ffffff"], [30, "30 VM siswa x 1 GiB", M3], [4, "guru", M1]]);
  b += catatan(440, "44,4 GiB: muat. Sisa RAM dibagi ke VM yang sibuk, sampai RAM host 80%.");
  b += box(X, 530, 1080, 92, { fill: M1, r: 14, sw: 3 });
  b += text(600, 566, "Aturan proyek ini: jumlah RAM minimum + host + ARC harus muat di RAM fisik,", S({ size: 19, weight: 700, anchor: "middle" }));
  b += text(600, 598, "dan cek-host.sh memberi PERINGATAN bila RAM host terpakai 80% atau lebih.", S({ size: 19, weight: 700, anchor: "middle" }));
  return frame("Anggaran RAM host 64 GiB. Bila 30 VM siswa memakai RAM maksimum 2 GiB, ditambah VM guru 8 GiB, host 4 GiB, dan ARC ZFS 6,4 GiB, totalnya 78,4 GiB dan tidak muat. Dengan ballooning, RAM minimum 1 GiB per siswa membuat totalnya 44,4 GiB dan muat di bawah target 80 persen yaitu 51,2 GiB", 650, b);
}

function tataLetakHost() {
  let b = text(600, 50, "pve-lab: satu kabel trunk, dua VLAN, dua tempat disk", { size: 30, weight: 800, anchor: "middle" });
  // switch + router
  b += box(330, 80, 540, 84, { fill: GREY, r: 14, sw: 3 });
  b += text(600, 114, "Switch lab (managed)", { size: 23, weight: 800, anchor: "middle" });
  b += text(600, 146, "port server: trunk tagged 30, 99", M({ anchor: "middle" }));
  b += box(920, 80, 240, 84, { fill: "#ffffff", r: 14, sw: 3 });
  b += text(1040, 114, "Router sekolah", S({ size: 20, weight: 800, anchor: "middle" })) + text(1040, 146, "DHCP VLAN 20, 30", M({ size: 15, anchor: "middle" }));
  b += line(870, 122, 920, 122, { sw: 3 });
  b += box(40, 80, 250, 84, { fill: "#ffffff", r: 14, sw: 3 });
  b += text(165, 114, "PC lab VLAN 20", S({ size: 20, weight: 800, anchor: "middle" })) + text(165, 146, "boleh ke :8006 saja", M({ size: 15, anchor: "middle" }));
  b += line(290, 122, 330, 122, { sw: 3 });
  // host
  b += box(40, 210, 1120, 790, { fill: "#ffffff", r: 20, sw: 4 });
  b += text(70, 248, "Host Proxmox VE 9.3", { size: 24, weight: 800 });
  b += box(520, 230, 160, 56, { fill: M1, r: 10, sw: 3 }) + text(600, 266, "nic0", M({ size: 20, anchor: "middle" }));
  b += line(600, 164, 600, 230, { sw: 5 }) + label(600, 205, "trunk", 15);
  b += line(600, 286, 600, 330, { sw: 4 });
  b += box(110, 330, 980, 70, { fill: INK, r: 12, sw: 3 });
  b += text(600, 362, "vmbr0  bridge-vlan-aware yes, bridge-vids 2-4094", { size: 20, weight: 700, anchor: "middle", fill: "#ffffff", mono: true });
  b += text(600, 388, "switch virtual: setiap port boleh diberi tag VLAN", { size: 16, weight: 500, anchor: "middle", fill: "#ffffff" });
  // vmbr0.99
  b += line(220, 400, 220, 450);
  b += box(80, 450, 290, 130, { fill: M1, r: 14, sw: 3 });
  b += text(225, 484, "vmbr0.99", M({ size: 20, anchor: "middle" }));
  b += text(225, 514, "10.99.0.10/24", M({ size: 17, anchor: "middle" }));
  b += text(225, 542, "web :8006, SSH :22", S({ size: 17, anchor: "middle" }));
  b += text(225, 566, "VLAN 99 manajemen", S({ size: 16, weight: 700, anchor: "middle" }));
  // VMs tag 30
  const vms = [["9000", "templat (mati)"], ["3001", "xtkj1-01-andi"], ["3002", "xtkj1-02-bunga"], ["...", "s.d. 3030"]];
  vms.forEach(([id, n], i) => {
    const x = 420 + i * 175;
    b += line(x + 75, 400, x + 75, 450, { sw: 3 });
    b += box(x, 450, 150, 130, { fill: i === 0 ? GREY : M3, r: 14, sw: 3, dash: i === 0 ? "8 6" : undefined });
    b += text(x + 75, 484, id === "..." ? "..." : `VM ${id}`, { size: 19, weight: 800, anchor: "middle" });
    b += text(x + 75, 512, n, S({ size: 14, anchor: "middle" }));
    b += text(x + 75, 548, "net0 tag=30", M({ size: 14, anchor: "middle" }));
  });
  b += text(745, 610, "VLAN 30: 10.30.0.0/24, IP dari DHCP router", S({ size: 17, weight: 700, anchor: "middle" }));
  b += text(745, 636, "VM siswa tidak bisa menjangkau 10.99.0.0/24 (ditolak router)", S({ size: 17, anchor: "middle" }));
  // storage
  b += line(70, 668, 1130, 668, { sw: 2, dash: "6 6" });
  b += text(70, 706, "Storage", { size: 22, weight: 800 });
  b += box(70, 724, 520, 250, { fill: M1, r: 16, sw: 3 });
  b += text(330, 758, "rpool: ZFS mirror", { size: 21, weight: 800, anchor: "middle" });
  b += box(100, 774, 210, 48, { fill: "#ffffff", r: 10, sw: 3 }) + text(205, 805, "NVMe 1 TB", S({ size: 17, weight: 700, anchor: "middle" }));
  b += box(350, 774, 210, 48, { fill: "#ffffff", r: 10, sw: 3 }) + text(455, 805, "NVMe 1 TB", S({ size: 17, weight: 700, anchor: "middle" }));
  b += text(330, 805, "=", { size: 22, weight: 800, anchor: "middle" });
  b += text(100, 856, "local: ISO, snippets", M({ size: 16 }));
  b += text(100, 886, "local-zfs: disk VM", M({ size: 16 }));
  b += text(100, 914, "base-9000-disk-0 <- vm-3001-disk-0 ...", M({ size: 15 }));
  b += text(100, 952, "ARC ZFS: 10% RAM, maks 16 GiB", S({ size: 16, weight: 700 }));
  b += box(620, 724, 240, 250, { fill: "#ffffff", r: 16, sw: 3 });
  b += text(740, 758, "HDD 4 TB", { size: 21, weight: 800, anchor: "middle" });
  b += text(740, 796, "cadangan", M({ size: 18, anchor: "middle" }));
  b += text(740, 826, "dir, konten backup", S({ size: 16, anchor: "middle" }));
  b += text(740, 870, "Sabtu 13.00", S({ size: 17, weight: 700, anchor: "middle" }));
  b += text(740, 896, "salinan 2", S({ size: 16, anchor: "middle" }));
  b += text(740, 922, "(media lain)", S({ size: 16, anchor: "middle" }));
  b += box(890, 724, 240, 250, { fill: "#ffffff", r: 16, sw: 3, dash: "10 8" });
  b += text(1010, 758, "NAS gedung TU", { size: 21, weight: 800, anchor: "middle" });
  b += text(1010, 796, "nas-tu", M({ size: 18, anchor: "middle" }));
  b += text(1010, 826, "NFS 10.99.0.20", S({ size: 16, anchor: "middle" }));
  b += text(1010, 870, "Sabtu 15.00", S({ size: 17, weight: 700, anchor: "middle" }));
  b += text(1010, 896, "salinan 3", S({ size: 16, anchor: "middle" }));
  b += text(1010, 922, "(gedung lain)", S({ size: 16, anchor: "middle" }));
  return frame("Tata letak host pve-lab. Switch mengirim trunk VLAN 30 dan 99 ke nic0. vmbr0 adalah bridge VLAN-aware. IP manajemen 10.99.0.10 ada di vmbr0.99 untuk web 8006 dan SSH. Template 9000 dan VM siswa 3001 sampai 3030 tersambung ke vmbr0 dengan tag 30. Disk VM di rpool ZFS mirror dua NVMe sebagai local-zfs, backup ke HDD cadangan dan ke NAS gedung TU lewat NFS", 1030, b, AH);
}

function modelIzin() {
  let b = text(600, 50, "Satu template, satu pool, satu akun per siswa", { size: 30, weight: 800, anchor: "middle" });
  b += box(420, 80, 360, 96, { fill: GREY, r: 16, sw: 3 });
  b += text(600, 116, "VM 9000 tpl-debian13", { size: 22, weight: 800, anchor: "middle" });
  b += text(600, 148, "template, cloud-init", M({ size: 16, anchor: "middle" }));
  b += box(860, 80, 300, 96, { fill: "#ffffff", r: 16, sw: 3 });
  b += text(1010, 114, "ACL /vms", M({ size: 18, anchor: "middle" }));
  b += text(1010, 146, "guru-tkj: PVEAuditor", M({ size: 16, anchor: "middle" }));
  const pools = [["xtkj1-01", "3001", "xtkj1-01-andi"], ["xtkj1-02", "3002", "xtkj1-02-bunga"], ["xtkj1-30", "3030", "xtkj1-30-cahya"]];
  pools.forEach(([p, id, n], i) => {
    const x = 50 + i * 385, w = 330;
    b += arrow(600, 176, x + w / 2, 262, { sw: 3 });
    b += box(x, 262, w, 330, { fill: M1, r: 18, sw: 3 });
    b += text(x + w / 2, 298, `pool ${p}`, M({ size: 19, anchor: "middle" }));
    b += box(x + 30, 316, w - 60, 92, { fill: M3, r: 12, sw: 3 });
    b += text(x + w / 2, 350, `VM ${id}`, { size: 21, weight: 800, anchor: "middle" });
    b += text(x + w / 2, 380, n, M({ size: 15, anchor: "middle" }));
    b += text(x + 24, 446, "ACL /pool/" + p, M({ size: 15 }));
    b += text(x + 24, 480, `${p}@pve`, M({ size: 15 }));
    b += text(x + w - 24, 480, "SiswaLab", M({ size: 15, anchor: "end" }));
    b += text(x + 24, 512, "guru-tkj", M({ size: 15 }));
    b += text(x + w - 24, 512, "PVEVMAdmin", M({ size: 15, anchor: "end" }));
    b += text(x + w / 2, 560, "dibuat buat-lab.sh", S({ size: 15, anchor: "middle" }));
  });
  b += label(600, 228, "qm clone --pool (linked clone)", 15);
  b += text(820, 430, "...", { size: 34, weight: 800, anchor: "middle" });
  // privileges table
  b += box(50, 630, 1100, 200, { fill: "#ffffff", r: 16, sw: 3 });
  b += text(80, 668, "Peran SiswaLab", { size: 22, weight: 800 });
  b += text(80, 704, "BOLEH", S({ size: 18, weight: 800 }));
  b += text(200, 704, "VM.Audit  VM.Console  VM.PowerMgmt  VM.Snapshot  VM.Snapshot.Rollback", M({ size: 16 }));
  b += text(80, 744, "TIDAK", S({ size: 18, weight: 800 }));
  b += text(200, 744, "ubah CPU/RAM/disk/jaringan, hapus VM, clone, backup, lihat VM lain", S({ size: 17 }));
  b += text(80, 794, "Hak di /pool/<pool> diwariskan ke semua VM anggota pool (propagate = 1).", S({ size: 17, weight: 700 }));
  b += box(50, 860, 1100, 64, { fill: PINK, r: 14, sw: 3 });
  b += text(600, 900, "xtkj1-01@pve login: yang tampil hanya VM 3001. VM 3002 tidak terlihat sama sekali.", S({ size: 19, weight: 700, anchor: "middle" }));
  return frame("Model izin lab: template VM 9000 di-clone menjadi VM 3001 sampai 3030. Setiap VM masuk pool sendiri, misalnya xtkj1-01. ACL di /pool/xtkj1-01 memberi akun xtkj1-01@pve peran SiswaLab dan grup guru-tkj peran PVEVMAdmin. Grup guru juga mendapat PVEAuditor di /vms. SiswaLab hanya boleh melihat, membuka konsol, menyalakan, mematikan, dan snapshot", 950, b, AH);
}

mkdirSync("public/studio/lab-virtualisasi-proxmox", { recursive: true });
for (const [name, draw] of Object.entries({ "anggaran-ram": anggaranRam, "tata-letak-host": tataLetakHost, "model-izin": modelIzin })) {
  writeFileSync(`public/studio/lab-virtualisasi-proxmox/${name}.svg`, draw());
}
