import { Users } from 'lucide-react';
import Link from 'next/link';

import type { CircleSummary } from '@/lib/api';
import { tokenByContract } from '@/lib/config';
import { formatAmount, formatDateTime, formatPeriod } from '@/lib/format';

import { Badge } from './ui';

export const STATUS_BADGE = {
  OPEN: { tone: 'blue', label: 'Open to join' },
  ACTIVE: { tone: 'teal', label: 'Running' },
  COMPLETED: { tone: 'amber', label: 'Completed' },
  CLOSED: { tone: 'neutral', label: 'Closed' },
} as const;

export function CircleCard({ circle }: { circle: CircleSummary }) {
  const token = tokenByContract(circle.token)?.code ?? 'tokens';
  const status = STATUS_BADGE[circle.status];
  return (
    <li>
      <Link
        href={`/circles/${circle.id}`}
        className="block h-full rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:border-teal-300 hover:shadow focus-visible:outline-2 focus-visible:outline-teal-600"
      >
        <div className="flex items-start justify-between gap-2">
          <p className="font-semibold text-stone-900">{circle.name ?? `Circle #${circle.id}`}</p>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>
        <p className="mt-2 text-sm text-stone-600">
          {formatAmount(circle.contributionAmount)} {token} every {formatPeriod(circle.periodSecs)}
        </p>
        <div className="mt-3 flex items-center justify-between text-xs text-stone-500">
          <span className="inline-flex items-center gap-1">
            <Users className="size-3.5" aria-hidden />
            {circle.memberCount}/{circle.maxMembers} members
          </span>
          {circle.nextDeadline && (
            <span>Next due {formatDateTime(new Date(circle.nextDeadline))}</span>
          )}
        </div>
      </Link>
    </li>
  );
}
