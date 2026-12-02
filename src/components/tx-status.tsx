'use client';

import { CheckCircle2, Loader2, XCircle } from 'lucide-react';

import type { TxState } from '@/hooks/use-tx';
import { explorer } from '@/lib/config';

import { ExternalLink } from './ui';

const PENDING_TEXT = {
  preparing: 'Preparing transaction…',
  signing: 'Confirm in your wallet…',
  submitting: 'Submitting to Stellar…',
} as const;

/** Announces transaction progress to sighted and screen-reader users. */
export function TxStatus({ state, onDismiss }: { state: TxState; onDismiss?: () => void }) {
  if (state.phase === 'idle') return <div aria-live="polite" className="sr-only" />;

  if (state.phase === 'error') {
    return (
      <div
        role="alert"
        className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900"
        data-testid="tx-error"
      >
        <XCircle className="mt-0.5 size-4 shrink-0 text-red-600" aria-hidden />
        <div className="flex-1">
          <span className="font-semibold">{state.label} failed.</span> {state.error}
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="text-xs font-semibold text-red-800 underline focus-visible:outline-2 focus-visible:outline-red-600"
          >
            Dismiss
          </button>
        )}
      </div>
    );
  }

  if (state.phase === 'success') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-wrap items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-sm text-teal-900"
        data-testid="tx-success"
      >
        <CheckCircle2 className="size-4 shrink-0 text-teal-700" aria-hidden />
        <span className="font-semibold">{state.label}: done.</span>
        {state.hash && (
          <ExternalLink href={explorer.tx(state.hash)}>View on stellar.expert</ExternalLink>
        )}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-700"
      data-testid="tx-pending"
    >
      <Loader2 className="size-4 animate-spin text-teal-700" aria-hidden />
      <span>
        <span className="font-semibold">{state.label}:</span> {PENDING_TEXT[state.phase]}
      </span>
    </div>
  );
}
