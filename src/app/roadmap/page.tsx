import type { Metadata } from 'next';

import { AnchorDepositButton } from '@/components/anchor-deposit-button';
import { Badge, Card } from '@/components/ui';

export const metadata: Metadata = { title: 'Roadmap' };

const ITEMS = [
  {
    id: 'mvp',
    status: 'Live on testnet',
    tone: 'teal',
    title: 'Contract-enforced circles',
    body: 'Create, join with collateral, contribute each round, automatic payouts, defaults covered from collateral, invite links, reliability score and email reminders.',
  },
  {
    id: 'sep-24',
    status: 'Next',
    tone: 'amber',
    title: 'Deposit and withdraw in local currency (SEP-24)',
    body: 'Top up with naira, cedis, shillings or pesos through a Stellar anchor, and cash out the pot to a bank or mobile-money account.',
    extra: true,
  },
  {
    id: 'sep-10',
    status: 'Next',
    tone: 'amber',
    title: 'Full SEP-10 sign-in',
    body: 'Multisig accounts, client domains and a published stellar.toml.',
  },
  {
    id: 'fair-order',
    status: 'Planned',
    tone: 'neutral',
    title: 'Commit-reveal payout order',
    body: 'Members commit secrets before start so nobody can steer the shuffled order.',
  },
  {
    id: 'bidding',
    status: 'Planned',
    tone: 'neutral',
    title: 'Bidding rounds',
    body: 'Members who need money sooner can bid a discount to take an earlier turn, as many groups already do offline.',
  },
  {
    id: 'reputation',
    status: 'Planned',
    tone: 'neutral',
    title: 'Portable on-chain reputation',
    body: 'Publish reliability as an attestation other circles and lenders can verify.',
  },
  {
    id: 'mainnet',
    status: 'Planned',
    tone: 'neutral',
    title: 'Audit and mainnet launch',
    body: 'Independent contract audit, then mainnet with Circle USDC.',
  },
] as const;

export default function RoadmapPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900 sm:text-3xl">Roadmap</h1>
        <p className="mt-1 text-stone-600">Where Ajo Circles is going. Ideas welcome on GitHub.</p>
      </div>
      <ol className="space-y-4">
        {ITEMS.map((item) => (
          <li key={item.id} id={item.id}>
            <Card className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-semibold text-stone-900">{item.title}</h2>
                <Badge tone={item.tone}>{item.status}</Badge>
              </div>
              <p className="text-sm text-stone-600">{item.body}</p>
              {'extra' in item && <AnchorDepositButton />}
            </Card>
          </li>
        ))}
      </ol>
    </div>
  );
}
