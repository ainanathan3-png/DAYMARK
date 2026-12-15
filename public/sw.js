const CACHE = "daymark-offline-v3";
const PAGES = ["/", "/daily", "/weekly", "/expenses", "/statistics", "/history", "/settings"];
const ASSETS = ["/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/icon-maskable-512.png", "/icons/apple-touch-icon.png"];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS);
    for (const page of PAGES) {
      const response = await fetch(page, { cache: "reload" });
      if (!response.ok) throw new Error(`Could not cache ${page}: ${response.status}`);
      const html = await response.clone().text();
      const assets = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"?]+)(?:\?[^"]*)?"/g)]
        .map(match => match[1]);
      await cache.addAll([...new Set(assets)]);
      await cache.put(page, response);
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("daymark-offline-") && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate" && PAGES.includes(url.pathname)) {
    // Stale-while-revalidate: open instantly from cache and refresh it for next time.
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(url.pathname);
      const refresh = fetch(request).then(async response => {
        if (response.ok) await cache.put(url.pathname, response.clone());
        return response;
      });
      if (!cached) return refresh;
      // Offline is expected here; the cached page has already been served.
      event.waitUntil(refresh.catch(() => {}));
      return cached;
    })());
  } else if (url.pathname.startsWith("/_next/static/") || ASSETS.includes(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })());
  }
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = event.notification.data?.url || "/";
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if ("focus" in client) {
        await client.focus();
        // navigate() is refused for windows this worker does not control yet.
        if ("navigate" in client) await client.navigate(target).catch(() => self.clients.openWindow(target));
        return;
      }
    }
    await self.clients.openWindow(target);
  })());
});
