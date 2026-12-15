import { unsurSimbol } from "./kimia-data";

export type Posisi = { sudut: number; gaya: "p" | "w" | "d" }; // sudut gambar (derajat, 0 = timur, berlawanan jarum jam)
export type Geometri = {
  domain: number; ligan: number; bebas: number; axe: string;
  bentukDomain: string; bentuk: string; sudut: string; simetris: boolean;
  gambarLigan: Posisi[]; gambarBebas: Posisi[]; busur: [number, number]; // indeks dua ligan yang diberi busur sudut
};

const p = (sudut: number, gaya: "p" | "w" | "d" = "p"): Posisi => ({ sudut, gaya });
type Baris = Omit<Geometri, "domain" | "ligan" | "bebas" | "axe">;
// Kunci: "domain,PEB".
const TABEL: Record<string, Baris> = {
  "1,0": { bentukDomain: "Linear", bentuk: "Linear", sudut: "tidak ada sudut (diatomik)", simetris: false, gambarLigan: [p(0)], gambarBebas: [], busur: [0, 0] },
  "2,0": { bentukDomain: "Linear", bentuk: "Linear", sudut: "180°", simetris: true, gambarLigan: [p(180), p(0)], gambarBebas: [], busur: [0, 1] },
  "3,0": { bentukDomain: "Segitiga planar", bentuk: "Segitiga planar", sudut: "120°", simetris: true, gambarLigan: [p(90), p(210), p(330)], gambarBebas: [], busur: [1, 2] },
  "3,1": { bentukDomain: "Segitiga planar", bentuk: "Bengkok", sudut: "sedikit di bawah 120°", simetris: false, gambarLigan: [p(210), p(330)], gambarBebas: [p(90)], busur: [0, 1] },
  "4,0": { bentukDomain: "Tetrahedral", bentuk: "Tetrahedral", sudut: "109,5°", simetris: true, gambarLigan: [p(145), p(35), p(305, "w"), p(235, "d")], gambarBebas: [], busur: [0, 1] },
  "4,1": { bentukDomain: "Tetrahedral", bentuk: "Piramida segitiga", sudut: "107°", simetris: false, gambarLigan: [p(205), p(275, "w"), p(340, "d")], gambarBebas: [p(90)], busur: [0, 1] },
  "4,2": { bentukDomain: "Tetrahedral", bentuk: "Bengkok", sudut: "104,5°", simetris: false, gambarLigan: [p(215), p(325)], gambarBebas: [p(60), p(120)], busur: [0, 1] },
  "5,0": { bentukDomain: "Bipiramida segitiga", bentuk: "Bipiramida segitiga", sudut: "90° dan 120°", simetris: true, gambarLigan: [p(90), p(270), p(180), p(330, "w"), p(30, "d")], gambarBebas: [], busur: [2, 3] },
  "5,1": { bentukDomain: "Bipiramida segitiga", bentuk: "Jungkat-jungkit (see-saw)", sudut: "sekitar 90° dan 120° (sedikit lebih kecil)", simetris: false, gambarLigan: [p(90), p(270), p(180), p(330, "w")], gambarBebas: [p(30, "d")], busur: [0, 2] },
  "5,2": { bentukDomain: "Bipiramida segitiga", bentuk: "Bentuk T", sudut: "sekitar 90° (sedikit lebih kecil)", simetris: false, gambarLigan: [p(90), p(270), p(180)], gambarBebas: [p(335, "w"), p(25, "d")], busur: [0, 2] },
  "5,3": { bentukDomain: "Bipiramida segitiga", bentuk: "Linear", sudut: "180°", simetris: true, gambarLigan: [p(90), p(270)], gambarBebas: [p(180), p(330, "w"), p(30, "d")], busur: [0, 1] },
  "6,0": { bentukDomain: "Oktahedral", bentuk: "Oktahedral", sudut: "90°", simetris: true, gambarLigan: [p(90), p(270), p(180), p(0), p(320, "w"), p(140, "d")], gambarBebas: [], busur: [0, 2] },
  "6,1": { bentukDomain: "Oktahedral", bentuk: "Piramida segiempat", sudut: "sekitar 90° (sedikit lebih kecil)", simetris: false, gambarLigan: [p(90), p(180), p(0), p(320, "w"), p(140, "d")], gambarBebas: [p(270)], busur: [0, 1] },
  "6,2": { bentukDomain: "Oktahedral", bentuk: "Segiempat planar", sudut: "90°", simetris: true, gambarLigan: [p(180), p(0), p(90), p(270)], gambarBebas: [p(320, "w"), p(140, "d")], busur: [0, 2] },
};

// Dari jumlah ligan (atom terikat pada atom pusat) dan pasangan elektron bebas pusat -> geometri VSEPR.
export function geometri(ligan: number, bebas: number): Geometri {
  const b = TABEL[`${ligan + bebas},${bebas}`];
  if (!b) throw new Error(`Kombinasi VSEPR tidak didukung: ${ligan} ligan, ${bebas} PEB`);
  return { ...b, domain: ligan + bebas, ligan, bebas, axe: `AX${ligan > 1 ? ligan : ""}${bebas ? `E${bebas > 1 ? bebas : ""}` : ""}` };
}

export const ELEKTRON_VALENSI: Record<string, number> = { H: 1, Be: 2, B: 3, C: 4, N: 5, O: 6, F: 7, P: 5, S: 6, Cl: 7, Xe: 8 };
export type Ligan = { s: string; orde: 1 | 2 | 3 };
export type Molekul = { id: string; rumus: string; nama: string; pusat: string; ligan: Ligan[] };

const L = (s: string, orde: 1 | 2 | 3, n: number): Ligan[] => Array.from({ length: n }, () => ({ s, orde }));
const M = (id: string, rumus: string, nama: string, pusat: string, ...ligan: Ligan[][]): Molekul => ({ id, rumus, nama, pusat, ligan: ligan.flat() });
export const MOLEKUL: Molekul[] = [
  M("h2o", "H2O", "Air", "O", L("H", 1, 2)),
  M("co2", "CO2", "Karbon dioksida", "C", L("O", 2, 2)),
  M("nh3", "NH3", "Amonia", "N", L("H", 1, 3)),
  M("ch4", "CH4", "Metana", "C", L("H", 1, 4)),
  M("bf3", "BF3", "Boron trifluorida", "B", L("F", 1, 3)),
  M("so2", "SO2", "Belerang dioksida", "S", L("O", 2, 2)),
  M("hcn", "HCN", "Hidrogen sianida", "C", L("H", 1, 1), L("N", 3, 1)),
  M("sf4", "SF4", "Belerang tetrafluorida", "S", L("F", 1, 4)),
  M("clf3", "ClF3", "Klorin trifluorida", "Cl", L("F", 1, 3)),
  M("xef2", "XeF2", "Xenon difluorida", "Xe", L("F", 1, 2)),
  M("pcl5", "PCl5", "Fosforus pentaklorida", "P", L("Cl", 1, 5)),
  M("sf6", "SF6", "Belerang heksafluorida", "S", L("F", 1, 6)),
  M("xef4", "XeF4", "Xenon tetrafluorida", "Xe", L("F", 1, 4)),
  M("becl2", "BeCl2", "Berilium diklorida", "Be", L("Cl", 1, 2)),
];

// Pasangan bebas atom pusat = (elektron valensi - jumlah elektron ikatan milik pusat) / 2.
export const bebasPusat = (m: Molekul) => (ELEKTRON_VALENSI[m.pusat] - m.ligan.reduce((a, l) => a + l.orde, 0)) / 2;
// Pasangan bebas ligan terminal (aturan oktet; H tidak punya).
export const bebasLigan = (l: Ligan) => (l.s === "H" ? 0 : 4 - l.orde);

const en = (s: string) => unsurSimbol(s)!.en!;
export const dipolIkatan = (m: Molekul, i: number) => en(m.ligan[i].s) - en(m.pusat); // + = elektron tertarik ke ligan
export const ADA_DIPOL = 0.4;

export type Analisis = { molekul: Molekul; geo: Geometri; polar: boolean; dipol: { x: number; y: number } | null };
export function analisis(m: Molekul): Analisis {
  const bebas = bebasPusat(m);
  const geo = geometri(m.ligan.length, bebas);
  const sama = m.ligan.every((l) => l.s === m.ligan[0].s);
  const polar = !(geo.simetris && sama) && m.ligan.some((_, i) => Math.abs(dipolIkatan(m, i)) >= ADA_DIPOL);
  return { molekul: m, geo, polar, dipol: polar ? arahDipol(m, geo) : null };
}

const vek = (sudut: number) => ({ x: Math.cos((sudut * Math.PI) / 180), y: Math.sin((sudut * Math.PI) / 180) });
// Arah dipol total pada gambar (y ke atas). Dengan PEB: berlawanan arah PEB bila ligan lebih elektronegatif.
function arahDipol(m: Molekul, g: Geometri) {
  let x = 0, y = 0;
  if (g.bebas > 0) {
    for (const b of g.gambarBebas) { const v = vek(b.sudut); x += v.x; y += v.y; }
    const s = m.ligan.reduce((a, _, i) => a + dipolIkatan(m, i), 0) >= 0 ? -1 : 1;
    x *= s; y *= s;
  } else {
    m.ligan.forEach((_, i) => { const v = vek(g.gambarLigan[i].sudut), d = dipolIkatan(m, i); x += d * v.x; y += d * v.y; });
  }
  const n = Math.hypot(x, y);
  return n < 1e-6 ? null : { x: x / n, y: y / n };
}

export const subskrip = (s: string) => s.replace(/\d/g, (c) => "₀₁₂₃₄₅₆₇₈₉"[+c]);
