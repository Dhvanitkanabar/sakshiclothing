/**
 * Sakshi Clothing - Minimal Safe Production Service Worker
 * Rules:
 * 1. Only caches static assets and the offline fallback screen.
 * 2. NEVER caches /api/*, Clerk auth, order, or Razorpay payment requests.
 * 3. Clean cache invalidation on version bump.
 */

const CACHE_NAME = 'sakshi-customer-v1.0.0';
const OFFLINE_URL = '/offline.html';

const STATIC_PRECACHE = [
  '/',
  '/offline.html',
  '/manifest.json',
  '/site.webmanifest',
  '/favicon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/apple-touch-icon.png'
];

// Install: Cache offline screen and core icons
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_PRECACHE);
    }).then(() => self.skipWaiting())
  );
});

// Activate: Clean up previous caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME && name.startsWith('sakshi-customer-')) {
            console.log('[SW] Purging old cache:', name);
            return caches.delete(name);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch: Strictly bypass all dynamic/sensitive endpoints
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // 1. Only handle GET requests
  if (request.method !== 'GET') {
    return;
  }

  // 2. NEVER CACHE API, AUTH, CHECKOUT, OR PAYMENT REQUESTS
  const isApi = url.pathname.startsWith('/api/') || url.hostname.includes('onrender.com');
  const isAuth = url.hostname.includes('clerk') || url.pathname.includes('/auth') || url.pathname.includes('/login');
  const isPayment = url.hostname.includes('razorpay') || url.pathname.includes('/checkout') || url.pathname.includes('/orders/');

  if (isApi || isAuth || isPayment) {
    return; // Pass through straight to network
  }

  // 3. HTML Navigation requests: Network-first, fallback to offline.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        const cachedOffline = await cache.match(OFFLINE_URL);
        return cachedOffline || Response.error();
      })
    );
    return;
  }

  // 4. Static assets (CSS, JS, fonts, images): Stale-While-Revalidate
  const isStaticAsset = (
    url.pathname.match(/\.(js|css|png|jpg|jpeg|svg|webp|woff2?|ico)$/i) ||
    url.hostname.includes('fonts.googleapis.com') ||
    url.hostname.includes('fonts.gstatic.com')
  );

  if (isStaticAsset) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        const fetchPromise = fetch(request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseToCache);
            });
          }
          return networkResponse;
        }).catch(() => cachedResponse);

        return cachedResponse || fetchPromise;
      })
    );
  }
});
