// Transformator: Vs/Vp = Ns/Np, Is/Ip = Np/Ns (ideal), P = V·I, η = Pout/Pin.
export function trafo(vp: number, np: number, ns: number, r: number, eff = 1) {
  const vs = (vp * ns) / np;
  const is = vs / r;
  const pout = vs * is;
  const pin = pout / eff;
  const ip = pin / vp;
  const kind = ns > np ? "step-up" : ns < np ? "step-down" : "isolasi";
  return { vs, is, pout, pin, ip, loss: pin - pout, kind } as const;
}

// Tegangan sesaat dari nilai efektif (rms): v(t) = √2·Vrms·sin(2πft).
export const wave = (vrms: number, t: number, f = 50) => Math.SQRT2 * vrms * Math.sin(2 * Math.PI * f * t);

// Rugi daya kabel transmisi: P_rugi = I²R dengan I = P/V.
export const lineLoss = (p: number, v: number, rLine: number) => (p / v) ** 2 * rLine;
