const CACHE_NAME = "finbuddy-shell-v4";
const APP_ROOT = new URL("./", self.location.href).pathname;
const APP_SHELL = [
  APP_ROOT,
  `${APP_ROOT}manifest.webmanifest`,
  `${APP_ROOT}favicon.svg`,
  `${APP_ROOT}logo.svg`,
  `${APP_ROOT}third-party-notices.txt`,
  `${APP_ROOT}icons/icon-192.svg`,
  `${APP_ROOT}icons/icon-512.svg`,
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const page = await fetch(APP_ROOT);
    await cache.put(APP_ROOT, page.clone());
    const html = await page.text();
    const assets = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css)(?:\?[^"]*)?)"/g)]
      .map((match) => new URL(match[1], self.location.origin).href);
    const stylesheets = assets.filter((asset) => new URL(asset).pathname.endsWith(".css"));
    const fonts = new Set();
    await Promise.all(stylesheets.map(async (stylesheet) => {
      const response = await fetch(stylesheet);
      if (!response.ok) throw new Error(`FinBuddy could not precache ${stylesheet}.`);
      const css = await response.text();
      for (const match of css.matchAll(/url\((?:["']?)([^"')]+\.woff2(?:\?[^"')]+)?)(?:["']?)\)/g)) {
        const font = new URL(match[1], stylesheet);
        if (font.origin === self.location.origin) fonts.add(font.href);
      }
    }));
    await cache.addAll([...APP_SHELL.slice(1), ...assets, ...fonts]);
  })());
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
    ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
