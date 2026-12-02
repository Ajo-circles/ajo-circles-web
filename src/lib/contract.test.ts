import { contract } from '@stellar/stellar-sdk';
import { describe, expect, it, vi } from 'vitest';

import { sendCall } from './contract';
import { ContractCallError } from './errors';

function fakeTx(simulated: unknown, sent: unknown) {
  const signAndSend = vi.fn(async () => ({
    result: sent,
    sendTransactionResponse: { hash: 'abc123' },
  }));
  return {
    tx: { result: simulated, signAndSend } as unknown as contract.AssembledTransaction<unknown>,
    signAndSend,
  };
}

describe('sendCall', () => {
  it('resolves void contract calls with a null value (not a failure)', async () => {
    // join/start/contribute return Result<(), Error>; success arrives as Ok(null).
    const { tx } = fakeTx(new contract.Ok(null), new contract.Ok(null));
    await expect(sendCall(tx)).resolves.toEqual({ hash: 'abc123', value: null });
  });

  it('unwraps values from successful calls', async () => {
    const { tx } = fakeTx(new contract.Ok(7n), new contract.Ok(7n));
    await expect(sendCall(tx)).resolves.toEqual({ hash: 'abc123', value: 7n });
  });

  it('stops before signing when the simulation returns a contract error', async () => {
    const { tx, signAndSend } = fakeTx(new contract.Err({ message: 'CircleFull' }), null);
    await expect(sendCall(tx)).rejects.toBeInstanceOf(ContractCallError);
    await expect(sendCall(tx)).rejects.toThrow('This circle is already full.');
    expect(signAndSend).not.toHaveBeenCalled();
  });

  it('reports contract errors returned after submission', async () => {
    const { tx } = fakeTx(
      new contract.Ok(null),
      new contract.Err({ message: 'AlreadyContributed' }),
    );
    await expect(sendCall(tx)).rejects.toThrow('You have already paid this round.');
  });
});
