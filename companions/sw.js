/* Keeps the whole app on the phone, so it opens with no internet. A new version is fetched when there is a connection. */
const V = 'sahaba-29fa9094', FILES = ["./", "fonts.css", "app.webmanifest", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "fonts/noto-naskh-arabic-arabic-500-normal.woff2", "fonts/noto-naskh-arabic-latin-500-normal.woff2", "fonts/noto-naskh-arabic-arabic-700-normal.woff2", "fonts/noto-naskh-arabic-latin-700-normal.woff2", "fonts/tajawal-arabic-400-normal.woff2", "fonts/tajawal-latin-400-normal.woff2", "fonts/tajawal-arabic-500-normal.woff2", "fonts/tajawal-latin-500-normal.woff2", "fonts/tajawal-arabic-700-normal.woff2", "fonts/tajawal-latin-700-normal.woff2", "fonts/baloo-bhaijaan-2-arabic-600-normal.woff2", "fonts/baloo-bhaijaan-2-latin-600-normal.woff2", "fonts/baloo-bhaijaan-2-arabic-800-normal.woff2", "fonts/baloo-bhaijaan-2-latin-800-normal.woff2"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, {cache:'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('sahaba-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const page = e.request.mode === 'navigate';
  e.respondWith(caches.match(page ? './' : e.request, {ignoreSearch:true}).then(r => r || fetch(e.request)));
});
