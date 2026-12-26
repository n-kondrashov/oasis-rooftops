const root = self.registration.scope;
const prefix = "oasis-rooftops:" + root + ":";
const cacheName = prefix + "97e072f3bdde08dc";
const files = [
  "./",
  "./manifest.webmanifest",
  "./icon-32.png",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png",
].map((path) => new URL(path, root).href);
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(
        files.map((url) => new Request(url, { cache: "reload" })),
      );
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(prefix) && name !== cacheName)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  url.search = "";
  const key = url.href === root + "index.html" ? root : url.href;
  if (!files.includes(key)) return;
  event.respondWith(
    (async () => {
      try {
        // Revalidate the game HTML on launch, including Home Screen launches.
        const response =
          key === root
            ? await fetch(request, { cache: "no-cache" })
            : await fetch(request);
        if (response.ok || response.status < 500) return response;
        return (await caches.match(key, { cacheName })) || response;
      } catch (error) {
        const saved = await caches.match(key, { cacheName });
        if (saved) return saved;
        throw error;
      }
    })(),
  );
});
