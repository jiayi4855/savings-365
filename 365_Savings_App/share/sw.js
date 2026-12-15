const CACHE_NAME = 'savings365-share-v14';
const ASSETS = [
  './',
  './index.html',
  './guide.html',
  './manifest.json',
  './style.css',
  './app.js',
  './pet-companion.js',
  './pets/cat_idle.png',
  './pets/cat_happy.png',
  './pets/cat_play.png',
  './pets/cat_walk1.png',
  './pets/cat_walk2.png',
  './pets/capy_idle.png',
  './pets/capy_happy.png',
  './pets/capy_play.png',
  './pets/capy_walk1.png',
  './pets/capy_walk2.png',
  './pets/pig_idle.png',
  './pets/pig_happy.png',
  './pets/pig_play.png',
  './pets/pig_walk1.png',
  './pets/pig_walk2.png',
  './icon-512.png',
  'https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;600;700;900&family=Inter:wght@400;500;600;700;900&display=swap'
];

// Install — cache all assets
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

// Activate — clean old caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Fetch — cache first, network fallback (except API calls)
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);

  // 不快取 Google Apps Script API 請求（含重新導向網域）
  if (url.hostname.includes('script.google.com') || url.hostname.includes('script.googleusercontent.com')) {
    e.respondWith(fetch(e.request).catch(() => new Response('{"status":"error","message":"離線中"}', {
      headers: { 'Content-Type': 'application/json' }
    })));
    return;
  }

  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(res => {
        // Cache successful responses
        if (res.ok && e.request.method === 'GET') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(e.request, clone));
        }
        return res;
      });
    }).catch(() => {
      if (e.request.destination === 'document') {
        return caches.match('./index.html');
      }
    })
  );
});
