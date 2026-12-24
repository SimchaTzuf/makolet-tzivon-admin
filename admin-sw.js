const ADMIN_SHELL_CACHE = "makolet_tzivon_admin_v10";

const ADMIN_PRECACHE_URLS = [
  "./",
  "./index.html",
  "./admin-manifest.json",
  "./sync-bridge.js",
  "./photo_paths.json",
  "./logo_circle.png",
  "./admin_icon_192.png",
  "./admin_icon_512.png",
  "./admin_icon_maskable_512.png",
  "./catalog_e33b.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(ADMIN_SHELL_CACHE).then(async (cache) => {
      await Promise.allSettled(ADMIN_PRECACHE_URLS.map((u) => cache.add(u)));
      await self.skipWaiting();
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith("makolet_tzivon_admin_") && key !== ADMIN_SHELL_CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(ADMIN_SHELL_CACHE).then((c) => c.put(req, clone));
          }
          return res;
        })
        .catch(() => caches.match(req).then((m) => m || caches.match("./index.html") || caches.match("./")))
    );
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const netFetch = fetch(req)
          .then((res) => {
            if (res && res.status === 200) {
              caches.open(ADMIN_SHELL_CACHE).then((c) => c.put(req, res.clone()));
            }
            return res;
          })
          .catch(() => cached);
        return cached || netFetch;
      })
    );
  }
});
