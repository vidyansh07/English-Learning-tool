// Offline support.
//  - Build files (/_next/static, /icons) have a hash in their name and never change: cache first.
//  - Pages: network first, cached copy when offline.
//  - After the app has loaded, the page sends "warm": then we save every build file and the main
//    pages, so all games and lessons work offline after one visit.
const FILES = "kooka-files-1", PAGES = "kooka-pages-1", META = "/__kooka-build";

self.addEventListener("install", (e) => {
  // The offline page must work even if nothing else was saved yet, so its own files come with it.
  e.waitUntil(savePage("/offline").catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== FILES && k !== PAGES).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function inBatches(list, size, job) {
  for (let i = 0; i < list.length; i += size) await Promise.allSettled(list.slice(i, i + size).map(job));
}
/** Save a page together with the build files its HTML names. */
async function savePage(path) {
  const res = await fetch(path, { cache: "no-store" });
  if (!res.ok || res.redirected) return;
  const html = await res.clone().text(), files = await caches.open(FILES);
  await (await caches.open(PAGES)).put(path, res);
  const named = new Set((html.match(/\/_next\/static\/[\w./~-]+\.(?:js|css|woff2)/g) || []).concat((html.match(/static\/(?:chunks|media)\/[\w./~-]+\.(?:js|css|woff2)/g) || []).map((f) => `/_next/${f}`)));
  await inBatches([...named], 6, async (f) => { if (!(await files.match(f))) await files.add(f); });
}
let warming = null;
async function warm(wanted) {
  const res = await fetch("/precache.json", { cache: "no-store" });
  if (!res.ok) return;
  const build = await res.json(), files = await caches.open(FILES), pages = await caches.open(PAGES);
  const before = await files.match(META).then((r) => (r ? r.json() : null)), isNew = !before || before.id !== build.id;
  const have = new Set((await files.keys()).map((r) => new URL(r.url).pathname));
  await inBatches(build.files.filter((f) => !have.has(f)), 6, (f) => files.add(f));
  const saved = new Set((await pages.keys()).map((r) => new URL(r.url).pathname));
  await inBatches(wanted.filter((p) => isNew || !saved.has(p)), 4, async (p) => { const r = await fetch(p, { cache: "no-store" }); if (r.ok && !r.redirected) await pages.put(p, r); });
  if (!isNew) return;
  // Keep the last build too: a tab that was open before the update still needs its files.
  const keep = new Set([META, ...build.files, ...(before ? before.files : [])]);
  for (const r of await files.keys()) { const p = new URL(r.url).pathname; if (!keep.has(p) && !p.startsWith("/icons/")) await files.delete(r); }
  // Older pages point at files that may be gone now. They are saved again on the next visit.
  const fresh = new Set([...wanted, "/offline"]);
  for (const r of await pages.keys()) if (!fresh.has(new URL(r.url).pathname)) await pages.delete(r);
  await files.put(META, new Response(JSON.stringify(build), { headers: { "Content-Type": "application/json" } }));
}
const isPath = (p) => typeof p === "string" && /^\/(?!\/|api\/)[\w/-]*$/.test(p);
self.addEventListener("message", (e) => {
  if (!e.data) return;
  // "save": pages opened inside the app, or the few that matter most when the phone saves data.
  if (e.data.type === "save" && Array.isArray(e.data.pages)) { e.waitUntil(inBatches(e.data.pages.filter(isPath).slice(0, 12), 3, savePage)); return; }
  if (e.data.type !== "warm" || !Array.isArray(e.data.pages)) return;
  const pages = e.data.pages.filter(isPath);
  warming ??= warm(pages).catch(() => {}).finally(() => { warming = null; });
  e.waitUntil(warming.then(() => e.source && e.source.postMessage({ type: "warmed" })));
});

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    e.respondWith(caches.open(FILES).then(async (c) => { const hit = await c.match(req, { ignoreSearch: true }); if (hit) return hit; const res = await fetch(req); if (res.ok) e.waitUntil(c.put(req, res.clone())); return res; }));
    return;
  }
  // In-app navigation asks for partial data that depends on where you came from, so it is not cached.
  // If it is too slow for a page we have saved, let it fail: Next.js then loads the full page, answered below.
  if (req.headers.get("rsc") === "1" && !req.headers.get("next-router-prefetch") && !req.headers.get("next-router-segment-prefetch")) {
    e.respondWith((async () => ((await (await caches.open(PAGES)).match(url.pathname)) ? fetch(req, { signal: AbortSignal.timeout(4000) }) : fetch(req)))());
    return;
  }
  if (req.mode !== "navigate") return;
  e.respondWith((async () => {
    const c = await caches.open(PAGES), saved = await c.match(url.pathname);
    const net = fetch(req).then((res) => { if (res.ok && !res.redirected) e.waitUntil(c.put(url.pathname, res.clone())); return res; });
    // One bar of signal is worse than none: after three seconds use the saved copy; the network still refreshes it.
    if (saved) { e.waitUntil(net.catch(() => {})); return Promise.race([net.catch(() => saved.clone()), new Promise((r) => setTimeout(() => r(saved.clone()), 3000))]); }
    try { return await net; } catch (err) { const off = await c.match("/offline"); if (off) return off; throw err; }
  })());
});
