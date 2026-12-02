import clsx from 'clsx';

import { explorer } from '@/lib/config';
import { formatAmount, formatDateTime } from '@/lib/format';
import type { TimelineRound } from '@/lib/schedule';

import { Address } from './address';
import { Badge, ExternalLink } from './ui';

const STATE = {
  paid: { tone: 'teal', label: 'Paid out', dot: 'bg-teal-600' },
  current: { tone: 'blue', label: 'Collecting', dot: 'bg-sky-500' },
  due: { tone: 'amber', label: 'Payout due', dot: 'bg-amber-500' },
  upcoming: { tone: 'neutral', label: 'Upcoming', dot: 'bg-stone-300' },
} as const;

export function RoundTimeline({
  rounds,
  tokenCode,
  members,
}: {
  rounds: TimelineRound[];
  tokenCode: string;
  members: number;
}) {
  return (
    <ol className="relative space-y-4 border-l border-stone-200 pl-6" aria-label="Round timeline">
      {rounds.map((round) => {
        const s = STATE[round.state];
        return (
          <li key={round.index} className="relative" data-testid={`round-${round.index}`}>
            <span
              className={clsx(
                'absolute top-1.5 -left-[29px] size-3 rounded-full ring-4 ring-white',
                s.dot,
              )}
              aria-hidden
            />
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-stone-900">Round {round.index + 1}</span>
              <Badge tone={s.tone}>{s.label}</Badge>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-stone-600">
              <span className="inline-flex items-center gap-1">
                Recipient <Address address={round.recipient} />
              </span>
              {round.state === 'paid' ? (
                <span>
                  {round.amountPaid !== null
                    ? `${formatAmount(round.amountPaid)} ${tokenCode}`
                    : 'Paid'}
                  {round.paidOutAt && ` on ${formatDateTime(round.paidOutAt)}`}
                  {round.shortfall !== null && round.shortfall > 0n && (
                    <span className="text-red-700"> ({formatAmount(round.shortfall)} short)</span>
                  )}
                </span>
              ) : (
                <span>Due {formatDateTime(round.deadline)}</span>
              )}
              {(round.state === 'current' || round.state === 'due') && (
                <span>
                  {round.contributed.length}/{members} paid
                </span>
              )}
              {round.payoutTxHash && round.payoutTxHash !== 'seed' && (
                <ExternalLink href={explorer.tx(round.payoutTxHash)}>Payout tx</ExternalLink>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
