import withSerwistInit from '@serwist/next';

/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV !== 'production';
const isCapacitorExport = process.env.CAPACITOR_EXPORT === '1';

const cspDirectives = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "frame-ancestors 'self' https://aistudio.google.com",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://*.firebasedatabase.app https://apis.google.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob:",
  "media-src 'self' blob: data: mediastream:",
  `connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://*.firebasedatabase.app wss://*.firebasedatabase.app https://fonts.googleapis.com https://fonts.gstatic.com${isDev ? ' ws://127.0.0.1:* ws://localhost:*' : ''}`,
  "frame-src 'self' https://*.firebaseapp.com https://*.firebasedatabase.app",
  "worker-src 'self' blob:",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
];

const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: cspDirectives.join('; '),
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(self), microphone=(self), gyroscope=(self), accelerometer=(self), geolocation=(), payment=(), usb=(), browsing-topics=()',
  },
];

const withSerwist = withSerwistInit({
  swSrc: 'app/sw.js',
  swDest: 'public/sw.js',
  cacheOnNavigation: false,
  reloadOnOnline: false,
  globPublicPatterns: [
    'apple-touch-icon.png',
    'favicon.ico',
    'manifest.json',
    'pwa-*.png',
    'images/**/*',
    'assets/aistudio/*.{mp3,wav,html}',
  ],
  disable: isDev || isCapacitorExport,
});

const nextConfig = {
  reactStrictMode: true,
  ...(isCapacitorExport ? { distDir: '.next-capacitor', output: 'export', images: { unoptimized: true } } : { output: 'standalone' }),
  poweredByHeader: false,
  ...(isCapacitorExport
    ? {}
    : {
        async headers() {
          return [
            {
              source: '/(.*)',
              headers: securityHeaders,
            },
            {
              source: '/sw.js',
              headers: [
                {
                  key: 'Cache-Control',
                  value: 'no-cache, no-store, must-revalidate',
                },
                {
                  key: 'Service-Worker-Allowed',
                  value: '/',
                },
              ],
            },
          ];
        },
      }),
};

export default withSerwist(nextConfig);
