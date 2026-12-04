const CACHE_NAME = 'markithon-shop-v4';
const SHELL = '/index.html';
const CORE_ASSETS = [
    SHELL,
    '/dashboard',
    '/app',
    '/manifest-shop.json',
    '/manifest.json',
    '/logo192.png',
    '/logo512.png',
    '/favicon.png',
    '/css/pwa-install.css',
    '/css/offline.css',
    '/css/theme.css',
    '/css/components.css',
    '/css/app-nav.css',
    '/css/dashboard/dashboard.css',
    '/css/dashboard/home.css',
    '/js/pwa-install.js',
    '/js/offline-sync.js',
    '/js/offline-db.js',
    '/js/offline-ops.js',
    '/js/ui.js',
    '/js/api.js',
    '/js/auth/shop-token.js',
    '/js/vendor-app-gate.js',
    '/js/menu.js',
    '/js/topbar-profile.js',
    '/js/settings.js',
    '/js/dashboard/index.js',
    '/js/dashboard/view.js',
    '/js/dashboard/kpis.js',
    '/js/dashboard/lists.js',
    '/js/dashboard/chart.js'
];

const SHOP_PREFIXES = [
    '/dashboard', '/app', '/inventory', '/settings', '/customers',
    '/expenses', '/return-vouchers', '/store-settings', '/vendor/dashboard'
];

function isShopPath(pathname) {
    if (pathname === '/index.html') return true;
    return SHOP_PREFIXES.some((prefix) => pathname === prefix || pathname.indexOf(prefix + '/') === 0);
}

self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);
        await Promise.all(CORE_ASSETS.map((url) => cache.add(url).catch(() => null)));
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)));
        await self.clients.claim();
    })());
});

function isApiRequest(url) {
    return url.pathname.startsWith('/api/');
}

function isNavigation(request) {
    return request.mode === 'navigate' || request.destination === 'document';
}

async function shopShell() {
    return await caches.match(SHELL)
        || await caches.match('/dashboard')
        || await caches.match('/app');
}

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin || isApiRequest(url) || url.pathname === '/sw.js') return;

    event.respondWith((async () => {
        if (isNavigation(request)) {
            try {
                const fresh = await fetch(request, { cache: 'no-store' });
                if (fresh.ok) {
                    const cache = await caches.open(CACHE_NAME);
                    cache.put(request, fresh.clone());
                    if (isShopPath(url.pathname)) cache.put(SHELL, fresh.clone());
                }
                return fresh;
            } catch (error) {
                if (isShopPath(url.pathname)) {
                    const shell = await shopShell();
                    if (shell) return shell;
                }
                const cached = await caches.match(request)
                    || await caches.match('/')
                    || await caches.match('/views/public/marketplace.html');
                if (cached) return cached;
                throw error;
            }
        }

        const cached = await caches.match(request);
        if (cached) return cached;
        try {
            const fresh = await fetch(request);
            if (fresh.ok) {
                const cache = await caches.open(CACHE_NAME);
                cache.put(request, fresh.clone());
            }
            return fresh;
        } catch (error) {
            return cached || Response.error();
        }
    })());
});
