'use client';

import { CircleDot } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { config } from '@/lib/config';

import { WalletButton } from './wallet-button';

const NAV = [
  { href: '/circles/new', label: 'Start a circle' },
  { href: '/profile', label: 'My profile' },
  { href: '/roadmap', label: 'Roadmap' },
];

export function NetworkBadge() {
  const testnet = config.network !== 'mainnet';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        testnet ? 'bg-amber-100 text-amber-900' : 'bg-teal-100 text-teal-900'
      }`}
      data-testid="network-badge"
    >
      <span
        className={`size-1.5 rounded-full ${testnet ? 'bg-amber-500' : 'bg-teal-600'}`}
        aria-hidden
      />
      <span className="sr-only">Network: </span>
      {testnet ? 'Testnet' : 'Mainnet'}
    </span>
  );
}

export function Header() {
  const pathname = usePathname();
  return (
    <header className="border-b border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-bold text-stone-900 focus-visible:outline-2 focus-visible:outline-teal-600"
        >
          <CircleDot className="size-6 text-teal-700" aria-hidden />
          Ajo Circles
        </Link>
        <nav aria-label="Main" className="order-3 w-full sm:order-none sm:w-auto">
          <ul className="flex gap-1 overflow-x-auto">
            {NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`block rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-teal-600 ${
                      active ? 'bg-teal-50 text-teal-800' : 'text-stone-600 hover:bg-stone-100'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <NetworkBadge />
          <WalletButton />
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-stone-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap justify-between gap-2 px-4 py-6 text-sm text-stone-500">
        <p>Ajo Circles: rotating savings on Stellar. Testnet demo, not financial advice.</p>
        <p>
          Contract{' '}
          <a
            className="font-mono underline-offset-2 hover:underline"
            href={`${config.explorerUrl}/contract/${config.circleContractId}`}
            target="_blank"
            rel="noreferrer noopener"
          >
            {config.circleContractId.slice(0, 6)}…
          </a>
        </p>
      </div>
    </footer>
  );
}
