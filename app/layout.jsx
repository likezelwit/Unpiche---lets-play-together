import './globals.css';

export const metadata = {
  title: 'UnpicHe — Party Game Seru',
  description: 'Gabungan Dahi Kata, Siapa Penyusup?, Bom Chaos, dan 11 game pesta lainnya.',
  manifest: '/manifest.json',
};
export const viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, themeColor: '#5B2EFF', viewportFit: 'cover' };

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,800&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
