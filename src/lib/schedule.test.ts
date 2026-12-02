import { describe, expect, it } from 'vitest';

import { buildTimeline, statusName } from './schedule';

const A = 'GA';
const B = 'GB';
const C = 'GC';
const START = 1_800_000_000; // unix seconds
const PERIOD = 300;

describe('buildTimeline', () => {
  it('is empty before the circle starts', () => {
    expect(
      buildTimeline({
        status: 'open',
        payoutQueue: [],
        startedAt: 0,
        periodSecs: PERIOD,
        currentRound: 0,
        now: 0,
      }),
    ).toEqual([]);
  });

  it('marks past, current and upcoming rounds', () => {
    const rounds = buildTimeline({
      status: 'active',
      payoutQueue: [A, B, C],
      startedAt: START,
      periodSecs: PERIOD,
      currentRound: 1,
      current: { deadline: START + 2 * PERIOD, contributed: [A] },
      history: [
        {
          index: 0,
          deadline: new Date((START + PERIOD) * 1000).toISOString(),
          paidOut: true,
          amountPaid: '300',
          shortfall: '0',
          paidOutAt: new Date((START + 100) * 1000).toISOString(),
          payoutTxHash: 'abc',
        },
      ],
      now: (START + PERIOD + 10) * 1000,
    });
    expect(rounds.map((r) => [r.recipient, r.state])).toEqual([
      [A, 'paid'],
      [B, 'current'],
      [C, 'upcoming'],
    ]);
    expect(rounds[0]?.amountPaid).toBe(300n);
    expect(rounds[0]?.payoutTxHash).toBe('abc');
    expect(rounds[1]?.contributed).toEqual([A]);
    expect(rounds[2]?.deadline.getTime()).toBe((START + 3 * PERIOD) * 1000);
  });

  it('flags the payout as due when everyone paid or the deadline passed', () => {
    const base = {
      status: 'active' as const,
      payoutQueue: [A, B],
      startedAt: START,
      periodSecs: PERIOD,
      currentRound: 0,
    };
    const allPaid = buildTimeline({
      ...base,
      current: { deadline: START + PERIOD, contributed: [A, B] },
      now: START * 1000,
    });
    expect(allPaid[0]?.state).toBe('due');
    const overdue = buildTimeline({
      ...base,
      current: { deadline: START + PERIOD, contributed: [A] },
      now: (START + PERIOD + 1) * 1000,
    });
    expect(overdue[0]?.state).toBe('due');
  });

  it('pushes later rounds back after a late payout', () => {
    const late = START + 10 * PERIOD;
    const rounds = buildTimeline({
      status: 'active',
      payoutQueue: [A, B, C],
      startedAt: START,
      periodSecs: PERIOD,
      currentRound: 1,
      current: { deadline: late, contributed: [] },
      now: START * 1000,
    });
    expect(rounds[2]?.deadline.getTime()).toBe((late + PERIOD) * 1000);
  });

  it('shows every round as paid once completed', () => {
    const rounds = buildTimeline({
      status: 'completed',
      payoutQueue: [A, B],
      startedAt: START,
      periodSecs: PERIOD,
      currentRound: 1,
      now: 0,
    });
    expect(rounds.every((r) => r.state === 'paid')).toBe(true);
  });

  it('maps contract status codes', () => {
    expect([0, 1, 2, 3, 9].map(statusName)).toEqual([
      'open',
      'active',
      'completed',
      'closed',
      'closed',
    ]);
  });
});
