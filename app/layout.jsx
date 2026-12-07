import './globals.css';

const APP_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://unpiche.web.app';

export const metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: 'UnpicHe — Party Game Seru Offline & Mabar Online',
    template: '%s | UnpicHe',
  },
  description:
    'Mainkan 18+ game pesta seru dalam satu aplikasi: Dahi Kata, Siapa Dalangnya?, Tebak Gambar, Budget 100, Lemon Cepat, hingga Bom Estafet — bisa 1 HP offline maupun mabar online hangout!',
  keywords: [
    'UnpicHe',
    'party game',
    'game mabar',
    'game offline 1 HP',
    'siapa dalangnya',
    'tebak gambar online',
    'dahi kata',
    'game nongkrong',
  ],
  authors: [{ name: 'zelwit like x VowViwEntertainment' }],
  category: 'games',
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    siteName: 'UnpicHe',
    title: 'UnpicHe — Party Game Seru Offline & Mabar Online',
    description:
      '18+ game pesta & nongkrong dalam satu aplikasi. Main rame-rame 1 HP atau hangout mabar online bareng teman!',
    images: [{ url: '/pwa-512x512.png', width: 512, height: 512, alt: 'Logo UnpicHe Party Game' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'UnpicHe — Party Game Seru Offline & Mabar Online',
    description: '18+ game pesta & hangout mabar online dalam satu genggaman.',
    images: ['/pwa-512x512.png'],
  },
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'UnpicHe',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
};
export const viewport = { width: 'device-width', initialScale: 1, maximumScale: 5, themeColor: '#2563EB', viewportFit: 'cover' };

const jsonLdSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'UnpicHe',
  applicationCategory: 'GameApplication',
  operatingSystem: 'Web, Android, iOS',
  inLanguage: 'id',
  description:
    'Platform party game interaktif dengan 18+ permainan pesta mode 1 HP offline dan ruang hangout mabar online.',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'IDR' },
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdSchema) }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
