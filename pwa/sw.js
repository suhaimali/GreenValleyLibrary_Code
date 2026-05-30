/* 
 * Service Worker Configuration
 * This file acts as a proxy between the web app and the network.
 * It intercepts network requests and serves cached responses, enabling offline functionality.
 */

// Define a unique name for the cache version to manage updates
const CACHE_NAME = 'gv-library-v1';

// List of all essential files that need to be cached for the app to work offline
const ASSETS_TO_CACHE = [
  '../',
  '../index.html',
  '../css/styles.css',
  '../js/data.js',
  '../js/script.js',
  '../icons/icon.svg',
  './manifest.json'
];

/* 
 * 'install' event: Fired when the service worker is first registered or updated.
 * We use this phase to pre-cache all critical assets listed in ASSETS_TO_CACHE.
 */
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Opened cache and caching assets');
        return cache.addAll(ASSETS_TO_CACHE);
      })
  );
});

/* 
 * 'activate' event: Fired after install when the service worker takes control.
 * We use this phase to clean up old cache versions if the CACHE_NAME has changed,
 * ensuring users don't get stuck with stale files.
 */
self.addEventListener('activate', event => {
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
});

/* 
 * 'fetch' event: Fired whenever the web app makes a network request.
 * This intercepts the request and responds with the cached version if available.
 * If not in cache, it falls back to making a standard network request.
 */
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Return cached response if found, otherwise fetch from network
        return response || fetch(event.request);
      })
  );
});
