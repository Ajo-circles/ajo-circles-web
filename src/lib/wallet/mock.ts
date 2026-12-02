'use client';

/**
 * E2E ONLY. Signs with a testnet keypair that Playwright writes to
 * localStorage. Loaded only when NEXT_PUBLIC_E2E_MOCK_WALLET=true, so it is
 * absent from normal builds.
 */
import { Keypair, TransactionBuilder } from '@stellar/stellar-sdk';

import type { WalletAdapter } from './types';

export const E2E_SECRET_KEY = 'ajo:e2e-secret';

function keypair(): Keypair {
  const secret = window.localStorage.getItem(E2E_SECRET_KEY);
  if (!secret) throw new Error('E2E wallet: no secret in localStorage');
  return Keypair.fromSecret(secret);
}

export const mockAdapter: WalletAdapter = {
  async connect() {
    return { address: keypair().publicKey(), walletName: 'E2E test wallet' };
  },
  async restore() {
    try {
      return { address: keypair().publicKey(), walletName: 'E2E test wallet' };
    } catch {
      return null;
    }
  },
  async disconnect() {},
  async signTransaction(xdr, { networkPassphrase }) {
    const kp = keypair();
    const tx = TransactionBuilder.fromXDR(xdr, networkPassphrase);
    tx.sign(kp);
    return { signedTxXdr: tx.toXDR(), signerAddress: kp.publicKey() };
  },
};
