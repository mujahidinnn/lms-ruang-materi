// Angka berkoma desimal Indonesia, minus tipografis, tanpa "-0".
export const num = (x: number, d = 2) => {
  const s = x.toFixed(d);
  return (Number(s) === 0 ? (0).toFixed(d) : s).replace(".", ",").replace("-", "−");
};
export const rad = (d: number) => (d * Math.PI) / 180;
export const deg = (r: number) => (r * 180) / Math.PI;
