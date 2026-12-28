/* Newest version when online, saved copy when not. */
const CACHE = 'fix-first-31';
const FILES = ['./', 'index.html', 'student.html', 'teacher.html', 'test.html', 'css/app.css', 'js/sums.js', 'js/core.js', 'js/board.js', 'js/ui.js', 'js/home.js', 'js/student.js', 'js/teacher.js', 'js/trial.js',
  'vendor/lz-string.min.js', 'vendor/qrcode.js', 'fonts/andika-latin-400-normal.woff2', 'fonts/andika-latin-700-normal.woff2', 'fonts/caveat-latin-700-normal.woff2', 'fonts/patrick-hand-latin-400-normal.woff2', 'icon.svg', 'manifest.webmanifest'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('fix-first-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.status === 200 && !e.request.url.endsWith('.mp4')) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html'))));
});
