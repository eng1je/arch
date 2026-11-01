/* ==========================================================
   Service Worker — عمل الموقع دون إنترنت + سرعة أعلى
   ========================================================== */
const CACHE = 'eh-archive-v3';

const CORE = [
    './',
    './index.html',
    './timetables.html',
    './manifest.webmanifest',
    './css/style.css',
    './js/config.js',
    './js/app.js',
    './js/timetables.js',
    './js/enhance.js',
    './js/effects.js',
    './images/logo.png',
    './images/logo-128.png',
    './images/logo-192.png'
];

self.addEventListener('install', function (event) {
    event.waitUntil(
        caches.open(CACHE).then(function (cache) {
            return Promise.all(
                CORE.map(function (url) {
                    return cache.add(new Request(url, { cache: 'reload' })).catch(function () { });
                })
            );
        }).then(function () {
            return self.skipWaiting();
        })
    );
});

self.addEventListener('activate', function (event) {
    event.waitUntil(
        caches.keys().then(function (keys) {
            return Promise.all(
                keys.filter(function (key) { return key !== CACHE; })
                    .map(function (key) { return caches.delete(key); })
            );
        }).then(function () {
            return self.clients.claim();
        })
    );
});

self.addEventListener('fetch', function (event) {
    var request = event.request;

    if (request.method !== 'GET') return;

    var url = new URL(request.url);

    /* نترك بيانات Supabase والخطوط الخارجية للشبكة */
    if (url.origin !== self.location.origin) return;
    if (url.pathname.indexOf('/rest/v1/') !== -1) return;
    if (url.pathname.indexOf('/storage/v1/') !== -1) return;

    /* صفحات: الشبكة أولاً ثم النسخة المحفوظة */
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request).then(function (response) {
                var copy = response.clone();
                caches.open(CACHE).then(function (cache) { cache.put(request, copy); }).catch(function () { });
                return response;
            }).catch(function () {
                return caches.match(request).then(function (cached) {
                    return cached || caches.match('./index.html') || caches.match('./');
                });
            })
        );
        return;
    }

    /* الملفات: النسخة المحفوظة أولاً */
    event.respondWith(
        caches.match(request).then(function (cached) {
            if (cached) return cached;

            return fetch(request).then(function (response) {
                if (response && response.ok) {
                    var copy = response.clone();
                    caches.open(CACHE).then(function (cache) { cache.put(request, copy); }).catch(function () { });
                }
                return response;
            }).catch(function () {
                return cached;
            });
        })
    );
});
