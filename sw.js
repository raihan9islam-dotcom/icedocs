const CACHE_NAME = 'icedocs-pwa-v3';
const BASE = self.registration.scope;
const CORE_FILES = [
  BASE, BASE + 'index.html', BASE + 'style.css', BASE + 'script.js',
  BASE + 'manifest.webmanifest', BASE + 'articles.json', BASE + 'icedocs-logo.svg',
  BASE + 'icedocs-icon-192.png', BASE + 'icedocs-icon-512.png', BASE + 'apple-touch-icon.png',
  BASE + 'images/author-mira-sen.webp', BASE + 'images/author-arman-rahman.webp',
  BASE + 'images/author-nadia-karim.webp', BASE + 'images/author-rafi-ahmed.webp',
  BASE + 'images/author-leena-das.webp', BASE + 'images/author-samir-chowdhury.webp'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(CORE_FILES.map(async url => {
      try { await cache.add(url); } catch (error) { console.warn('Could not precache:', url); }
    }));
    // Save every article listed in articles.json so the reading library is
    // available offline immediately after the first successful installation.
    try {
      const dataResponse = await fetch(BASE + 'articles.json', { cache: 'no-store' });
      if (dataResponse.ok) {
        const articles = await dataResponse.clone().json();
        await cache.put(BASE + 'articles.json', dataResponse);
        await Promise.all((Array.isArray(articles) ? articles : []).map(async article => {
          if (!article || !article.url) return;
          const articleUrl = new URL(article.url, BASE);
          if (articleUrl.origin !== self.location.origin || !articleUrl.href.startsWith(BASE)) return;
          try {
            const response = await fetch(articleUrl.href);
            if (response.ok) await cache.put(articleUrl.href, response);
          } catch (error) { console.warn('Could not save article for offline reading:', articleUrl.href); }
        }));
      }
    } catch (error) { console.warn('Could not prepare offline article library.'); }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('icedocs-pwa-') && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // HTML pages: prefer the latest network copy; use the saved copy offline.
  if (request.mode === 'navigate' || request.destination === 'document') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response && response.ok) cache.put(request, response.clone());
        return response;
      } catch (error) {
        return (await cache.match(request)) || (await cache.match(BASE + 'index.html')) || (await cache.match(BASE));
      }
    })());
    return;
  }

  // Site data and local assets: try the network, then fall back to cached copies.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response && response.ok) cache.put(request, response.clone());
      return response;
    } catch (error) {
      return (await cache.match(request)) || Response.error();
    }
  })());
});
