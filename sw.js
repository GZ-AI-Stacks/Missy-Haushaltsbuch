/* Haushaltsbuch (private Online-Fassung) — Service Worker
   Sorgt dafür, dass die App vom Home-Bildschirm auch ohne Internet startet.
   Strategie: network-first (mit Netz immer die aktuelle Fassung), sonst aus dem Cache. */

var CACHE = 'gz-haushaltsbuch-privat-v1';
var APP_DATEI = './Haushaltsbuch.html';

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.add(APP_DATEI); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (namen) {
      return Promise.all(namen.filter(function (n) { return n !== CACHE; })
                              .map(function (n) { return caches.delete(n); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(function (antwort) {
      if (antwort.ok && antwort.type === 'basic') {
        var kopie = antwort.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, kopie); });
      }
      return antwort;
    }).catch(function () {
      return caches.match(e.request, { ignoreSearch: true }).then(function (treffer) {
        return treffer || caches.match(APP_DATEI);
      });
    })
  );
});
