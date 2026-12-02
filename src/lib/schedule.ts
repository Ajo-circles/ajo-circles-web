/** Builds the round timeline shown on the circle dashboard. Pure for testing. */

export type CircleStatusName = 'open' | 'active' | 'completed' | 'closed';
export type RoundState = 'paid' | 'current' | 'due' | 'upcoming';

export interface HistoryRound {
  index: number;
  deadline: string;
  paidOut: boolean;
  amountPaid: string | null;
  shortfall: string | null;
  paidOutAt: string | null;
  payoutTxHash: string | null;
}

export interface TimelineInput {
  status: CircleStatusName;
  payoutQueue: string[];
  /** Unix seconds. */
  startedAt: number;
  periodSecs: number;
  currentRound: number;
  /** Live data for the current round, from the contract. */
  current?: { deadline: number; contributed: string[] };
  /** Indexed history from the API, if available. */
  history?: HistoryRound[];
  /** Unix milliseconds. */
  now: number;
}

export interface TimelineRound {
  index: number;
  recipient: string;
  deadline: Date;
  state: RoundState;
  contributed: string[];
  amountPaid: bigint | null;
  shortfall: bigint | null;
  paidOutAt: Date | null;
  payoutTxHash: string | null;
}

export function buildTimeline(input: TimelineInput): TimelineRound[] {
  const { payoutQueue, status, currentRound, periodSecs, startedAt, now } = input;
  const history = new Map((input.history ?? []).map((r) => [r.index, r]));
  const currentDeadline = input.current?.deadline;
  const finished = status === 'completed' || status === 'closed';

  return payoutQueue.map((recipient, index) => {
    const h = history.get(index);
    const scheduled = startedAt + (index + 1) * periodSecs;
    let deadlineSecs = h ? Date.parse(h.deadline) / 1000 : scheduled;
    let state: RoundState;
    let contributed: string[] = [];

    if (finished || index < currentRound || h?.paidOut) {
      state = 'paid';
    } else if (index === currentRound) {
      deadlineSecs = currentDeadline ?? deadlineSecs;
      contributed = input.current?.contributed ?? [];
      const everyonePaid = contributed.length >= payoutQueue.length;
      state = everyonePaid || deadlineSecs * 1000 < now ? 'due' : 'current';
    } else {
      // Late payouts push later rounds back; never show a deadline before the
      // current one plus the gap in periods.
      if (currentDeadline !== undefined) {
        deadlineSecs = Math.max(
          deadlineSecs,
          currentDeadline + (index - currentRound) * periodSecs,
        );
      }
      state = 'upcoming';
    }

    return {
      index,
      recipient,
      deadline: new Date(deadlineSecs * 1000),
      state,
      contributed,
      amountPaid: h?.amountPaid ? BigInt(h.amountPaid) : null,
      shortfall: h?.shortfall ? BigInt(h.shortfall) : null,
      paidOutAt: h?.paidOutAt ? new Date(h.paidOutAt) : null,
      payoutTxHash: h?.payoutTxHash ?? null,
    };
  });
}

export function statusName(status: number): CircleStatusName {
  return (['open', 'active', 'completed', 'closed'] as const)[status] ?? 'closed';
}
