// Data 118 unsur. Ar: IUPAC (nilai ringkas/konvensional; unsur tanpa isotop stabil memakai
// nomor massa isotop paling umum/stabil). Elektronegativitas Pauling: PubChem Periodic Table.
export type Kategori = "alkali" | "alkali-tanah" | "transisi" | "logam-lain" | "metaloid" | "nonlogam" | "halogen" | "gas-mulia" | "lantanida" | "aktinida";
export type Wujud = "padat" | "cair" | "gas" | "belum-pasti";
export type Unsur = { z: number; simbol: string; nama: string; ar: number; golongan: number | null; periode: number; blok: "s" | "p" | "d" | "f"; kategori: Kategori; en: number | null; wujud: Wujud };

export const KATEGORI: { id: Kategori; label: string }[] = [
  { id: "alkali", label: "Logam alkali" }, { id: "alkali-tanah", label: "Alkali tanah" }, { id: "transisi", label: "Logam transisi" },
  { id: "logam-lain", label: "Logam lain" }, { id: "metaloid", label: "Metaloid" }, { id: "nonlogam", label: "Nonlogam" },
  { id: "halogen", label: "Halogen" }, { id: "gas-mulia", label: "Gas mulia" }, { id: "lantanida", label: "Lantanida" }, { id: "aktinida", label: "Aktinida" },
];
export const WUJUD_LABEL: Record<Wujud, string> = { padat: "Padat", cair: "Cair", gas: "Gas", "belum-pasti": "Belum diketahui pasti" };

// lambang|nama|Ar|EN (kosong = tidak ada)
const RAW = `H|Hidrogen|1.008|2.20
He|Helium|4.0026|
Li|Litium|6.94|0.98
Be|Berilium|9.0122|1.57
B|Boron|10.81|2.04
C|Karbon|12.011|2.55
N|Nitrogen|14.007|3.04
O|Oksigen|15.999|3.44
F|Fluorin|18.998|3.98
Ne|Neon|20.180|
Na|Natrium|22.990|0.93
Mg|Magnesium|24.305|1.31
Al|Aluminium|26.982|1.61
Si|Silikon|28.085|1.90
P|Fosforus|30.974|2.19
S|Belerang|32.06|2.58
Cl|Klorin|35.45|3.16
Ar|Argon|39.95|
K|Kalium|39.098|0.82
Ca|Kalsium|40.078|1.00
Sc|Skandium|44.956|1.36
Ti|Titanium|47.867|1.54
V|Vanadium|50.942|1.63
Cr|Kromium|51.996|1.66
Mn|Mangan|54.938|1.55
Fe|Besi|55.845|1.83
Co|Kobalt|58.933|1.88
Ni|Nikel|58.693|1.91
Cu|Tembaga|63.546|1.90
Zn|Seng|65.38|1.65
Ga|Galium|69.723|1.81
Ge|Germanium|72.630|2.01
As|Arsen|74.922|2.18
Se|Selenium|78.971|2.55
Br|Bromin|79.904|2.96
Kr|Kripton|83.798|3.00
Rb|Rubidium|85.468|0.82
Sr|Stronsium|87.62|0.95
Y|Itrium|88.906|1.22
Zr|Zirkonium|91.224|1.33
Nb|Niobium|92.906|1.6
Mo|Molibdenum|95.95|2.16
Tc|Teknesium|98|1.9
Ru|Rutenium|101.07|2.2
Rh|Rodium|102.91|2.28
Pd|Paladium|106.42|2.20
Ag|Perak|107.87|1.93
Cd|Kadmium|112.41|1.69
In|Indium|114.82|1.78
Sn|Timah|118.71|1.96
Sb|Antimon|121.76|2.05
Te|Telurium|127.60|2.1
I|Iodin|126.90|2.66
Xe|Xenon|131.29|2.6
Cs|Sesium|132.91|0.79
Ba|Barium|137.33|0.89
La|Lantanum|138.91|1.10
Ce|Serium|140.12|1.12
Pr|Praseodimium|140.91|1.13
Nd|Neodimium|144.24|1.14
Pm|Prometium|145|
Sm|Samarium|150.36|1.17
Eu|Europium|151.96|
Gd|Gadolinium|157.25|1.20
Tb|Terbium|158.93|
Dy|Disprosium|162.50|1.22
Ho|Holmium|164.93|1.23
Er|Erbium|167.26|1.24
Tm|Tulium|168.93|1.25
Yb|Iterbium|173.05|
Lu|Lutesium|174.97|1.27
Hf|Hafnium|178.49|1.3
Ta|Tantalum|180.95|1.5
W|Wolfram|183.84|2.36
Re|Renium|186.21|1.9
Os|Osmium|190.23|2.2
Ir|Iridium|192.22|2.2
Pt|Platina|195.08|2.28
Au|Emas|196.97|2.54
Hg|Raksa|200.59|2.00
Tl|Talium|204.38|1.62
Pb|Timbal|207.2|2.33
Bi|Bismut|208.98|2.02
Po|Polonium|209|2.0
At|Astatin|210|2.2
Rn|Radon|222|
Fr|Fransium|223|0.7
Ra|Radium|226|0.9
Ac|Aktinium|227|1.1
Th|Torium|232.04|1.3
Pa|Protaktinium|231.04|1.5
U|Uranium|238.03|1.38
Np|Neptunium|237|1.36
Pu|Plutonium|244|1.28
Am|Amerisium|243|1.3
Cm|Kurium|247|1.3
Bk|Berkelium|247|1.3
Cf|Kalifornium|251|1.3
Es|Einsteinium|252|1.3
Fm|Fermium|257|1.3
Md|Mendelevium|258|1.3
No|Nobelium|259|1.3
Lr|Lawrensium|266|
Rf|Rutherfordium|267|
Db|Dubnium|268|
Sg|Seaborgium|269|
Bh|Bohrium|270|
Hs|Hasium|277|
Mt|Meitnerium|278|
Ds|Darmstadtium|281|
Rg|Roentgenium|282|
Cn|Kopernisium|285|
Nh|Nihonium|286|
Fl|Flerovium|289|
Mc|Moskovium|290|
Lv|Livermorium|293|
Ts|Tenesin|294|
Og|Oganeson|294|`;

const SET = (s: string) => new Set(s.split(" ").map(Number));
const KAT: [Kategori, Set<number>][] = [
  ["alkali", SET("3 11 19 37 55 87")], ["alkali-tanah", SET("4 12 20 38 56 88")], ["halogen", SET("9 17 35 53 85 117")],
  ["gas-mulia", SET("2 10 18 36 54 86 118")], ["metaloid", SET("5 14 32 33 51 52 84")], ["nonlogam", SET("1 6 7 8 15 16 34")],
  ["logam-lain", SET("13 31 49 50 81 82 83 113 114 115 116")],
];
const GAS = SET("1 2 7 8 9 10 17 18 36 54 86");
const PERIODE_AKHIR = [2, 10, 18, 36, 54, 86, 118];

function kategoriDari(z: number): Kategori {
  if (z >= 57 && z <= 71) return "lantanida";
  if (z >= 89 && z <= 103) return "aktinida";
  return KAT.find(([, s]) => s.has(z))?.[0] ?? "transisi";
}

export function periodeDari(z: number) { return PERIODE_AKHIR.findIndex((a) => z <= a) + 1; }

// Golongan IUPAC 1-18; lantanida/aktinida (57-71, 89-103) = null.
export function golonganDari(z: number): number | null {
  if (z === 1) return 1;
  if (z === 2) return 18;
  if ((z >= 57 && z <= 71) || (z >= 89 && z <= 103)) return null;
  const p = periodeDari(z);
  const mulai = PERIODE_AKHIR[p - 2];
  let k = z - mulai; // 1..
  if (p <= 3) return k <= 2 ? k : k + 10;
  if (p >= 6) { if (z >= 72 && z <= 86) k = z - 72 + 4; else if (z >= 104) k = z - 104 + 4; }
  return k;
}

function blokDari(z: number, g: number | null): Unsur["blok"] {
  if (g === null) return "f";
  return g <= 2 ? "s" : g <= 12 ? "d" : g === 18 && z === 2 ? "s" : "p";
}

export const UNSUR: Unsur[] = RAW.split("\n").map((baris, i) => {
  const [simbol, nama, ar, en] = baris.split("|");
  const z = i + 1, golongan = golonganDari(z);
  return {
    z, simbol, nama, ar: +ar, golongan, periode: periodeDari(z), blok: blokDari(z, golongan), kategori: kategoriDari(z),
    en: en ? +en : null, wujud: GAS.has(z) ? "gas" : z === 35 || z === 80 ? "cair" : z >= 110 ? "belum-pasti" : "padat",
  };
});

const BY_SIMBOL = new Map(UNSUR.map((u) => [u.simbol, u]));
export const unsurZ = (z: number) => UNSUR[z - 1];
export const unsurSimbol = (s: string) => BY_SIMBOL.get(s);
export const arDari = (s: string) => {
  const u = BY_SIMBOL.get(s);
  if (!u) throw new Error(`Unsur tidak dikenal: ${s}`);
  return u.ar;
};
