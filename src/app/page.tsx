import { HandCoins, Lock, Repeat } from 'lucide-react';

import { ButtonLink } from '@/components/ui';

import { HomeCircles } from './home-circles';

const STEPS = [
  {
    icon: Lock,
    title: 'Lock a little collateral',
    body: 'Everyone puts up a small deposit when they join. It covers a missed payment, so the group never comes up short.',
  },
  {
    icon: Repeat,
    title: 'Pay in every round',
    body: 'Each member pays the same amount in stable USDC before the deadline. Fees are a fraction of a cent.',
  },
  {
    icon: HandCoins,
    title: 'Take the pot in turn',
    body: 'Each round, one member receives the whole pot. The contract pays out automatically, with no collector to trust.',
  },
];

export default function HomePage() {
  return (
    <div className="space-y-14">
      <section className="grid items-center gap-8 pt-4 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          <p className="text-sm font-semibold tracking-wide text-teal-700 uppercase">
            Ajo · Esusu · Tanda · Chama
          </p>
          <h1 className="text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl">
            Save together. Get paid in turn.
          </h1>
          <p className="max-w-xl text-lg text-stone-600">
            Rotating savings circles that run on Stellar. The rules live in a smart contract, the
            money is in USDC, and every payment is public, so the group no longer depends on one
            trusted collector.
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/circles/new">Start a circle</ButtonLink>
            <ButtonLink href="/roadmap" variant="secondary">
              What&apos;s next
            </ButtonLink>
          </div>
        </div>
        <div className="rounded-3xl bg-gradient-to-br from-teal-700 to-teal-900 p-6 text-teal-50 shadow-lg lg:col-span-2">
          <p className="text-sm text-teal-200">Example: 5 friends, 50 USDC a week</p>
          <p className="mt-2 text-3xl font-bold">250 USDC</p>
          <p className="text-teal-200">paid to one member every Friday</p>
          <ul className="mt-6 space-y-2 text-sm">
            <li>✓ Contract enforces the schedule</li>
            <li>✓ Missed payments covered by collateral</li>
            <li>✓ Reliability score you can take to your next circle</li>
          </ul>
        </div>
      </section>

      <section aria-labelledby="how-heading" className="space-y-4">
        <h2 id="how-heading" className="text-xl font-semibold text-stone-900">
          How it works
        </h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-full bg-teal-50 text-teal-700">
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="text-xs font-semibold text-stone-400">Step {i + 1}</span>
              </div>
              <h3 className="mt-3 font-semibold text-stone-900">{title}</h3>
              <p className="mt-1 text-sm text-stone-600">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <HomeCircles />
    </div>
  );
}
