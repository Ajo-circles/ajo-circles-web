# Issue backlog: ajo-circles-web

Draft issues for maintainers to review and post. Each has context, acceptance criteria, likely files and a complexity estimate (Trivial / Medium / High).

---

### 1. Deposit local currency through a SEP-24 anchor

**Complexity:** High · **Labels:** `stellar`, `anchor`, `enhancement`

**Context.** The "Deposit via anchor (SEP-24)" button is a disabled placeholder. Members should be able to top up USDC from a bank or mobile-money account through a Stellar anchor without leaving the app.

**Acceptance criteria**

- [ ] Discover the anchor from its `stellar.toml`, authenticate with SEP-10 using the connected wallet, and open the SEP-24 interactive deposit in a popup or iframe.
- [ ] Poll the transaction status and show pending, completed or failed with a readable message.
- [ ] Works against the SDF testnet anchor (`testanchor.stellar.org`).
- [ ] The placeholder button is replaced only when the anchor is configured (`NEXT_PUBLIC_ANCHOR_DOMAIN`).
- [ ] Playwright smoke test with the anchor endpoints mocked.

**Files likely touched:** `src/components/anchor-deposit-button.tsx`, new `src/lib/anchor/*`, `src/lib/config.ts`, `.env.example`, `e2e/smoke.spec.ts`

---

### 2. Withdraw the pot to local currency (SEP-24)

**Complexity:** High · **Labels:** `stellar`, `anchor`, `enhancement`

**Context.** After receiving a payout, a member should be able to cash out to a bank or mobile-money account in the same flow.

**Acceptance criteria**

- [ ] "Cash out" action on the dashboard once the member has received a payout, using the SEP-24 withdraw flow.
- [ ] The wallet signs the payment to the anchor; the UI shows each status the anchor reports.
- [ ] Shares the anchor module from issue 1.

**Files likely touched:** `src/app/circles/[id]/circle-dashboard.tsx`, `src/lib/anchor/*`

---

### 3. Accessible in-app wallet picker

**Complexity:** Medium · **Labels:** `accessibility`, `wallets`

**Context.** The Stellar Wallets Kit modal does not close on Escape, and focus is not returned to the trigger when it closes. Keyboard and screen-reader users can get stuck.

**Acceptance criteria**

- [ ] Our own dialog lists the kit's supported wallets (`StellarWalletsKit.refreshSupportedWallets()`), shows install links for unavailable ones, and calls `setWallet` + `getAddress` on selection.
- [ ] Focus is trapped while open, Escape closes it, focus returns to the Connect button, and the dialog has an accessible name.
- [ ] Playwright test drives the dialog with the keyboard only.

**Files likely touched:** new `src/components/wallet-dialog.tsx`, `src/lib/wallet/kit.ts`, `src/components/wallet-button.tsx`, `e2e/smoke.spec.ts`

---

### 4. Translations, starting with Yoruba and Nigerian Pidgin

**Complexity:** High · **Labels:** `i18n`, `enhancement`

**Context.** The people who run ajo and esusu groups often prefer to read in their own language. All UI text is English and hard-coded.

**Acceptance criteria**

- [ ] Set up an i18n library compatible with the App Router; move every user-facing string into message files.
- [ ] Ship `en`, `yo` and `pcm` with a language switcher that remembers the choice.
- [ ] Amounts and dates use the selected locale's formatting.
- [ ] Contributing guide explains how to add a language.

**Files likely touched:** `src/app/layout.tsx`, every component with text, new `messages/*.json`, `src/lib/format.ts`, `CONTRIBUTING.md`

---

### 5. Let organisers rename a circle

**Complexity:** Trivial · **Labels:** `good first issue`, `enhancement`

**Context.** The name and description can only be set while creating the circle. The API already supports `PATCH /circles/:id/metadata` for the admin.

**Acceptance criteria**

- [ ] The circle admin sees an "Edit details" button on the dashboard that opens an inline form.
- [ ] Saving signs in if needed, calls the API, and refreshes the title.
- [ ] Validation matches the API (name up to 60 characters, description up to 280).

**Files likely touched:** `src/app/circles/[id]/circle-dashboard.tsx`, new `src/components/edit-circle-form.tsx`, `src/lib/api.ts`

---

### 6. Contribution history with transaction links

**Complexity:** Medium · **Labels:** `enhancement`

**Context.** The timeline shows who has paid the current round but not when each member paid, whether it was late, or the transaction.

**Acceptance criteria**

- [ ] Expanding a round in the timeline lists every contribution and default from the API with time, on-time/late badge, amount and a stellar.expert link.
- [ ] Works with the keyboard (disclosure button with `aria-expanded`).
- [ ] Empty state for rounds with no contributions yet.

**Files likely touched:** `src/components/round-timeline.tsx`, `src/lib/schedule.ts`, `src/lib/schedule.test.ts`

---

### 7. Installable app with deadline notifications

**Complexity:** Medium · **Labels:** `pwa`, `enhancement`

**Context.** Most members will use a phone. An installable web app with a home-screen icon and a "contribution due" notification would beat email for many of them.

**Acceptance criteria**

- [ ] Web app manifest, icons and a service worker that caches the app shell (never API or RPC responses).
- [ ] Opt-in browser notification for the member's next deadline in circles they belong to.
- [ ] Lighthouse PWA checks pass.

**Files likely touched:** new `src/app/manifest.ts`, `public/*`, new `src/lib/notifications.ts`, `src/app/layout.tsx`

---

### 8. Dark mode

**Complexity:** Trivial · **Labels:** `good first issue`, `ui`

**Context.** The UI only has a light theme.

**Acceptance criteria**

- [ ] Follows `prefers-color-scheme` with a manual toggle stored in localStorage.
- [ ] Every page keeps WCAG AA contrast in both themes (checked with axe, see issue 11).

**Files likely touched:** `src/app/globals.css`, `src/components/header.tsx`, `src/components/ui.tsx`

---

### 9. Detect a wallet on the wrong network

**Complexity:** Medium · **Labels:** `wallets`, `ux`

**Context.** If Freighter is set to mainnet while the app uses testnet, signing fails with a cryptic error.

**Acceptance criteria**

- [ ] After connecting and before each signature, compare `StellarWalletsKit.getNetwork()` with the app's network passphrase where the wallet supports it.
- [ ] On mismatch, show a banner explaining how to switch networks in that wallet and block signing.
- [ ] Unit test for the comparison logic; smoke test with the mock wallet reporting mainnet.

**Files likely touched:** `src/lib/wallet/*`, `src/components/header.tsx`, `src/hooks/use-tx.ts`

---

### 10. Generate API types from the OpenAPI spec

**Complexity:** Medium · **Labels:** `dx`

**Context.** `src/lib/api.ts` hand-writes the response types for `ajo-circles-api`. They can drift silently.

**Acceptance criteria**

- [ ] `pnpm api:types` generates types from the API's `openapi.json` (see the API repo's OpenAPI export issue) with `openapi-typescript`.
- [ ] `src/lib/api.ts` uses the generated types; hand-written interfaces removed.
- [ ] CI fails if generated types are out of date.

**Files likely touched:** `src/lib/api.ts`, new `src/lib/api-schema.d.ts`, `package.json`, `.github/workflows/ci.yml`

---

### 11. Automated accessibility checks

**Complexity:** Medium · **Labels:** `accessibility`, `testing`

**Context.** Pages are built to be keyboard accessible, but nothing checks it automatically.

**Acceptance criteria**

- [ ] Add `@axe-core/playwright` to the smoke suite and assert no serious or critical violations on home, create, dashboard (mocked), join and profile.
- [ ] Fix anything it finds.

**Files likely touched:** `e2e/smoke.spec.ts`, `e2e/fixtures.ts`, components as needed

---

### 12. Component tests for dashboard action states

**Complexity:** Medium · **Labels:** `testing`

**Context.** The dashboard picks different actions for outsiders, members, admins, paid and unpaid members across four circle statuses. Only the testnet flow covers them today.

**Acceptance criteria**

- [ ] Extract the action-selection logic into a pure function (inputs: status, membership, admin, paid, due) and unit test every combination.
- [ ] React Testing Library tests render the actions card for at least open, active-unpaid, active-paid-and-due and completed states with mocked hooks.

**Files likely touched:** `src/app/circles/[id]/circle-dashboard.tsx`, new `src/app/circles/[id]/actions.ts`, new tests, `vitest.config.mts`

---

### 13. QR code for invite links

**Complexity:** Trivial · **Labels:** `good first issue`, `enhancement`

**Context.** Groups often meet in person. Scanning a QR code is easier than sharing a long link.

**Acceptance criteria**

- [ ] After creating an invite, show a QR code of the URL with a download button.
- [ ] The QR image has alt text and the link stays copyable.

**Files likely touched:** `src/components/invite-panel.tsx`, `package.json`

---

### 14. Show amounts in local currency

**Complexity:** Medium · **Labels:** `enhancement`, `ux`

**Context.** Members think in naira, cedis or shillings. Showing "≈ ₦15,500" next to "10 USDC" makes the terms clearer.

**Acceptance criteria**

- [ ] User picks a display currency (saved locally); amounts show an approximate local value next to USDC.
- [ ] Rates come from a configurable source, cached for 10 minutes, with a clear "approximate" label and graceful fallback when unavailable.
- [ ] No local-currency value is ever used in a transaction.

**Files likely touched:** new `src/lib/fx.ts`, `src/lib/format.ts`, `src/components/*`

---

### 15. Load Stellar Wallets Kit only when needed

**Complexity:** Medium · **Labels:** `performance`

**Context.** The wallet provider imports the kit on every page load to restore the session, which adds its modules (and their dependencies) to the critical path even for visitors who never connect.

**Acceptance criteria**

- [ ] Restoring a saved session no longer imports the kit; it is loaded on the first connect or signature.
- [ ] Bundle report (for example `@next/bundle-analyzer`) committed before and after, with the reduction noted in the PR.
- [ ] No behaviour change in the smoke or testnet suites.

**Files likely touched:** `src/lib/wallet/kit.ts`, `src/lib/wallet/wallet-context.tsx`, `next.config.ts`

---

### 16. Prompt to release a due payout

**Complexity:** Trivial · **Labels:** `good first issue`, `ux`

**Context.** When a round is due, the payout button is in the actions card, which members may not scroll to on a phone.

**Acceptance criteria**

- [ ] When the current round is due, a banner at the top of the dashboard says so and offers the same "Release payout" action.
- [ ] Banner is announced politely to screen readers and disappears after success.

**Files likely touched:** `src/app/circles/[id]/circle-dashboard.tsx`

---

### 17. Run the testnet core flow nightly

**Complexity:** Medium · **Labels:** `ci`, `testing`

**Context.** `pnpm e2e:testnet` proves the whole flow works but only runs when someone triggers it manually.

**Acceptance criteria**

- [ ] Scheduled workflow (nightly) runs the testnet spec against a deployed API (`E2E_API_URL` secret).
- [ ] Failures open or update a single tracking issue with the Playwright report attached.
- [ ] Friendbot rate limits are handled with retries.

**Files likely touched:** new `.github/workflows/nightly.yml`, `e2e/core-flow.testnet.spec.ts`

---

### 18. Error reporting with personal data scrubbed

**Complexity:** Medium · **Labels:** `observability`, `privacy`

**Context.** Errors such as failed simulations only reach the browser console, so we never hear about them.

**Acceptance criteria**

- [ ] Opt-in error reporting (for example Sentry) enabled by env var; disabled by default.
- [ ] Wallet addresses, emails, invite codes and JWTs are scrubbed before sending.
- [ ] `useTx` failures include the contract error name and the call label, nothing else.

**Files likely touched:** `src/hooks/use-tx.ts`, new `src/lib/telemetry.ts`, `next.config.ts`, `.env.example`

---

### 19. Real screenshots in the README

**Complexity:** Trivial · **Labels:** `good first issue`, `docs`

**Context.** The README has screenshot placeholders.

**Acceptance criteria**

- [ ] A Playwright script (`pnpm screenshots`) captures home, create, dashboard, join and profile at desktop and mobile widths using mocked data.
- [ ] Images committed under `docs/screenshots/` and linked from the README.

**Files likely touched:** new `e2e/screenshots.spec.ts`, `docs/screenshots/*`, `README.md`, `package.json`
