const APP_CACHE = "customer-onboarding-v1";
const APP_ASSETS = ["/", "/index.html", "/styles.css", "/app.js", "/manifest.json"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(APP_CACHE).then((cache) => cache.addAll(APP_ASSETS)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== APP_CACHE).map((key) => caches.delete(key)))
    )
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(event.request).then((networkResponse) => {
        const clonedResponse = networkResponse.clone();
        if (networkResponse.ok && new URL(event.request.url).origin === self.location.origin) {
          caches.open(APP_CACHE).then((cache) => cache.put(event.request, clonedResponse));
        }
        return networkResponse;
      });
    })
  );
});
