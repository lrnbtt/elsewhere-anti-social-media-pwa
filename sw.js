const CACHE_NAME = "elsewhere-v04";
const APP_SHELL = [
  "./", "./index.html", "./manifest.json", "./css/main.css",
  "./js/app.js", "./js/visit.js", "./js/fx.js", "./js/storage.js",
  "./js/core/events.js", "./js/data/discoveries.js",
  "./assets/icons/favicon.svg", "./assets/icons/icon-192.png", "./assets/icons/icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => Promise.allSettled(APP_SHELL.map(url => cache.add(url)))));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

// Cache first so the world works offline; anything new is cached as it is fetched.
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  if (new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
      }
      return response;
    }).catch(() => caches.match("./index.html")))
  );
});
