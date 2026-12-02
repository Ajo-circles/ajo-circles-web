import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import { Footer, Header } from '@/components/header';

import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: { default: 'Ajo Circles', template: '%s · Ajo Circles' },
  description: 'Rotating savings circles (ajo, esusu, ROSCA) on Stellar Soroban, settled in USDC.',
};

export const viewport: Viewport = { themeColor: '#0f766e', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-stone-50 text-stone-900 antialiased">
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-teal-700 px-3 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Skip to content
        </a>
        <Providers>
          <Header />
          <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
            {children}
          </main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
