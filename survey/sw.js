/* Network-first, single-file RSSL kiosk shell. Only the survey scope is cached. */
const CACHE = 'rssl-kiosk-v7';
const SHELL = ['./index.html', './icon.svg', './manifest.webmanifest', './google-review-qr.svg', '../IMG_7178.jpeg'];
const SCOPE_PATH = new URL(self.registration.scope).pathname;
const LOGO_PATH = new URL('../IMG_7178.jpeg',self.registration.scope).pathname;

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => (key.startsWith('rssl-survey-') || key.startsWith('rssl-kiosk-')) && key !== CACHE)
        .map(key => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  // A tab that was already open at cutover may still be running the old HTML.
  // Forward only its survey POST. Never forward the previous project's headers.
  if (request.method === 'POST' &&
      url.href === 'https://mfsdnfhoifahvlsjzzxf.supabase.co/rest/v1/rssl_customer_surveys') {
    event.respondWith((async () => {
      const body = await request.text();
      return fetch('https://yslpaxzfpdzxzhuspmij.supabase.co/functions/v1/rssl-submit', {
        method: 'POST', mode: 'cors', cache: 'no-store', credentials: 'omit',
        headers: {'Content-Type':'application/json', 'x-rssl-kiosk':'kiosk_7181fe33998ca6b970ef3a99c2d6760f1b2f'}, body
      });
    })());
    return;
  }
  if (request.method !== 'GET' ||
      url.origin !== self.location.origin ||
      !(url.pathname.startsWith(SCOPE_PATH) || url.pathname === LOGO_PATH)) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const isPage = request.mode === 'navigate';
      const offlineFallback = () => cache.match(isPage ? './index.html' : request);
      try {
        const response = await fetch(request);
        if (response.ok) {
          // Cache a single canonical document, not one copy per query parameter.
          await cache.put(isPage ? './index.html' : request, response.clone());
        }
        return response;
      } catch (err) {
        const cached = await offlineFallback();
        if (cached) return cached;
        throw err;
      }
    })()
  );
});
