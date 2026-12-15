// Offline helper: keeps a copy of the app so it opens without signal.
// The page is checked with GitHub on every open when online, so updates show up right away.
const CACHE = 'van-run-v4';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // Maps links etc. go straight out
  if (url.pathname.endsWith('/version.json')) return;                  // update check always goes to GitHub
  if (req.mode === 'navigate') {
    // Network first for the page, so you always get the newest version when you have signal.
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {  // ask GitHub every time, don't trust a 10-minute-old copy
      const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
