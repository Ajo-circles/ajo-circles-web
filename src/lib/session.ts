'use client';

import { useCallback } from 'react';

import { api, type Session } from './api';
import { useWallet } from './wallet/wallet-context';

const key = (address: string) => `ajo:session:${address}`;

function readSession(address: string): Session | null {
  try {
    const raw = window.sessionStorage.getItem(key(address));
    if (!raw) return null;
    const session = JSON.parse(raw) as Session;
    return Date.parse(session.expiresAt) - Date.now() > 60_000 ? session : null;
  } catch {
    return null;
  }
}

function writeSession(session: Session): void {
  try {
    window.sessionStorage.setItem(key(session.account), JSON.stringify(session));
  } catch {
    /* storage unavailable: the user signs again next time */
  }
}

/**
 * API sign-in (SEP-10 style). `getToken` reuses a cached JWT or asks the
 * wallet to sign a challenge transaction. Nothing is submitted on-chain.
 */
export function useSession() {
  const { address, signTransaction } = useWallet();

  const getToken = useCallback(async (): Promise<string> => {
    if (!address) throw new Error('Connect a wallet first');
    const cached = readSession(address);
    if (cached) return cached.token;
    const challenge = await api.challenge(address);
    const { signedTxXdr } = await signTransaction(challenge.transaction);
    const session = await api.verify(signedTxXdr);
    writeSession(session);
    return session.token;
  }, [address, signTransaction]);

  const isSignedIn = useCallback(() => Boolean(address && readSession(address)), [address]);

  return { getToken, isSignedIn };
}
