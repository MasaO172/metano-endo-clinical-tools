var CACHE_NAME = 'metano-endo-clinical-tools-v20-20261221-thyroid-storm';
var CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './manual.pdf',
  './manual-page-1.jpg',
  './manual-page-2.jpg',
  './manual-page-3.jpg',
  './manual-page-4.jpg',
  './manual-page-5.jpg',
  './qr-code.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon.ico',
  './icons/favicon-32.png',
  './icons/favicon-48.png'
];

self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(CORE_ASSETS.map(function(path) {
        return new Request(new URL(path, self.registration.scope), {cache:'reload'});
      }));
    }).then(function() {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(keys.map(function(key) {
        if (key.startsWith('metano-endo-clinical-tools-v') && key !== CACHE_NAME) return caches.delete(key);
      }));
    }).then(function() {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function(event) {
  if (event.request.method !== 'GET') return;
  var url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  var root = new URL(self.registration.scope);
  if (!url.pathname.startsWith(root.pathname)) return;
  var isApp = url.pathname === root.pathname || url.pathname === root.pathname + 'index.html';
  if (event.request.mode === 'navigate' && isApp) {
    // HTMLだけを起動画面として保存し、マニュアルやエラー画面で上書きしない。
    event.respondWith((async function() {
      var cache = await caches.open(CACHE_NAME);
      try {
        var response = await fetch(event.request, {cache:'no-cache'});
        if (response.ok && (response.headers.get('content-type')||'').includes('text/html')) {
          await cache.put('./index.html',response.clone()).catch(function(){});
          return response;
        }
        return (await cache.match('./index.html')) || response;
      } catch(e) {
        return (await cache.match('./index.html')) || Response.error();
      }
    })());
    return;
  }
  event.respondWith(caches.open(CACHE_NAME).then(async function(cache) {
    return (await cache.match(event.request)) || fetch(event.request);
  }));
});
