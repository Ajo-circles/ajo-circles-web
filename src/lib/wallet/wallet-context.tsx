'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { config } from '../config';
import type { WalletAdapter } from './types';

type Status = 'restoring' | 'disconnected' | 'connecting' | 'connected';

export interface WalletContextValue {
  status: Status;
  address: string | null;
  walletName: string | null;
  error: string | null;
  connect: () => Promise<string | null>;
  disconnect: () => Promise<void>;
  /** Signs with the connected wallet on the configured network. */
  signTransaction: (xdr: string) => Promise<{ signedTxXdr: string; signerAddress?: string }>;
}

const WalletContext = createContext<WalletContextValue | null>(null);

async function loadAdapter(): Promise<WalletAdapter> {
  if (config.mockWallet) return (await import('./mock')).mockAdapter;
  return (await import('./kit')).kitAdapter;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('restoring');
  const [address, setAddress] = useState<string | null>(null);
  const [walletName, setWalletName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const adapter = useRef<Promise<WalletAdapter> | null>(null);
  const getAdapter = useCallback(() => (adapter.current ??= loadAdapter()), []);

  useEffect(() => {
    let cancelled = false;
    getAdapter()
      .then((a) => a.restore())
      .then((restored) => {
        if (cancelled) return;
        setAddress(restored?.address ?? null);
        setWalletName(restored?.walletName ?? null);
        setStatus(restored ? 'connected' : 'disconnected');
      })
      .catch(() => !cancelled && setStatus('disconnected'));
    return () => {
      cancelled = true;
    };
  }, [getAdapter]);

  const connect = useCallback(async () => {
    setStatus('connecting');
    setError(null);
    try {
      const connected = await (await getAdapter()).connect();
      setAddress(connected.address);
      setWalletName(connected.walletName);
      setStatus('connected');
      return connected.address;
    } catch (err) {
      // Wallets Kit rejects with plain `{ code, message }` objects, not Errors.
      const message =
        err instanceof Error
          ? err.message
          : err && typeof err === 'object' && 'message' in err
            ? String((err as { message: unknown }).message)
            : 'Could not connect a wallet';
      // Closing the picker is not an error worth showing.
      if (!/closed|cancel/i.test(message)) setError(message);
      setStatus(address ? 'connected' : 'disconnected');
      return null;
    }
  }, [getAdapter, address]);

  const disconnect = useCallback(async () => {
    await (await getAdapter()).disconnect();
    setAddress(null);
    setWalletName(null);
    setStatus('disconnected');
  }, [getAdapter]);

  const signTransaction = useCallback(
    async (xdr: string) => {
      if (!address) throw new Error('Connect a wallet first');
      return (await getAdapter()).signTransaction(xdr, {
        networkPassphrase: config.networkPassphrase,
        address,
      });
    },
    [address, getAdapter],
  );

  const value = useMemo(
    () => ({ status, address, walletName, error, connect, disconnect, signTransaction }),
    [status, address, walletName, error, connect, disconnect, signTransaction],
  );
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used inside <WalletProvider>');
  return ctx;
}
