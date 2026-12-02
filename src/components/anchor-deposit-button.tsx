import { Landmark } from 'lucide-react';
import Link from 'next/link';

/**
 * Placeholder for local-currency deposits through a Stellar anchor (SEP-24).
 * Disabled until the integration lands; see /roadmap.
 */
export function AnchorDepositButton() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled
        aria-describedby="anchor-deposit-note"
        className="inline-flex min-h-10 cursor-not-allowed items-center gap-2 rounded-lg border border-dashed border-stone-300 px-4 py-2 text-sm font-semibold text-stone-400"
      >
        <Landmark className="size-4" aria-hidden />
        Deposit via anchor (SEP-24)
      </button>
      <span id="anchor-deposit-note" className="text-xs text-stone-500">
        Coming soon: top up with naira, cedis or pesos.{' '}
        <Link href="/roadmap#sep-24" className="font-medium text-teal-700 hover:underline">
          Roadmap
        </Link>
      </span>
    </div>
  );
}
