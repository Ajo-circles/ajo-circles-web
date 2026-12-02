/**
 * Definition of done, through the web app, on Stellar testnet:
 * three wallets create a circle, join it, contribute for a full round, and
 * the recipient receives the payout.
 *
 * Wallets are fresh keypairs signed in-browser by the E2E wallet adapter.
 * Every on-chain step (friendbot, trustline, faucet, create, join, start,
 * contribute, payout) goes through the same buttons a member would click.
 *
 *   E2E_API_URL=http://localhost:4000 pnpm e2e:testnet
 */
import { expect, test, type Browser, type Page } from '@playwright/test';
import { Asset, Keypair, rpc } from '@stellar/stellar-sdk';

const RPC_URL = process.env.E2E_RPC_URL ?? 'https://soroban-testnet.stellar.org';
const TUSDC_ISSUER =
  process.env.NEXT_PUBLIC_TUSDC_ISSUER ??
  'GB2CKQLGBFJE5UAGU7KYMZJAUIO5O5GC7YARA64X4KCZFFLBAJH7CEEE';
const CONTRIBUTION = 10n * 10_000_000n; // 10 TUSDC
const TX_TIMEOUT = 120_000;

async function walletPage(browser: Browser, kp: Keypair): Promise<Page> {
  const context = await browser.newContext();
  await context.addInitScript(
    (secret) => window.localStorage.setItem('ajo:e2e-secret', secret),
    kp.secret(),
  );
  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') {
      console.log(`[${kp.publicKey().slice(0, 6)} ${msg.type()}] ${msg.text()}`);
    }
  });
  page.on('pageerror', (err) =>
    console.log(`[${kp.publicKey().slice(0, 6)} pageerror] ${err.message}`),
  );
  return page;
}

async function tusdcBalance(address: string): Promise<bigint> {
  const server = new rpc.Server(RPC_URL);
  const res = await server.getAssetBalance(address, new Asset('TUSDC', TUSDC_ISSUER));
  return BigInt(res.balanceEntry?.amount ?? '0');
}

/** Walks the "Get your testnet wallet ready" checklist if it is shown. */
async function prepareWallet(page: Page): Promise<void> {
  const setup = page.getByTestId('account-setup');
  const steps = [
    { button: 'Fund with Friendbot', done: 'Fund with Friendbot: done.' },
    { button: 'Add TUSDC trustline', done: 'Add trustline: done.' },
    { button: 'Get free test TUSDC', done: 'Get test tokens: done.' },
  ];
  await expect(setup.or(page.getByTestId('balance'))).toBeVisible({ timeout: TX_TIMEOUT });
  for (const step of steps) {
    if (!(await setup.isVisible())) return;
    const button = setup.getByRole('button', { name: step.button });
    await expect(button).toBeEnabled({ timeout: TX_TIMEOUT });
    await button.click();
    await expect(page.getByText(step.done)).toBeVisible({ timeout: TX_TIMEOUT });
  }
  await expect(page.getByTestId('balance')).toBeVisible({ timeout: TX_TIMEOUT });
}

async function expectTxSuccess(page: Page, label: string): Promise<void> {
  const success = page.getByTestId('tx-success').filter({ hasText: `${label}: done.` });
  const failure = page.getByTestId('tx-error');
  await expect(success.or(failure)).toBeVisible({ timeout: TX_TIMEOUT });
  if (await failure.isVisible()) throw new Error(`${label} failed: ${await failure.innerText()}`);
  await expect(success.getByRole('link', { name: /stellar\.expert/ })).toHaveAttribute(
    'href',
    /stellar\.expert\/explorer\/testnet\/tx\/[0-9a-f]{64}/,
  );
}

test('three wallets run a full round and the recipient is paid', async ({ browser }) => {
  const [alice, bob, carol] = [Keypair.random(), Keypair.random(), Keypair.random()];
  const name = `E2E circle ${new Date().toISOString().slice(0, 16)}`;

  // 1. Alice prepares her wallet and creates a 3-member circle, taking the first seat.
  const a = await walletPage(browser, alice);
  await a.goto('/circles/new');
  await prepareWallet(a);
  await a.getByLabel('Circle name (optional)').fill(name);
  await a.getByTestId('contribution').fill('10');
  await a.getByTestId('members-input').fill('3');
  await a.getByTestId('create-submit').click();
  await a.waitForURL(/\/circles\/\d+$/, { timeout: 3 * TX_TIMEOUT });
  const circlePath = new URL(a.url()).pathname;
  await expect(a.getByTestId('members')).toContainText('You');

  // 2. Alice creates an invite link (signs a SEP-10-style challenge).
  await a.getByTestId('create-invite').click();
  const inviteUrl = await a.getByTestId('invite-url').inputValue({ timeout: TX_TIMEOUT });
  expect(inviteUrl).toMatch(/\/join\/[\w-]{12}$/);
  const invitePath = new URL(inviteUrl).pathname;

  // 3. Bob and Carol open the invite, set up their wallets and join.
  const others: Page[] = [];
  for (const kp of [bob, carol]) {
    const p = await walletPage(browser, kp);
    await p.goto(invitePath);
    await expect(p.getByTestId('invite-title')).toBeVisible({ timeout: TX_TIMEOUT });
    await prepareWallet(p);
    await p.getByTestId('join').click();
    // A successful join navigates straight to the dashboard, so the success
    // message may never be observable; wait for the dashboard or an error.
    const joinError = p.getByTestId('tx-error');
    await expect(p.getByTestId('members').or(joinError)).toBeVisible({ timeout: TX_TIMEOUT });
    if (await joinError.isVisible()) throw new Error(`Join failed: ${await joinError.innerText()}`);
    await expect(p).toHaveURL(new RegExp(`${circlePath}$`));
    await expect(p.getByTestId('members')).toContainText('You');
    others.push(p);
  }
  const [b, c] = others as [Page, Page];

  // 4. The circle is full; Alice starts it.
  await a.reload();
  await a.getByTestId('start').click();
  await expectTxSuccess(a, 'Start circle');
  await expect(a.getByTestId('next-recipient')).toContainText('You', { timeout: TX_TIMEOUT });

  // 5. Everyone contributes for round 1.
  for (const p of [a, b, c]) {
    await p.reload();
    await p.getByTestId('contribute').click();
    await expectTxSuccess(p, 'Contribute');
    await expect(p.getByTestId('paid-this-round')).toBeVisible({ timeout: TX_TIMEOUT });
  }

  // 6. Carol releases the payout; Alice, first in the queue, receives the pot.
  const before = await tusdcBalance(alice.publicKey());
  await c.reload();
  await c.getByTestId('payout').click();
  await expectTxSuccess(c, 'Payout');
  const after = await tusdcBalance(alice.publicKey());
  expect(after - before).toBe(3n * CONTRIBUTION);

  // 7. The dashboard shows round 1 paid and moves on to Bob.
  await a.reload();
  await expect(a.getByTestId('round-0')).toContainText('Paid out', { timeout: TX_TIMEOUT });
  await expect(a.getByTestId('next-recipient')).not.toContainText('You');
  console.log(`✔ core flow passed: ${a.url()}`);
});
