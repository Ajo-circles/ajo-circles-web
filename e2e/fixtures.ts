import { type Page, type Route, test as base } from '@playwright/test';
import { Keypair } from '@stellar/stellar-sdk';

export const API = 'http://api.ajo.test';
export const RPC = 'http://rpc.ajo.test';

export const circleSummary = (overrides: Record<string, unknown> = {}) => ({
  id: '7',
  contractId: 'CBG72AWLFSARFQ3D45ZLSDLCVPKE6HKJXJ6ELPUYX5QCDHSKRI2F32KI',
  name: 'Balogun Market Traders',
  description: null,
  admin: 'GDQ3KGAULUTGZRSOSXE4QKDAZX55X3UN6BGSZDUZANYFWS4FGHVMCQKR',
  token: 'CAATWVLVLRNQDVKTFACR53QRMF2A7A5DV2RPWCEQSBKN5LRUIINCCV5A',
  contributionAmount: '500000000',
  collateralAmount: '500000000',
  periodSecs: 604800,
  maxMembers: 5,
  memberCount: 2,
  payoutOrder: 'JOIN_ORDER',
  status: 'OPEN',
  currentRound: 0,
  nextDeadline: null,
  nextRecipient: null,
  createdAt: '2026-12-01T10:00:00.000Z',
  startedAt: null,
  closedAt: null,
  ...overrides,
});

type Json = Record<string, unknown> | unknown[];

/** Routes API paths to canned JSON; anything unmatched returns 404. */
export async function mockApi(
  page: Page,
  routes: Record<string, Json | { status: number; body: Json }>,
) {
  await page.route(`${API}/**`, async (route: Route) => {
    const url = new URL(route.request().url());
    const key = `${route.request().method()} ${url.pathname}`;
    const hit = routes[key] ?? routes[url.pathname];
    if (!hit) return route.fulfill({ status: 404, json: { message: 'Not found' } });
    if ('status' in hit && 'body' in hit) {
      return route.fulfill({ status: hit.status as number, json: hit.body });
    }
    return route.fulfill({ status: 200, json: hit });
  });
}

/**
 * Stellar RPC stub: every account is unfunded, and contract simulations
 * fail unless `simulateOk` is set. Enough for hermetic UI tests.
 */
export async function mockRpc(page: Page, { failAll = false } = {}) {
  await page.route(`${RPC}/**`, async (route) => {
    const body = route.request().postDataJSON() as { id: number; method: string };
    if (failAll) return route.fulfill({ status: 503, body: 'unavailable' });
    if (body.method === 'getLedgerEntries') {
      return route.fulfill({
        json: { jsonrpc: '2.0', id: body.id, result: { entries: [], latestLedger: 100 } },
      });
    }
    return route.fulfill({
      json: {
        jsonrpc: '2.0',
        id: body.id,
        error: { code: -32601, message: `${body.method} not mocked` },
      },
    });
  });
}

/** A page whose E2E wallet is a fresh random keypair. */
export const test = base.extend<{ wallet: Keypair }>({
  wallet: async ({}, use) => use(Keypair.random()),
  page: async ({ page, wallet }, use) => {
    await page.addInitScript(
      (secret) => window.localStorage.setItem('ajo:e2e-secret', secret),
      wallet.secret(),
    );
    await use(page);
  },
});

export { expect } from '@playwright/test';
