'use client';

import Link from 'next/link';

import { shortAddress } from '@/lib/format';
import { useWallet } from '@/lib/wallet/wallet-context';

import { Badge } from './ui';

/** Short address that links to the member's profile and marks the viewer as "You". */
export function Address({ address, link = true }: { address: string; link?: boolean }) {
  const { address: me } = useWallet();
  const label = (
    <span className="font-mono text-sm" title={address}>
      {shortAddress(address, 5)}
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1.5">
      {link ? (
        <Link
          href={`/profile/${address}`}
          className="text-stone-800 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-teal-600"
          aria-label={`Profile of ${address}`}
        >
          {label}
        </Link>
      ) : (
        label
      )}
      {me === address && <Badge tone="teal">You</Badge>}
    </span>
  );
}
