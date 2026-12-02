import { describe, expect, it, vi } from 'vitest';

// The form module imports client-only code; stub what validate() does not use.
vi.mock('@/lib/wallet/wallet-context', () => ({ useWallet: () => ({}) }));
vi.mock('@/lib/session', () => ({ useSession: () => ({}) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('circle-bindings', () => ({
  PayoutOrder: { JoinOrder: 0, Shuffled: 1 },
  CircleStatus: { Open: 0, Active: 1, Completed: 2, Closed: 3 },
  Client: class {},
}));

const { validate } = await import('./create-circle-form');

const valid = {
  name: '',
  description: '',
  token: 'C',
  contribution: '10',
  period: 300,
  members: '3',
  collateral: '5',
  order: 0,
  joinNow: true,
};

describe('create circle validation', () => {
  it('accepts sensible terms, including zero collateral', () => {
    expect(validate(valid)).toEqual({});
    expect(validate({ ...valid, collateral: '0' })).toEqual({});
  });

  it('rejects bad amounts and member counts', () => {
    expect(validate({ ...valid, contribution: '0' }).contribution).toBeDefined();
    expect(validate({ ...valid, contribution: 'ten' }).contribution).toBeDefined();
    expect(validate({ ...valid, collateral: '-1' }).collateral).toBeDefined();
    expect(validate({ ...valid, members: '1' }).members).toBeDefined();
    expect(validate({ ...valid, members: '21' }).members).toBeDefined();
    expect(validate({ ...valid, members: '2.5' }).members).toBeDefined();
    expect(validate({ ...valid, name: 'x'.repeat(61) }).name).toBeDefined();
  });
});
