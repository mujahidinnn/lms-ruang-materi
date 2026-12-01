// Hand-written service worker. Caches an allowlist only; everything else
// goes straight to the network. Bump VERSION on every change to this file.
const VERSION = "rm-11";
const STATIC = `${VERSION}-static`;
const PAGES = `${VERSION}-pages`;
const OFFLINE = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(PAGES).then((c) => c.add(OFFLINE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(`${VERSION}-`)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Sent on sign-out, so a shared phone keeps no pages from the last learner.
self.addEventListener("message", (event) => {
  if (event.data?.type === "precache") event.waitUntil(precache(event.data.urls));
  if (event.data === "clear-pages") event.waitUntil(caches.delete(PAGES).then(() => caches.open(PAGES)).then((c) => c.add(OFFLINE)));
});

// ponytail: the static cache grows with every slide viewed; add an LRU trim
// if storage warnings show up on phones.
// Slide images are fetched with CORS, never stored opaque: an opaque entry
// counts as several MB against the storage quota and may hide an error page.
async function cacheFirst(request, cors = false) {
  const hit = await caches.match(request);
  if (hit) return hit;
  const response = await fetch(cors ? new Request(request.url, { mode: "cors", credentials: "omit" }) : request);
  if (response.ok) (await caches.open(STATIC)).put(request, response.clone());
  return response;
}

// Opening one chapter saves the whole course: every chapter page, plus the
// scripts, styles and slide images each page references. Chunks imported by
// other chunks are followed too. Best effort; a failed fetch is skipped.
// ponytail: a course is ~10 pages and a few MB; add a size cap if that grows.
const ASSET = /(?:https?:\/\/[^"'\s,)]+\/storage\/v1\/object\/public\/slides\/[^"'\s,)]+|\/(?:_astro|praktik|ilustrasi|icons)\/[^"'\s,)]+)/g;
async function precache(urls) {
  const pages = await caches.open(PAGES);
  const seen = new Set();
  const queue = [];
  const take = (text) => {
    for (const m of text.match(ASSET) ?? []) {
      const abs = new URL(m, self.location.origin).href;
      if (!seen.has(abs)) { seen.add(abs); queue.push(abs); }
    }
  };
  for (const u of urls.filter((u) => typeof u === "string" && u.startsWith("/belajar/"))) {
    try {
      const res = await fetch(u);
      if (!res.ok) continue;
      await pages.put(u, res.clone());
      take(await res.text());
    } catch {}
  }
  while (queue.length) {
    await Promise.all(queue.splice(0, 6).map(async (abs) => {
      try {
        const res = await cacheFirst(new Request(abs), abs.includes("/storage/"));
        if (new URL(abs).pathname.endsWith(".js")) {
          const text = await res.clone().text();
          for (const m of text.matchAll(/["']\.\/([\w.-]+\.(?:js|css)(?:\?[^"']*)?)["']/g)) { const u = new URL(m[1], abs); take(u.pathname + u.search); }
        }
      } catch {}
    }));
  }
}

// A slow network falls back to the cached page after 4 seconds instead of
// spinning; the fetch still finishes and refreshes the cache.
async function networkFirst(request) {
  const network = fetch(request).then(async (response) => {
    if (response.ok) (await caches.open(PAGES)).put(request, response.clone());
    return response;
  });
  const slow = new Promise((resolve) => setTimeout(resolve, 4000)).then(() => caches.match(request));
  try {
    return (await Promise.race([network, slow.then((hit) => hit ?? network)]));
  } catch {
    return (await caches.match(request)) ?? (await caches.match(OFFLINE));
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    // Slide images in Supabase Storage. Nothing else from Supabase.
    if (url.pathname.includes("/storage/v1/object/public/slides/")) event.respondWith(cacheFirst(request, true));
    return;
  }

  const path = url.pathname;
  if (path.startsWith("/_astro/") || path.startsWith("/icons/") || path.startsWith("/praktik/") || path.startsWith("/ilustrasi/")) {
    event.respondWith(cacheFirst(request));
  } else if (request.mode === "navigate") {
    if (path === "/" || path.startsWith("/belajar/") || path.startsWith("/roadmap")) {
      event.respondWith(networkFirst(request));
    } else {
      event.respondWith(fetch(request).catch(() => caches.match(OFFLINE)));
    }
  }
});
