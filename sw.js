'use strict';

// Opens the app from the phone's own copy, so it works with no signal.
// A fresh copy is fetched in the background and used the next time it opens.
// Workouts are not stored here; they live in localStorage.
const CACHE = 'rep-log-app';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const URLS = new Set(FILES.map(f => new URL(f, self.registration.scope).href));
const HOME = new URL('./', self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  const key = url.href === HOME + 'index.html' ? HOME : url.href;
  if (!URLS.has(key)) return;

  const fresh = fetch(key, { cache: 'no-cache' }).then(async response => {
    if (response.ok && !response.redirected) {
      const cache = await caches.open(CACHE);
      await cache.put(key, response.clone());
    }
    return response;
  });
  event.waitUntil(fresh.catch(() => {}));
  event.respondWith(caches.open(CACHE).then(cache => cache.match(key)).then(hit => hit || fresh));
});
