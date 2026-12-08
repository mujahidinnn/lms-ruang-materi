export const SITE_NAME = "Ruang Materi";

export const SITE_URL =
  import.meta.env.NEXT_PUBLIC_SITE_URL ?? "https://ruang-materi.my.id";

// Voluntary tips while every class is free (Trakteer simple page).
export const TIP_URL = "https://trakteer.id/mujahidinnn/tip";

export const SITE_DESCRIPTION =
  "Belajar coding, AI, jaringan, dan digital marketing gratis dalam bahasa Indonesia: materi per bab, kuis, latihan di browser, ujian, proyek, dan sertifikat.";

// Shared Open Graph image: public/opengraph-image.png, rendered once from
// the former app/opengraph-image.tsx (next/og). src/layouts/Base.astro puts
// it on every page.
export const SITE_OG_IMAGE = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
};
