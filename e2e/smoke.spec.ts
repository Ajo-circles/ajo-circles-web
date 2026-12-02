import { circleSummary, expect, mockApi, mockRpc, test } from './fixtures';

test.describe('smoke', () => {
  test('home shows the network badge, connected wallet and open circles', async ({
    page,
    wallet,
  }) => {
    await mockApi(page, {
      '/circles': {
        items: [circleSummary(), circleSummary({ id: '8', name: null, memberCount: 4 })],
        total: 2,
      },
      [`/wallets/${wallet.publicKey()}/circles`]: { items: [], total: 0 },
    });
    await page.goto('/');

    await expect(page.getByTestId('network-badge')).toHaveText(/Testnet/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Save together. Get paid in turn.',
    );
    // The E2E wallet restores itself, so the menu shows the short address.
    await expect(page.getByTestId('wallet-menu')).toContainText(wallet.publicKey().slice(0, 4));

    const open = page.getByTestId('open-circles');
    await expect(open.getByRole('link')).toHaveCount(2);
    await expect(open).toContainText('Balogun Market Traders');
    await expect(open).toContainText('Circle #8');
    await expect(open).toContainText('50 TUSDC every 1 week');
    await expect(page.getByText('You have not joined a circle yet')).toBeVisible();
  });

  test('skip link moves keyboard focus to the main content', async ({ page }) => {
    await mockApi(page, { '/circles': { items: [], total: 0 } });
    await page.goto('/roadmap');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await skip.press('Enter');
    await expect(page).toHaveURL(/#main$/);
  });

  test('shows an error state with retry when the API is down', async ({ page }) => {
    await page.route('http://api.ajo.test/**', (route) => route.abort());
    await page.goto('/');
    await expect(page.getByText('Could not load circles')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Try again' }).first()).toBeVisible();
  });

  test('create form validates input and guides wallet setup', async ({ page }) => {
    await mockApi(page, {});
    await mockRpc(page);
    await page.goto('/circles/new');

    await page.getByTestId('contribution').fill('0');
    await page.getByTestId('members-input').fill('1');
    await page.getByTestId('create-submit').click();

    await expect(page.getByText('Enter an amount above zero, up to 7 decimals.')).toBeVisible();
    await expect(page.getByText('Choose between 2 and 20 members.')).toBeVisible();
    await expect(page.getByTestId('members-input')).toHaveAttribute('aria-invalid', 'true');

    // A brand-new testnet key has no account yet: the setup checklist appears.
    const setup = page.getByTestId('account-setup');
    await expect(setup).toBeVisible();
    await expect(setup.getByRole('button', { name: 'Fund with Friendbot' })).toBeEnabled();
    await expect(setup.getByRole('button', { name: 'Add TUSDC trustline' })).toBeDisabled();
  });

  test('expired and unknown invites explain what to do', async ({ page }) => {
    await mockApi(page, {
      '/invites/old': { status: 410, body: { message: 'This invite has expired' } },
    });
    await page.goto('/join/old');
    await expect(page.getByText('This invite is no longer valid')).toBeVisible();
    await page.goto('/join/missing');
    await expect(page.getByText('Invite not found')).toBeVisible();
  });

  test('dashboard handles bad ids and RPC failures', async ({ page }) => {
    await mockApi(page, {});
    await page.goto('/circles/not-a-number');
    await expect(page.getByText('Invalid circle link')).toBeVisible();

    await mockRpc(page, { failAll: true });
    await page.goto('/circles/3');
    await expect(page.getByText('Could not load this circle')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  });

  test('profile shows the reliability score and circles', async ({ page, wallet }) => {
    const address = wallet.publicKey();
    await mockApi(page, {
      [`/wallets/${address}/reliability`]: {
        address,
        score: 92,
        grade: 'good',
        settledRounds: 12,
        onTime: 11,
        late: 1,
        missed: 0,
        circlesJoined: 2,
        payoutsReceived: 1,
        circles: [],
      },
      [`/wallets/${address}/circles`]: { items: [circleSummary({ status: 'ACTIVE' })], total: 1 },
    });
    await page.goto('/profile');
    await expect(page).toHaveURL(new RegExp(`/profile/${address}$`));
    await expect(page.getByRole('heading', { name: 'Your profile' })).toBeVisible();
    await expect(page.getByTestId('reliability-score')).toHaveText('92');
    await expect(page.getByRole('img', { name: 'Reliability score 92 out of 100' })).toBeVisible();
    await expect(page.getByText('Running')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in to manage reminders' })).toBeVisible();
  });

  test('roadmap shows the SEP-24 anchor deposit placeholder', async ({ page }) => {
    await page.goto('/roadmap');
    const button = page.getByRole('button', { name: 'Deposit via anchor (SEP-24)' });
    await expect(button).toBeVisible();
    await expect(button).toBeDisabled();
  });
});
