import { defineConfig, devices } from '@playwright/test';

/**
 * Smoke tests: no network. The API and Stellar RPC are mocked per test with
 * page.route, and the wallet is the E2E keypair signer.
 */
const PORT = 3200;

export default defineConfig({
  testDir: './e2e',
  testMatch: /smoke\.spec\.ts/,
  fullyParallel: true,
  // The dev server compiles each route on first request.
  expect: { timeout: 15_000 },
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    // PW_CHANNEL=chrome uses your installed Chrome instead of downloading Chromium.
    channel: process.env.PW_CHANNEL,
  },
  projects: [
    { name: 'smoke', use: { ...devices['Desktop Chrome'], channel: process.env.PW_CHANNEL } },
    { name: 'smoke-mobile', use: { ...devices['Pixel 7'], channel: process.env.PW_CHANNEL } },
  ],
  webServer: {
    command: `pnpm exec next dev --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      NEXT_DIST_DIR: '.next-e2e-smoke',
      NEXT_PUBLIC_E2E_MOCK_WALLET: 'true',
      NEXT_PUBLIC_API_URL: 'http://api.ajo.test',
      NEXT_PUBLIC_STELLAR_RPC_URL: 'http://rpc.ajo.test',
      NEXT_PUBLIC_FRIENDBOT_URL: 'http://friendbot.ajo.test',
    },
  },
});
