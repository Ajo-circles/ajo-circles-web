import { defineConfig, devices } from '@playwright/test';

/**
 * Core flow on Stellar testnet with three keypair-backed wallets.
 * Needs the Ajo API running (E2E_API_URL, default http://localhost:4000)
 * with its faucet enabled. Takes a few minutes.
 *
 *   pnpm e2e:testnet
 */
const PORT = Number(process.env.E2E_WEB_PORT ?? 3300);

export default defineConfig({
  testDir: './e2e',
  testMatch: /\.testnet\.spec\.ts/,
  timeout: 15 * 60_000,
  expect: { timeout: 90_000 },
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    channel: process.env.PW_CHANNEL,
  },
  webServer: {
    command: `pnpm exec next dev --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 180_000,
    env: {
      NEXT_DIST_DIR: '.next-e2e-testnet',
      NEXT_PUBLIC_E2E_MOCK_WALLET: 'true',
      NEXT_PUBLIC_API_URL: process.env.E2E_API_URL ?? 'http://localhost:4000',
    },
  },
});
