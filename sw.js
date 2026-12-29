// The web demo is retired. Browsers that still have it saved pick up this file, which clears the demo and removes itself.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("831angler-pwa-")).map((k) => caches.delete(k))))
      .then(() => self.registration.unregister())
  );
});
