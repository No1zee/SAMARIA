import type { Metadata } from 'next';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.samariatech.co.zw'),
  title: 'Samaria Tech | Web Development, Software & Tech Solutions',
  description:
    'Samaria Tech builds high-performance websites, custom web applications, and practical tech solutions for businesses.',
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-48x48.png', sizes: '48x48', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  openGraph: {
    title: 'Samaria Tech | Web Development, Software & Tech Solutions',
    description:
      'Samaria Tech builds high-performance websites, custom web applications, and practical tech solutions for businesses.',
    url: 'https://www.samariatech.co.zw',
    siteName: 'Samaria Tech',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Samaria Tech',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Samaria Tech | Web Development, Software & Tech Solutions',
    description:
      'Samaria Tech builds high-performance websites, custom web applications, and practical tech solutions for businesses.',
    images: ['/og-image.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
