'use client';

import { CircleCard } from '@/components/circle-card';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { ButtonLink } from '@/components/ui';
import { useCircles, useWalletCircles } from '@/hooks/queries';
import { useWallet } from '@/lib/wallet/wallet-context';

export function HomeCircles() {
  const { address } = useWallet();
  const mine = useWalletCircles(address);
  const open = useCircles('OPEN');

  return (
    <div className="space-y-10">
      {address && (
        <section aria-labelledby="mine-heading" className="space-y-3">
          <h2 id="mine-heading" className="text-xl font-semibold text-stone-900">
            Your circles
          </h2>
          {mine.isPending ? (
            <LoadingState label="Loading your circles…" />
          ) : mine.isError ? (
            <ErrorState
              title="Could not load your circles"
              error={mine.error}
              onRetry={() => void mine.refetch()}
            />
          ) : mine.data.items.length === 0 ? (
            <EmptyState
              title="You have not joined a circle yet"
              action={<ButtonLink href="/circles/new">Start a circle</ButtonLink>}
            >
              Start one for your group, or open an invite link from a friend.
            </EmptyState>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="my-circles">
              {mine.data.items.map((c) => (
                <CircleCard key={c.id} circle={c} />
              ))}
            </ul>
          )}
        </section>
      )}

      <section aria-labelledby="open-heading" className="space-y-3">
        <h2 id="open-heading" className="text-xl font-semibold text-stone-900">
          Circles looking for members
        </h2>
        {open.isPending ? (
          <LoadingState label="Loading circles…" />
        ) : open.isError ? (
          <ErrorState
            title="Could not load circles"
            error={open.error}
            onRetry={() => void open.refetch()}
          />
        ) : open.data.items.length === 0 ? (
          <EmptyState title="No open circles right now">
            Be the first: start one in under a minute.
          </EmptyState>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="open-circles">
            {open.data.items.map((c) => (
              <CircleCard key={c.id} circle={c} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
