// Service worker: always try the internet first, so updates arrive.
// The saved copy is only used when there is no connection.
const CACHE = "chiraku-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  const ours = url.origin === location.origin;
  const library = url.href.startsWith("https://www.gstatic.com/firebasejs/");
  if (request.method !== "GET" || (!ours && !library)) return;

  event.respondWith(
    fetch(request, ours ? { cache: "no-cache" } : undefined)
      .then((response) => {
        if (response.status === 200) { // audio can arrive in parts (206), which cannot be saved
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
        }
        return response;
      })
      .catch(async () => (await caches.match(request, { ignoreSearch: true })) || Response.error())
  );
});
