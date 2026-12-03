export const dynamic = 'force-static';

export default function manifest() {
  return {
    id: '/',
    name: 'UnpicHe — Party Game Seru',
    short_name: 'UnpicHe',
    description: 'Party game offline 1 HP rame-rame & mabar online bersama teman.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#FFF8E7',
    theme_color: '#5B2EFF',
    lang: 'id',
    icons: [
      {
        src: '/pwa-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
