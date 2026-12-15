// Siklus Carnot gas ideal: A→B isotermal (Th), B→C adiabatik, C→D isotermal (Tc), D→A adiabatik.
export const R = 8.314; // J/(mol·K)
export const GAMMA = { mono: 5 / 3, di: 7 / 5 } as const;
export const VA = 0.002; // m³ (2 L)
export const VB = 0.004; // m³ (4 L)

export function cycle(th: number, tc: number, gamma: number, n = 1) {
  const k = (th / tc) ** (1 / (gamma - 1)); // T·V^(γ-1) konstan
  const vc = VB * k, vd = VA * k;
  const ln = Math.log(VB / VA); // = ln(Vc/Vd)
  const qh = n * R * th * ln, qc = n * R * tc * ln;
  return { th, tc, gamma, n, vc, vd, qh, qc, w: qh - qc, eta: 1 - tc / th };
}
export type Cycle = ReturnType<typeof cycle>;

// Keadaan pada posisi s ∈ [0,4): bagian ke-floor(s), pecahan f (volume berjarak log merata).
export function stateAt(c: Cycle, s: number) {
  const leg = Math.floor(((s % 4) + 4) % 4);
  const f = (((s % 4) + 4) % 4) - leg;
  const g1 = c.gamma - 1;
  const seg = [[VA, VB], [VB, c.vc], [c.vc, c.vd], [c.vd, VA]][leg];
  const v = seg[0] * (seg[1] / seg[0]) ** f;
  const t = leg === 0 ? c.th : leg === 2 ? c.tc : leg === 1 ? c.th * (VB / v) ** g1 : c.tc * (c.vd / v) ** g1;
  return { leg, v, t, p: (c.n * R * t) / v };
}

export function path(c: Cycle, perLeg = 60) {
  const pts: { v: number; p: number }[] = [];
  for (let i = 0; i < 4 * perLeg; i++) pts.push(stateAt(c, i / perLeg));
  pts.push(stateAt(c, 0));
  return pts;
}

// Luas siklus ∮P dV (trapesium) = kerja bersih.
export function area(c: Cycle, perLeg = 400) {
  const pts = path(c, perLeg);
  let a = 0;
  for (let i = 1; i < pts.length; i++) a += 0.5 * (pts[i].p + pts[i - 1].p) * (pts[i].v - pts[i - 1].v);
  return a;
}
