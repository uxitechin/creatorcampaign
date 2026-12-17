import type { Metadata, Viewport } from 'next';
import { Toaster } from 'sonner';
import { PublicHeader } from '@/components/PublicHeader';
import { PublicFooter } from '@/components/PublicFooter';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#F15A24',
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'https://influencercreatorcampaign.vercel.app'
  ),
  title: 'Creators Campaign | Discover Campaigns',
  description:
    'CREATORS CAMPAIGN — Businesses Create. Creators Apply. Discover verified promotional campaigns and submit applications directly without registration.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: ['/favicon.ico'],
  },
  manifest: '/site.webmanifest',
  openGraph: {
    title: 'Creators Campaign | Discover Campaigns',
    description:
      'CREATORS CAMPAIGN — Businesses Create. Creators Apply. Discover verified promotional campaigns and submit applications directly without registration.',
    type: 'website',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'CREATORS CAMPAIGN' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Creators Campaign | Discover Campaigns',
    description:
      'CREATORS CAMPAIGN — Businesses Create. Creators Apply. Discover verified promotional campaigns and submit applications directly.',
    images: ['/og-image.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col antialiased selection:bg-[#FF6B4A] selection:text-white">
        <PublicHeader />
        <main className="flex-1">{children}</main>
        <PublicFooter />
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
