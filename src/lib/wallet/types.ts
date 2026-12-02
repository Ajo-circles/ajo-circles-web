export interface ConnectedWallet {
  address: string;
  walletName: string;
}

export interface WalletAdapter {
  /** Opens the wallet picker (or connects the E2E signer). */
  connect(): Promise<ConnectedWallet>;
  /** Restores the last session without prompting, if possible. */
  restore(): Promise<ConnectedWallet | null>;
  disconnect(): Promise<void>;
  signTransaction(
    xdr: string,
    opts: { networkPassphrase: string; address: string },
  ): Promise<{ signedTxXdr: string; signerAddress?: string }>;
}

export const STORAGE_KEY = 'ajo:wallet';

export function readStored(): (ConnectedWallet & { walletId?: string }) | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ConnectedWallet & { walletId?: string }) : null;
  } catch {
    return null;
  }
}

export function writeStored(value: (ConnectedWallet & { walletId?: string }) | null): void {
  try {
    if (value) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable: session-only connection */
  }
}
