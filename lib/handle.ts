// The public profile address (/u/<handle>), suggested from the display name.
export const HANDLE_RE = /^[a-z0-9-]{3,30}$/;

export function slugHandle(name: string) {
  const s = name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30).replace(/-+$/, "");
  return !s ? "" : s.length < 3 ? `${s}-id` : s;
}

// The handle itself first, then variations of it.
export const handleIdeas = (base: string, year = new Date().getFullYear()) =>
  ["", "-id", "-dev", "-belajar", `-${year}`, "-2", "-3", "-7"].map((end) => base.slice(0, 30 - end.length).replace(/-+$/, "") + end);
