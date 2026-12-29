const CACHE_NAME = 'nimozi-shell-v8';
const APP_SHELL = [
  './',
  './index.html',
  './admin.html',
  './brand.html',
  './style.css',
  './localization.js',
  './supabase-config.js',
  './script.js',
  './marketplace.js',
  './pwa.js',
  './manifest.webmanifest',
  './nimozi-icon.svg',
  './images/nimozi-logo.svg',
  './images/nimozi-hero.svg',
  './images/nimozi-icon-192.png',
  './images/nimozi-icon-512.png',
  './images/hero-desktop.jpg',
  './images/hero-mobile.jpg',
  './images/editorial-pink.jpg',
  './images/editorial-beige.jpg',
  './images/editorial-men-denim.jpg',
  './images/editorial-men-hoodie.jpg',
  './images/editorial-store.jpg',
  './images/editorial-shopping.jpg',
  './images/editorial-heels.jpg',
  './images/editorial-accessories.jpg'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key.startsWith('nimozi-shell-') && key !== CACHE_NAME)
        .map(key => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      if (request.mode === 'navigate') return caches.match('./index.html');
      throw new Error(`Offline resource unavailable: ${url.pathname}`);
    })
  );
});
