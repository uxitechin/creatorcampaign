import type { Metadata } from 'next';
import './globals.css';
import { AppProvider } from '@/context/AppContext';
import Navbar from '@/components/Navbar';
import { Toaster } from 'sonner';

import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'CreatorCollab | Creator Promotions & Collaboration Platform',
  description:
    'A centralized web platform connecting content creators with brands, marketing agencies, and campaign coordinators.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased selection:bg-indigo-500 selection:text-white">
        <AppProvider>
          <Suspense fallback={<div className="h-16 w-full border-b border-slate-200 bg-white" />}>
            <Navbar />
          </Suspense>
          <Suspense fallback={<div className="p-8 text-center text-xs text-slate-400">Loading page...</div>}>
            <main className="min-h-[calc(100vh-4rem)]">{children}</main>
          </Suspense>
          <Toaster richColors position="top-right" />
        </AppProvider>
      </body>
    </html>
  );
}
