// Offline support. Files are served from the cache first so the game opens
// instantly without wifi; each visit quietly refreshes the cache in the
// background, so updates arrive the next time the game is opened.
// Bump VERSION when publishing an update to the file list below.

const VERSION = 'golf-v4';
const FILES = [
  './',
  'index.html',
  'style.css',
  'js/app.js',
  'js/game.js',
  'js/stats.js',
  'js/cards.js',
  'js/solver.js',
  'js/dealer.js',
  'js/install.js',
  'art/art.json',
  'manifest.webmanifest',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  event.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const fresh = fetch(req)
        .then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => cached);
      if (cached) {
        event.waitUntil(fresh);
        return cached;
      }
      return fresh;
    }),
  );
});
