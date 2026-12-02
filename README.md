<!--
Suggested GitHub description:
  Web app for Ajo Circles: start, join and run rotating savings circles (ajo, esusu, ROSCA) on Stellar Soroban with any Stellar wallet.
Suggested topics:
  stellar, soroban, nextjs, react, stellar-wallets-kit, freighter, rosca, savings, financial-inclusion, usdc, drips-wave
-->

# Ajo Circles: web

**Start a savings circle, invite your group, and let a Soroban contract collect and pay out in USDC, from any Stellar wallet.**

The other two repos are `ajo-circles-contracts` (the Soroban `circle` contract) and `ajo-circles-api` (indexer and REST API).

## The problem

Rotating savings groups (ajo and esusu in Nigeria, susu in Ghana, chama in Kenya, tanda in Mexico) are how hundreds of millions of people save. They depend on one trusted collector, run on paper records, and fall apart when someone defaults. Members at the end of the queue carry the most risk.

## Why Stellar and Soroban

- **No collector to trust.** The contract holds contributions and collateral and pays each member in turn. Anyone can trigger a due payout; nobody can redirect it.
- **Stable and cheap.** Contributions are USDC and cost a fraction of a cent to send, so weekly circles of a few dollars still make sense.
- **Bridges to local money.** Stellar anchors (SEP-24) connect USDC to bank and mobile-money accounts. The "Deposit via anchor" button is a placeholder for that flow on the roadmap.
- **Any wallet.** Stellar Wallets Kit connects Freighter, xBull, Albedo and Lobstr through one interface.

## Architecture

```mermaid
flowchart LR
  subgraph Web["ajo-circles-web (this repo)"]
    PAGES["App Router pages<br/>home · create · dashboard · join · profile · roadmap"]
    Q["TanStack Query"]
    B["circle-bindings<br/>generated TS client"]
    WK["Stellar Wallets Kit"]
  end
  W["Freighter · xBull · Albedo · Lobstr"]
  RPC["Stellar RPC"]
  C["circle contract"]
  API["ajo-circles-api"]
  PAGES --> Q
  Q -- "reads: simulate" --> B --> RPC --> C
  PAGES -- "writes: sign and send" --> B
  B -- "signTransaction" --> WK --> W
  Q -- "history, invites, scores" --> API
```

Current state (circle, current round, your status) is read straight from the contract through the generated bindings. History, names, invites and reliability scores come from the API. Each transaction shows pending ("Confirm in your wallet…", "Submitting to Stellar…"), success with a stellar.expert link, or a readable error mapped from the contract's error codes.

## Features

- **Create a circle**: currency (TUSDC or Circle testnet USDC), contribution, round length (from a 5-minute demo up to monthly), 2 to 20 members, collateral, join order or shuffled.
- **Join through an invite link**: a checklist funds the account with Friendbot, adds the token trustline and claims test TUSDC, then joins.
- **Circle dashboard**: round timeline, who has paid, next recipient with a live countdown, Contribute now, Release payout, Start, Leave, Close.
- **Profile**: reliability score, circle history and reminder email settings.
- **Testnet badge** in the header on every page, loading, error and empty states for every data view, keyboard-accessible controls, and a layout that works at phone width.

## Quickstart

Requires Node 20+ and pnpm. The app talks to the live testnet contract; run `ajo-circles-api` for lists, invites and scores.

```bash
pnpm install                 # also builds the generated contract bindings
cp .env.example .env.local   # testnet defaults
pnpm dev                     # http://localhost:3000
```

## Testing

```bash
pnpm test           # Vitest: amount formatting, error mapping, round timeline, form validation
pnpm e2e            # Playwright smoke suite, desktop and mobile; API and RPC mocked, no network
pnpm e2e:testnet    # Full core flow on testnet (needs the API running; takes a few minutes)
```

`pnpm e2e:testnet` is the definition of done: three fresh wallets, each signing in the browser through an E2E-only keypair wallet, fund themselves, create a circle, join it through an invite link, start it, contribute for a full round and release the payout. The test then checks on-chain that the recipient's balance went up by the pot. The mock wallet only exists in builds made with `NEXT_PUBLIC_E2E_MOCK_WALLET=true`.

Set `PW_CHANNEL=chrome` to use your installed Chrome instead of downloading Chromium.

## Testnet deployment

|                           | Address                                                                                                                                                                 |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `circle` contract         | [`CBG72AWLFSARFQ3D45ZLSDLCVPKE6HKJXJ6ELPUYX5QCDHSKRI2F32KI`](https://stellar.expert/explorer/testnet/contract/CBG72AWLFSARFQ3D45ZLSDLCVPKE6HKJXJ6ELPUYX5QCDHSKRI2F32KI) |
| TUSDC (SAC)               | [`CAATWVLVLRNQDVKTFACR53QRMF2A7A5DV2RPWCEQSBKN5LRUIINCCV5A`](https://stellar.expert/explorer/testnet/contract/CAATWVLVLRNQDVKTFACR53QRMF2A7A5DV2RPWCEQSBKN5LRUIINCCV5A) |
| Circle testnet USDC (SAC) | [`CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`](https://stellar.expert/explorer/testnet/contract/CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA) |

## Screenshots

| Home                                                  | Create a circle                                         | Circle dashboard                                           | Profile                                                  |
| ----------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------- |
| _screenshot placeholder: `docs/screenshots/home.png`_ | _screenshot placeholder: `docs/screenshots/create.png`_ | _screenshot placeholder: `docs/screenshots/dashboard.png`_ | _screenshot placeholder: `docs/screenshots/profile.png`_ |

## Project layout

```
src/app/            pages (App Router)
src/components/     UI: header, wallet button, tx status, account setup, timeline, states
src/hooks/          TanStack Query hooks and the transaction runner (useTx)
src/lib/            config, API client, contract helpers, wallet adapters, formatting, errors
packages/circle-bindings/   generated by `make bindings` in ajo-circles-contracts
e2e/                Playwright smoke and testnet specs
```

## Roadmap

- [x] Create, invite, join, contribute, payout, close; reliability profile; reminders settings
- [ ] Deposit and withdraw in local currency through a SEP-24 anchor
- [ ] Accessible in-app wallet picker
- [ ] Translations: Yoruba, Pidgin, Hausa, Swahili, French, Spanish
- [ ] Installable mobile web app (PWA) with deadline notifications
- [ ] Admin tools: rename circle, revoke invites

The full backlog of scoped issues is in [`ISSUES.md`](ISSUES.md).

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## License

[Apache-2.0](LICENSE)
