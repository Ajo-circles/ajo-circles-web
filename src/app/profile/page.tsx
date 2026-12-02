'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { EmptyState, LoadingState } from '@/components/states';
import { Button } from '@/components/ui';
import { useWallet } from '@/lib/wallet/wallet-context';

/** Sends the connected wallet to its own profile page. */
export default function MyProfilePage() {
  const router = useRouter();
  const { address, status, connect } = useWallet();

  useEffect(() => {
    if (address) router.replace(`/profile/${address}`);
  }, [address, router]);

  if (status === 'restoring' || address) return <LoadingState label="Opening your profile…" />;
  return (
    <EmptyState
      title="Connect a wallet to see your profile"
      action={
        <Button onClick={() => void connect()} loading={status === 'connecting'}>
          Connect wallet
        </Button>
      }
    >
      Your profile shows your reliability score and every circle you belong to.
    </EmptyState>
  );
}
