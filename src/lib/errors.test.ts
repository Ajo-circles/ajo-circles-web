import { describe, expect, it } from 'vitest';

import { CONTRACT_ERRORS, ContractCallError, contractErrorFromName, toUserMessage } from './errors';

describe('contract errors', () => {
  it('covers every contract error code 1-19', () => {
    expect(Object.keys(CONTRACT_ERRORS).map(Number)).toEqual(
      Array.from({ length: 19 }, (_, i) => i + 1),
    );
  });

  it('maps names from simulation results', () => {
    const err = contractErrorFromName('AlreadyContributed');
    expect(err).toBeInstanceOf(ContractCallError);
    expect(err.code).toBe(12);
    expect(toUserMessage(err)).toBe('You have already paid this round.');
  });

  it('maps raw host errors with contract codes', () => {
    expect(toUserMessage(new Error('HostError: Error(Contract, #13)\n...'))).toMatch(
      /payout unlocks/,
    );
    expect(toUserMessage('Error(Contract, #8)')).toBe('This circle is already full.');
  });

  it('keeps unknown names readable', () => {
    expect(contractErrorFromName('SomethingNew').message).toBe('SomethingNew');
  });
});

describe('toUserMessage', () => {
  it.each([
    ['User declined access', /cancelled the request/],
    ['trustline entry is missing for account', /trustline/],
    ['resulting balance is not within the allowed range', /Not enough funds/],
    ['Account not found: GABC', /Friendbot/],
    ['Failed to fetch', /Could not reach/],
  ])('%s', (raw, expected) => {
    expect(toUserMessage(new Error(raw))).toMatch(expected);
  });

  it('handles non-Error values and truncates long messages', () => {
    expect(toUserMessage({ message: 'NotMember' })).toBe(
      'Only members of this circle can do that.',
    );
    expect(toUserMessage(undefined)).toBe('Something went wrong.');
    expect(toUserMessage(new Error('x'.repeat(500))).length).toBeLessThanOrEqual(160);
  });
});
