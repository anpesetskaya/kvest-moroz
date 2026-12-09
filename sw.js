/* Работа без интернета: всё, что нужно для игры, лежит на телефоне. Есть связь: берём свежее, нет: сохранённое. */
var NAME = 'quest-18', FILES = ['./', 'index.html', 'config.js', 'css/fonts.css', 'css/app.css', 'data/places.js', 'data/tasks.js', 'data/theme-newyear.js', 'data/examples.js', 'js/icons.js', 'js/figart.js', 'js/art.js', 'js/engine.js', 'js/view.js', 'js/pdf.js', 'js/api.js', 'js/app.js'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(NAME).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== NAME; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.indexOf('/api/') >= 0) return;
  e.respondWith((async function () {
    var c = await caches.open(NAME);
    try { var r = await fetch(e.request, {signal: AbortSignal.timeout(4000)}); if (r.ok) c.put(e.request, r.clone()); return r; } catch (x) { return (await c.match(e.request, {ignoreSearch: true})) || (await c.match('index.html')) || Response.error(); }
  })());
});
