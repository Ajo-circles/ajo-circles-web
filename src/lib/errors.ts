/**
 * Turns contract, wallet and network failures into sentences a member can act
 * on. Contract codes match `ajo-circles-contracts/contracts/circle/src/errors.rs`.
 */

export const CONTRACT_ERRORS: Record<number, { name: string; message: string }> = {
  1: { name: 'CircleNotFound', message: 'This circle does not exist.' },
  2: { name: 'InvalidContribution', message: 'The contribution must be more than zero.' },
  3: { name: 'InvalidCollateral', message: 'Collateral cannot be negative.' },
  4: { name: 'InvalidPeriod', message: 'Pick a round length between 1 minute and 1 year.' },
  5: { name: 'InvalidMaxMembers', message: 'A circle needs between 2 and 20 members.' },
  6: { name: 'NotOpen', message: 'This circle is no longer accepting members.' },
  7: { name: 'NotActive', message: 'This circle is not running right now.' },
  8: { name: 'CircleFull', message: 'This circle is already full.' },
  9: { name: 'AlreadyMember', message: 'You are already a member of this circle.' },
  10: { name: 'NotMember', message: 'Only members of this circle can do that.' },
  11: { name: 'NotFull', message: 'The circle can start once every seat is taken.' },
  12: { name: 'AlreadyContributed', message: 'You have already paid this round.' },
  13: {
    name: 'PayoutNotDue',
    message: 'The payout unlocks once everyone has paid or the deadline passes.',
  },
  14: { name: 'RoundNotFound', message: 'That round has not started yet.' },
  15: { name: 'Unauthorized', message: 'Your wallet is not allowed to do that.' },
  16: { name: 'CannotCloseActive', message: 'A running circle cannot be closed.' },
  17: { name: 'AlreadyClosed', message: 'This circle has already been closed.' },
  18: { name: 'Overflow', message: 'Those amounts are too large.' },
  19: { name: 'NotInitialized', message: 'The circle contract is not set up correctly.' },
};

const BY_NAME = new Map(Object.values(CONTRACT_ERRORS).map((e) => [e.name, e.message]));

/** Thrown when simulation or execution returns a contract error. */
export class ContractCallError extends Error {
  constructor(
    message: string,
    readonly code?: number,
  ) {
    super(message);
    this.name = 'ContractCallError';
  }
}

export function contractErrorFromName(name: string): ContractCallError {
  const entry = Object.entries(CONTRACT_ERRORS).find(([, e]) => e.name === name);
  return new ContractCallError(BY_NAME.get(name) ?? name, entry ? Number(entry[0]) : undefined);
}

const PATTERNS: [RegExp, string][] = [
  [
    /user (declined|rejected)|rejected by (the )?user|request rejected|cancel/i,
    'You cancelled the request in your wallet.',
  ],
  [
    /trustline entry is missing|op_no_trust|trustline/i,
    'Your account needs a trustline for this token first.',
  ],
  [
    /balance is not within the allowed range|insufficient|underfunded|resulting balance/i,
    'Not enough funds. Top up your balance and try again.',
  ],
  [
    /account not found|accountid .* not found|Account .* does not exist/i,
    'This account is not on testnet yet. Fund it with Friendbot first.',
  ],
  [
    /failed to fetch|network ?error|ECONNREFUSED/i,
    'Could not reach the network. Check your connection.',
  ],
  [/tx_bad_seq|bad sequence/i, 'Your wallet sent an out-of-date transaction. Please try again.'],
  [
    /timeout|timed out|TransactionStillPending/i,
    'The network is slow to confirm. Check the explorer, then retry.',
  ],
];

export function toUserMessage(error: unknown): string {
  if (error instanceof ContractCallError) return error.message;
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : error && typeof error === 'object' && 'message' in error
          ? String((error as { message: unknown }).message)
          : 'Something went wrong.';

  const contract = /Error\(Contract, #(\d+)\)/.exec(raw);
  if (contract) {
    const known = CONTRACT_ERRORS[Number(contract[1])];
    if (known) return known.message;
  }
  const byName = BY_NAME.get(raw.trim());
  if (byName) return byName;
  for (const [pattern, message] of PATTERNS) {
    if (pattern.test(raw)) return message;
  }
  // Keep unknown messages short; full details stay in the console.
  return raw.length > 160 ? `${raw.slice(0, 157)}…` : raw;
}
