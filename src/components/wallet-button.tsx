'use client';

import { ChevronDown, LogOut, User, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { explorer } from '@/lib/config';
import { shortAddress } from '@/lib/format';
import { useWallet } from '@/lib/wallet/wallet-context';

import { Button } from './ui';

export function WalletButton() {
  const { status, address, walletName, connect, disconnect, error } = useWallet();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!address) {
    return (
      <div className="flex flex-col items-end">
        <Button
          onClick={() => void connect()}
          loading={status === 'connecting' || status === 'restoring'}
          data-testid="connect-wallet"
        >
          <Wallet className="size-4" aria-hidden />
          Connect wallet
        </Button>
        {error && (
          <p role="alert" className="mt-1 max-w-xs text-right text-xs text-red-700">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="relative" ref={menuRef}>
      <Button
        variant="secondary"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        data-testid="wallet-menu"
      >
        <span className="size-2 rounded-full bg-teal-500" aria-hidden />
        <span className="font-mono">{shortAddress(address)}</span>
        <ChevronDown className="size-4" aria-hidden />
      </Button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-2 w-64 rounded-xl border border-stone-200 bg-white p-2 shadow-lg"
        >
          <p className="px-3 py-2 text-xs text-stone-500">
            Connected with {walletName ?? 'wallet'}
            <span className="mt-1 block font-mono break-all text-stone-700">{address}</span>
          </p>
          <Link
            role="menuitem"
            href={`/profile/${address}`}
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-stone-100 focus-visible:bg-stone-100 focus-visible:outline-none"
          >
            <User className="size-4" aria-hidden /> My profile
          </Link>
          <a
            role="menuitem"
            href={explorer.address(address)}
            target="_blank"
            rel="noreferrer noopener"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-stone-100 focus-visible:bg-stone-100 focus-visible:outline-none"
          >
            <Wallet className="size-4" aria-hidden /> View on stellar.expert
          </a>
          <button
            role="menuitem"
            type="button"
            onClick={() => {
              setOpen(false);
              void disconnect();
            }}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-red-700 hover:bg-red-50 focus-visible:bg-red-50 focus-visible:outline-none"
          >
            <LogOut className="size-4" aria-hidden /> Disconnect
          </button>
        </div>
      )}
    </div>
  );
}
