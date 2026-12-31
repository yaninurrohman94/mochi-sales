/* sw.js — aplikasi terbuka dari simpanan perangkat (tanpa menunggu jaringan), lalu berkas diperiksa di latar.
   Data dari Apps Script tidak pernah disimpan di sini. */
var VERSI = 'mochi-1.0.0';
var ASET = ['./', 'css/style.css', 'js/config.js', 'js/ikon.js', 'js/logika.js', 'js/data.js', 'js/ekspor.js', 'js/halaman.js', 'js/app.js', 'manifest.json', 'ikon/ikon-192.png'];
self.addEventListener('install', function (e) { self.skipWaiting(); e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET.map(function (u) { return new Request(u, { cache: 'reload' }); })); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n.indexOf('mochi-') === 0 && n !== VERSI; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (u.origin === 'https://cdn.jsdelivr.net') {                                // font berversi tetap: cukup diambil sekali
    e.respondWith(caches.open('font-1').then(function (c) { return c.match(e.request).then(function (ada) { return ada || fetch(e.request).then(function (r) { if (r.ok) c.put(e.request, r.clone()); return r; }); }); })); return;
  }
  if (u.origin !== location.origin) return;
  var kunci = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(VERSI).then(function (c) {
    return c.match(kunci).then(function (ada) {
      var baru = fetch(u.href, { cache: 'no-cache' }).then(function (r) {
        if (!r.ok) return r; var beda = ada && ada.headers.get('etag') && ada.headers.get('etag') !== r.headers.get('etag');
        return c.put(kunci, r.clone()).then(function () { if (beda) kabari(); return r; });
      });
      if (ada) { e.waitUntil(baru.catch(function () { })); return ada; } return baru;
    });
  }));
});
var _t; function kabari() { clearTimeout(_t); _t = setTimeout(function () { self.clients.matchAll().then(function (a) { a.forEach(function (x) { x.postMessage('versi-baru'); }); }); }, 1500); }
