'use client';

import type { StellarWalletsKit as Kit } from '@creit.tech/stellar-wallets-kit/sdk';

import { readStored, writeStored, type WalletAdapter } from './types';

let kitPromise: Promise<typeof Kit> | null = null;

/** Loads and initialises Stellar Wallets Kit once, in the browser only. */
function loadKit(): Promise<typeof Kit> {
  kitPromise ??= (async () => {
    const [
      { StellarWalletsKit },
      { VarialModule },
      { xBullModule },
      { AlbedoModule },
      { LobstrModule },
      types,
    ] = await Promise.all([
      import('@creit.tech/stellar-wallets-kit/sdk'),
      // Freighter is now published as Varial; the module covers both.
      import('@creit.tech/stellar-wallets-kit/modules/varial'),
      import('@creit.tech/stellar-wallets-kit/modules/xbull'),
      import('@creit.tech/stellar-wallets-kit/modules/albedo'),
      import('@creit.tech/stellar-wallets-kit/modules/lobstr'),
      import('@creit.tech/stellar-wallets-kit/types'),
    ]);
    StellarWalletsKit.init({
      modules: [new VarialModule(), new xBullModule(), new AlbedoModule(), new LobstrModule()],
      network: types.Networks.TESTNET,
      authModal: { showInstallLabel: true },
    });
    return StellarWalletsKit;
  })();
  return kitPromise;
}

export const kitAdapter: WalletAdapter = {
  async connect() {
    const kit = await loadKit();
    const { address } = await kit.authModal();
    const selected = kit.selectedModule;
    const connected = { address, walletName: selected.productName, walletId: selected.productId };
    writeStored(connected);
    return connected;
  },

  async restore() {
    const stored = readStored();
    if (!stored?.walletId) return null;
    const kit = await loadKit();
    try {
      kit.setWallet(stored.walletId);
    } catch {
      writeStored(null);
      return null;
    }
    // Trust the stored address; the wallet re-confirms on the next signature.
    return { address: stored.address, walletName: stored.walletName };
  },

  async disconnect() {
    writeStored(null);
    const kit = await loadKit();
    await kit.disconnect().catch(() => undefined);
  },

  async signTransaction(xdr, opts) {
    const kit = await loadKit();
    return kit.signTransaction(xdr, opts);
  },
};
