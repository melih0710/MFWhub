const STATIC_CACHE = 'mfw-static-v3';
const MEDIA_CACHE = 'mfw-media-v3';

const STATIC_ASSETS = [
  './',
  './index.html',
  './ikon.png',
  './logo.jpg'
];

const MEDIA_ASSETS = [
  './PixVerse_V6_Transition_540P_Static_lockedoff_c.mp4'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const staticCache = await caches.open(STATIC_CACHE);
    await Promise.race([
      Promise.all(STATIC_ASSETS.map(async asset => {
      try {
        const response = await fetch(asset);
        if (response.ok) await staticCache.put(asset, response.clone());
      } catch (_) {}
    })),
      new Promise(resolve => setTimeout(resolve, 3000))
    ]);
    self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => ![STATIC_CACHE, MEDIA_CACHE].includes(name)).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.destination === 'video' || url.pathname.endsWith('.mp4')) {
    event.respondWith((async () => {
      if (request.headers.has('range')) {
        return fetch(request);
      }
      const cache = await caches.open(MEDIA_CACHE);
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok && response.status !== 206) {
        cache.put(request, response.clone());
      }
      return response;
    })());
    return;
  }

  if (request.method === 'GET' && url.origin === self.location.origin) {
    event.respondWith((async () => {
      const cache = await caches.open(STATIC_CACHE);
      const cached = await cache.match(request);
      if (cached) {
        event.waitUntil(fetch(request).then(response => {
          if (response.ok) cache.put(request, response.clone());
        }).catch(() => {}));
        return cached;
      }
      const response = await fetch(request);
      if (response.ok) cache.put(request, response.clone());
      return response;
    })());
  }
});
