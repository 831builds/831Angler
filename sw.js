const CACHE_NAME = "831angler-pwa-v24";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./patch-notes.html",
  "./styles.css",
  "./app.js",
  "./manifest.json",
  "./assets/logo-icon.png",
  "./assets/favicon.png",
  "./data/cdfw_831_mpas.geojson",
  "./data/cdfw_ocean_sport_regs.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Never cache the large APK or trailer video in the browser PWA cache
  if (/\.(apk|mp4)$/.test(url.pathname)) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
