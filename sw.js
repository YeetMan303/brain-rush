// Network first, saved copy when offline.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || e.request.url.endsWith('.mp3')) return; e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open('brainrush').then(k => k.put(e.request, c)); return r; }).catch(() => caches.match(e.request))); });
