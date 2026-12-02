'use client';

import type { contract } from '@stellar/stellar-sdk';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { circleClient, sendCall, type Unwrapped } from '@/lib/contract';
import { toUserMessage } from '@/lib/errors';
import { useWallet } from '@/lib/wallet/wallet-context';

import { refreshAfterTx } from './queries';

export type TxPhase = 'idle' | 'preparing' | 'signing' | 'submitting' | 'success' | 'error';

export interface TxState {
  phase: TxPhase;
  label?: string;
  hash?: string;
  error?: string;
}

type CircleClient = ReturnType<typeof circleClient>;

/**
 * Result of a tracked step. Check `ok`, not the value: successful calls to
 * void contract functions resolve to `null`.
 */
export type TxOutcome<T> = { ok: true; value: T; hash?: string } | { ok: false; error: string };

export interface StepHooks {
  /** Call right before the wallet prompt opens. */
  signing: () => void;
  /** Call once the wallet has signed. */
  submitting: () => void;
}

/**
 * Tracks one transaction's lifecycle for the status UI:
 * preparing (simulating) -> signing (wallet open) -> submitting -> success | error.
 */
export function useTx() {
  const [state, setState] = useState<TxState>({ phase: 'idle' });
  const { address, signTransaction } = useWallet();
  const queryClient = useQueryClient();

  /** Any async step (classic tx, API call) with the same status reporting. */
  const run = useCallback(
    async <T>(
      label: string,
      step: (hooks: StepHooks) => Promise<{ hash?: string; value: T }>,
    ): Promise<TxOutcome<T>> => {
      setState({ phase: 'preparing', label });
      try {
        const { hash, value } = await step({
          signing: () => setState({ phase: 'signing', label }),
          submitting: () => setState({ phase: 'submitting', label }),
        });
        setState({ phase: 'success', label, hash });
        refreshAfterTx(queryClient);
        return { ok: true, value, hash };
      } catch (err) {
        console.error(`[tx] ${label}`, err);
        const error = toUserMessage(err);
        setState({ phase: 'error', label, error });
        return { ok: false, error };
      }
    },
    [queryClient],
  );

  /** A circle contract call: simulate, sign with the wallet, submit, wait. */
  const invoke = useCallback(
    async <T>(
      label: string,
      build: (client: CircleClient) => Promise<contract.AssembledTransaction<T>>,
    ): Promise<TxOutcome<Unwrapped<T>>> => {
      if (!address) {
        const error = 'Connect a wallet first.';
        setState({ phase: 'error', label, error });
        return { ok: false, error };
      }
      return run(label, async ({ signing, submitting }) => {
        const client = circleClient({
          publicKey: address,
          signTransaction: async (xdr) => {
            signing();
            const signed = await signTransaction(xdr);
            submitting();
            return signed;
          },
        });
        return sendCall(await build(client));
      });
    },
    [address, run, signTransaction],
  );

  const reset = useCallback(() => setState({ phase: 'idle' }), []);
  const busy =
    state.phase === 'preparing' || state.phase === 'signing' || state.phase === 'submitting';

  return { state, busy, run, invoke, reset };
}
