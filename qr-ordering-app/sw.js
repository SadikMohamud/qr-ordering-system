// Service Worker for PWA functionality
const CACHE_NAME = 'qrmenupro-v1';
const urlsToCache = [
    '/',
    '/index.html',
    '/signup.html',
    '/success.html',
    '/cancel.html',
    '/admin/index.html',
    '/admin/menu.html',
    '/admin/tables.html',
    '/admin/subscription.html',
    '/kitchen/index.html',
    '/order/index.html',
    '/css/style.css',
    '/css/dashboard.css',
    '/js/main.js',
    '/js/auth.js',
    '/js/subscription.js',
    '/js/admin.js',
    '/js/menu.js',
    '/js/tables.js',
    '/js/kitchen.js',
    '/js/order.js',
    '/manifest.json'
];

// Install event
self.addEventListener('install', event => {
    console.log('Service Worker installing.');
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('Opened cache');
                return cache.addAll(urlsToCache);
            })
    );
    self.skipWaiting();
});

// Activate event
self.addEventListener('activate', event => {
    console.log('Service Worker activating.');
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

// Fetch event
self.addEventListener('fetch', event => {
    // Skip cross-origin requests
    if (!event.request.url.startsWith(self.location.origin)) {
        return;
    }

    // Skip non-GET requests
    if (event.request.method !== 'GET') {
        return;
    }

    event.respondWith(
        caches.match(event.request)
            .then(response => {
                // Return cached version or fetch from network
                if (response) {
                    return response;
                }

                return fetch(event.request).then(response => {
                    // Check if we received a valid response
                    if (!response || response.status !== 200 || response.type !== 'basic') {
                        return response;
                    }

                    // Clone the response
                    const responseToCache = response.clone();

                    caches.open(CACHE_NAME)
                        .then(cache => {
                            cache.put(event.request, responseToCache);
                        });

                    return response;
                });
            }
        )
    );
});

// Background sync for offline orders
self.addEventListener('sync', event => {
    if (event.tag === 'background-order-sync') {
        console.log('Background sync for orders');
        event.waitUntil(doBackgroundSync());
    }
});

async function doBackgroundSync() {
    // Implementation for syncing offline orders when connection is restored
    console.log('Syncing offline orders...');
}