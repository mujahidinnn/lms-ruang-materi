// Particle and frame effects, bought on their own and worn with any avatar. Stored as a
// suffix on the avatar value: "peep-3~e-5". Append only: positions are saved.
export const EFFECTS = [
  { name: "Bintang", glyph: "⭐", motion: "twinkle", ring: "#f5c945", price: 60 },
  { name: "Hati", glyph: "💖", motion: "float", ring: "#f7a8c9", price: 60 },
  { name: "Daun", glyph: "🍃", motion: "fall", ring: "#96bb45", price: 80 },
  { name: "Gelembung", glyph: "🫧", motion: "rise", ring: "#c9dcff", price: 80 },
  { name: "Musik", glyph: "🎵", motion: "dance", ring: "#bfa8ff", price: 100 },
  { name: "Sakura", glyph: "🌸", motion: "fall", ring: "#f7c9de", price: 100 },
  { name: "Salju", glyph: "❄️", motion: "snow", ring: "#dff1ff", price: 150 },
  { name: "Konfeti", glyph: "🎉", motion: "burst", ring: "#ffd166", price: 150 },
  { name: "Petir", glyph: "⚡", motion: "flash", ring: "#7cc4ff", price: 200 },
  { name: "Permata", glyph: "💎", motion: "glint", ring: "#8ee6e0", price: 200 },
  { name: "Api", glyph: "🔥", motion: "fire", ring: "#ff7a3d", price: 300 },
  { name: "Galaksi", glyph: "🪐", motion: "orbit", ring: "#7b5cff", price: 300 },
  // Shaped frames (lib/avatar-frames.ts): no glyph.
  { name: "Pelampung", glyph: "", motion: "pelampung", ring: "#bfe3ff", price: 120 },
  { name: "Roda", glyph: "", motion: "roda", ring: "#9a9c92", price: 150 },
  { name: "Jaring", glyph: "", motion: "jaring", ring: "#5b6070", price: 200 },
  { name: "Gerigi", glyph: "", motion: "gerigi", ring: "#c9ccd1", price: 200 },
  { name: "Kompas", glyph: "", motion: "kompas", ring: "#5fb7a8", price: 250 },
  { name: "Kemudi", glyph: "", motion: "kemudi", ring: "#7a4a24", price: 300 },
] as const;

// The avatar itself and the effect worn with it (null for none).
export const splitFx = (v?: string | null): [base: string, fx: number | null] => {
  const m = v?.match(/~e-(1[0-7]|[0-9])$/);
  return m ? [v!.slice(0, m.index), Number(m[1])] : [v ?? "", null];
};
export const withFx = (base: string, fx: number | null) => (fx === null ? base : `${base}~e-${fx}`);

// Where each particle sits on the rim (0deg is the top). Fire burns from the
// bottom up both sides; the others are spread evenly.
export const particleAngles = (motion: string) => (motion === "fire" ? [180, 143, -143, 108, -108, 74, -74] : [0, 72, 144, 216, 288]);

// What to draw: "google" (or nothing chosen, on the learner's own screens)
// becomes the Google photo, keeping the effect.
export const shownAvatar = (saved: string | null | undefined, photo: string | null) => {
  const [base, fx] = splitFx(saved);
  const real = base === "google" || (!base && photo) ? photo : base;
  return real === null ? null : withFx(real, fx);
};
