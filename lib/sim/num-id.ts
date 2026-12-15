// Angka berkoma Indonesia: num(9.8, 1) -> "9,8".
export const num = (x: number, d = 1) => (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d).replace(".", ",");
