/* eslint-disable */
// @ts-nocheck
import { defaultCache } from '@serwist/next/worker';
import { ExpirationPlugin, NetworkFirst, NetworkOnly, Serwist } from 'serwist';

const NAV_CACHE = 'unpiche-nav-v1';

const runtimeCaching = [
  // Jangan pernah cache endpoint Firebase RTDB / Auth agar mode Online selalu real-time & akurat saat offline
  {
    matcher: ({ url }) =>
      url.hostname.endsWith('firebasedatabase.app') ||
      url.hostname.endsWith('firebaseio.com') ||
      url.hostname === 'identitytoolkit.googleapis.com' ||
      url.hostname === 'securetoken.googleapis.com' ||
      url.hostname === 'apis.google.com',
    handler: new NetworkOnly(),
  },
  // Halaman utama (navigasi WebView APK & browser): coba jaringan 2.5 detik, lalu fallback ke cache offline
  {
    matcher: ({ request }) => request.mode === 'navigate',
    handler: new NetworkFirst({
      cacheName: NAV_CACHE,
      networkTimeoutSeconds: 2.5,
      plugins: [
        new ExpirationPlugin({
          maxEntries: 8,
          maxAgeSeconds: 60 * 60 * 24 * 30,
        }),
      ],
    }),
  },
  ...defaultCache,
];

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: false,
  runtimeCaching,
  fallbacks: {
    entries: [
      {
        url: '/',
        matcher({ request }) {
          return request.destination === 'document';
        },
      },
    ],
  },
});

// Pre-warm halaman root '/' saat Service Worker terpasang agar buka APK offline langsung jalan walau baru 1x buka
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(NAV_CACHE)
      .then((cache) => cache.add(new Request('/', { cache: 'reload' })))
      .catch(() => {})
  );
});

serwist.addEventListeners();
