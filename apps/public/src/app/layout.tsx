import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import { PublicHeader } from '@/components/PublicHeader';
import { PublicFooter } from '@/components/PublicFooter';
import './globals.css';

export const metadata: Metadata = {
  title: 'CREATORS CAMPAIGN | Businesses Create. Creators Apply.',
  description:
    'CREATORS CAMPAIGN — Businesses Create. Creators Apply. Discover verified promotional campaigns and submit applications directly without registration.',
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
