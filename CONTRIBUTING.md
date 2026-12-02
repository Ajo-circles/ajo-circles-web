# Contributing to ajo-circles-web

Thanks for helping build Ajo Circles! This repo holds the Next.js web app (TypeScript). The project is split into three repos: `ajo-circles-contracts`, `ajo-circles-api` and `ajo-circles-web`.

## Setup

```bash
pnpm install               # also builds the generated contract bindings
cp .env.example .env.local # testnet defaults; point NEXT_PUBLIC_API_URL at your API
pnpm dev                   # http://localhost:3000
```

Before pushing, run:

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm e2e
```

`pnpm e2e` runs the hermetic Playwright smoke suite. `pnpm e2e:testnet` runs the full three-wallet flow on testnet and needs the API running.

## Claiming an issue

1. Pick an open issue. Issues labelled `good first issue` are scoped for a first contribution. Complexity labels (`Trivial`, `Medium`, `High`) are rough effort guides.
2. Comment on the issue saying you would like to work on it and briefly how you plan to approach it. If you found it through the Drips Wave program, apply through Drips as well.
3. Wait for a maintainer to assign it to you before starting, so two people do not work on the same thing.
4. Open a draft PR early. If an assigned issue has no activity for 7 days, a maintainer may unassign it; just comment if you need more time.
5. Work on one assigned issue at a time unless a maintainer says otherwise.

## Branches

Branch from `main` and name the branch after its type and issue: `feat/12-commit-reveal-order`, `fix/31-indexer-cursor`, `docs/7-threat-model`. Keep branches focused on a single issue and rebase on `main` before asking for review.

## Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<optional scope>): <summary in the imperative, lower case>

<optional body: what and why>

Closes #<issue>
```

Types: `feat`, `fix`, `docs`, `test`, `refactor`, `perf`, `build`, `ci`, `chore`. Mark breaking changes with `!` (`feat(circle)!: rename payout to release`) and explain them in a `BREAKING CHANGE:` footer. Prefer several small commits that each build and pass tests over one large commit.

## Code style

- Every data view handles loading, error and empty states.
- Every interactive element is reachable and usable with the keyboard, has a visible focus style and an accessible name.
- Transactions report pending, success (with a stellar.expert link) and readable failures through `useTx` and `<TxStatus>`.
- Contract calls go through the generated bindings in `packages/circle-bindings`; never hand-build contract invocations.

## Tests

Pure logic gets Vitest tests (`*.test.ts`). User-facing flows get a Playwright smoke test with the API and RPC mocked (see `e2e/fixtures.ts`).

## Pull request checklist

- [ ] Linked issue in the description with `Closes #N`
- [ ] Tests added or updated for the change
- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm e2e` pass locally
- [ ] Docs (README, comments, `.env.example`) updated if behaviour or configuration changed
- [ ] Commits follow Conventional Commits
- [ ] No secrets, private keys or personal data in code, fixtures or logs

## Conduct

By participating you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
