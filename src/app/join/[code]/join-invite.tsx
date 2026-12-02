'use client';

import { CheckCircle2, Clock, Users } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { AccountSetup } from '@/components/account-setup';
import { Address } from '@/components/address';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { TxStatus } from '@/components/tx-status';
import { Button, ButtonLink, Card } from '@/components/ui';
import { useChainCircle, useInvite } from '@/hooks/queries';
import { useTx } from '@/hooks/use-tx';
import { api, ApiError } from '@/lib/api';
import { DEFAULT_TOKEN, tokenByContract } from '@/lib/config';
import { CircleStatus } from '@/lib/contract';
import { formatAmount, formatPeriod } from '@/lib/format';
import { useSession } from '@/lib/session';
import { useWallet } from '@/lib/wallet/wallet-context';

export function JoinInvite({ code }: { code: string }) {
  const router = useRouter();
  const invite = useInvite(code);
  const circleId = invite.data?.circleId ?? '';
  const chain = useChainCircle(circleId);
  const { address, connect, status } = useWallet();
  const { isSignedIn, getToken } = useSession();
  const tx = useTx();

  const circle = chain.data ?? null;
  const isMember = Boolean(address && circle?.members.includes(address));

  useEffect(() => {
    if (isMember && tx.state.phase !== 'success') router.prefetch(`/circles/${circleId}`);
  }, [isMember, circleId, router, tx.state.phase]);

  if (invite.isPending) return <LoadingState label="Opening invite…" />;
  if (invite.isError) {
    const err = invite.error;
    if (err instanceof ApiError && (err.status === 404 || err.status === 410)) {
      return (
        <EmptyState
          title={err.status === 404 ? 'Invite not found' : 'This invite is no longer valid'}
          action={<ButtonLink href="/">Go home</ButtonLink>}
        >
          {err.status === 404
            ? 'Check that you copied the whole link.'
            : 'It has expired or been used up. Ask the organiser for a new link.'}
        </EmptyState>
      );
    }
    return (
      <ErrorState
        title="Could not open this invite"
        error={err}
        onRetry={() => void invite.refetch()}
      />
    );
  }
  if (chain.isPending) return <LoadingState label="Loading circle from Stellar…" />;
  if (chain.isError) return <ErrorState error={chain.error} onRetry={() => void chain.refetch()} />;
  if (!circle) return <EmptyState title="This circle does not exist on-chain" />;

  const token = tokenByContract(circle.token) ?? {
    ...DEFAULT_TOKEN,
    code: 'tokens',
    faucet: false,
  };
  const name = invite.data.circle?.name ?? `Circle #${circleId}`;
  const seatsLeft = circle.max_members - circle.members.length;
  const open = circle.status === CircleStatus.Open && seatsLeft > 0;

  async function join() {
    const joined = await tx.invoke('Join circle', (c) =>
      c.join({ circle_id: BigInt(circleId), member: address! }),
    );
    if (!joined.ok) return;
    // Counting invite use needs a session; skip it rather than prompt again.
    if (isSignedIn()) {
      await getToken()
        .then((t) => api.acceptInvite(code, t))
        .catch(() => undefined);
    }
    router.push(`/circles/${circleId}`);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-sm font-medium text-teal-700">You are invited to join</p>
        <h1 className="text-2xl font-bold text-stone-900 sm:text-3xl" data-testid="invite-title">
          {name}
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          Invited by <Address address={invite.data.createdBy} />
        </p>
      </div>

      <Card className="space-y-4">
        <dl className="grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-xs text-stone-500 uppercase">Each round</dt>
            <dd className="font-semibold">
              {formatAmount(circle.contribution_amount)} {token.code}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-xs text-stone-500 uppercase">
              <Clock className="size-3" aria-hidden /> Every
            </dt>
            <dd className="font-semibold">{formatPeriod(Number(circle.period_secs))}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-xs text-stone-500 uppercase">
              <Users className="size-3" aria-hidden /> Seats left
            </dt>
            <dd className="font-semibold">
              {seatsLeft} of {circle.max_members}
            </dd>
          </div>
        </dl>
        <p className="text-sm text-stone-700">
          You lock{' '}
          <strong>
            {formatAmount(circle.collateral_amount)} {token.code}
          </strong>{' '}
          when you join. Each round, one member receives{' '}
          <strong>
            {formatAmount(circle.contribution_amount * BigInt(circle.max_members))} {token.code}
          </strong>
          . Missed contributions come out of the missing member&apos;s collateral.
        </p>
      </Card>

      <Card className="space-y-4">
        {isMember ? (
          <div className="space-y-3">
            <p className="flex items-center gap-2 font-medium text-teal-800">
              <CheckCircle2 className="size-5" aria-hidden /> You are a member of this circle.
            </p>
            <ButtonLink href={`/circles/${circleId}`}>Open the circle</ButtonLink>
          </div>
        ) : !open ? (
          <p className="text-stone-700">
            This circle is no longer taking members.{' '}
            <Link href={`/circles/${circleId}`} className="text-teal-700 underline">
              View it anyway
            </Link>
            .
          </p>
        ) : !address ? (
          <div className="space-y-2">
            <p className="text-sm text-stone-600">
              Connect a Stellar wallet (Freighter, xBull, Albedo or Lobstr) to join.
            </p>
            <Button onClick={() => void connect()} loading={status === 'connecting'}>
              Connect wallet
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <AccountSetup token={token} required={circle.collateral_amount} />
            <Button
              onClick={() => void join()}
              loading={tx.busy}
              className="w-full"
              data-testid="join"
            >
              Join and lock {formatAmount(circle.collateral_amount)} {token.code}
            </Button>
            <TxStatus state={tx.state} onDismiss={tx.reset} />
          </div>
        )}
      </Card>
    </div>
  );
}
