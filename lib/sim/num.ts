// Angka berkoma desimal Indonesia.
export const n = (x: number, d = 2) => {
  const s = x.toFixed(d);
  return (Number(s) === 0 ? (0).toFixed(d) : s).replace(".", ",");
};
