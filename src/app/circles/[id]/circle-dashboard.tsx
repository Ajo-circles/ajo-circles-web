'use client';

import { CheckCircle2, ChevronLeft, ShieldAlert, Trophy } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

import { AccountSetup } from '@/components/account-setup';
import { Address } from '@/components/address';
import { AnchorDepositButton } from '@/components/anchor-deposit-button';
import { STATUS_BADGE } from '@/components/circle-card';
import { Countdown } from '@/components/countdown';
import { InvitePanel } from '@/components/invite-panel';
import { RoundTimeline } from '@/components/round-timeline';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { TxStatus } from '@/components/tx-status';
import { Badge, Button, Card, Stat } from '@/components/ui';
import {
  parseCircleId,
  useChainCircle,
  useChainRound,
  useIndexedCircle,
  useMemberStatus,
} from '@/hooks/queries';
import { useTx } from '@/hooks/use-tx';
import { DEFAULT_TOKEN, tokenByContract, type TokenOption } from '@/lib/config';
import { CircleStatus, PayoutOrder } from '@/lib/contract';
import { formatAmount, formatPeriod, ordinal } from '@/lib/format';
import { buildTimeline, statusName } from '@/lib/schedule';
import { useWallet } from '@/lib/wallet/wallet-context';

const STATUS_KEY = ['OPEN', 'ACTIVE', 'COMPLETED', 'CLOSED'] as const;

export function CircleDashboard({ id }: { id: string }) {
  const circleId = parseCircleId(id);
  const { address, connect, status: walletStatus } = useWallet();
  const chain = useChainCircle(id);
  const circle = chain.data ?? undefined;
  const active = circle?.status === CircleStatus.Active;
  const round = useChainRound(id, circle?.current_round, active);
  const indexed = useIndexedCircle(id);
  const memberStatus = useMemberStatus(id, address);
  const tx = useTx();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 5_000);
    return () => clearInterval(t);
  }, []);

  const timeline = useMemo(() => {
    if (!circle) return [];
    return buildTimeline({
      status: statusName(circle.status),
      payoutQueue: circle.payout_queue,
      startedAt: Number(circle.started_at),
      periodSecs: Number(circle.period_secs),
      currentRound: circle.current_round,
      current: round.data
        ? { deadline: Number(round.data.deadline), contributed: round.data.contributed }
        : undefined,
      history: indexed.data?.rounds,
      now,
    });
  }, [circle, round.data, indexed.data, now]);

  if (circleId === null) {
    return (
      <ErrorState
        title="Invalid circle link"
        error="Circle ids are whole numbers, like /circles/3."
      />
    );
  }
  if (chain.isPending) return <LoadingState label="Loading circle from Stellar…" rows={6} />;
  if (chain.isError) {
    return (
      <ErrorState
        title="Could not load this circle"
        error={chain.error}
        onRetry={() => void chain.refetch()}
      />
    );
  }
  if (!circle) {
    return (
      <EmptyState title={`Circle #${id} does not exist`}>
        Check the link, or{' '}
        <Link href="/circles/new" className="text-teal-700 underline">
          start a new circle
        </Link>
        .
      </EmptyState>
    );
  }

  const token: TokenOption = tokenByContract(circle.token) ?? {
    ...DEFAULT_TOKEN,
    code: 'tokens',
    faucet: false,
    contractId: circle.token,
  };
  const status = STATUS_BADGE[STATUS_KEY[circle.status] ?? 'CLOSED'];
  const name = indexed.data?.name ?? `Circle #${id}`;
  const isMember = Boolean(address && circle.members.includes(address));
  const isAdmin = address === circle.admin;
  const seatsLeft = circle.max_members - circle.members.length;
  const full = seatsLeft === 0;
  const pot = circle.contribution_amount * BigInt(circle.max_members);
  const current = active ? timeline[circle.current_round] : undefined;
  const contributed = round.data?.contributed ?? [];
  const youPaid = Boolean(address && contributed.includes(address));
  const payoutDue = active && round.data !== undefined && current?.state === 'due';
  const me = memberStatus.data ?? null;
  const amount = (v: bigint) => `${formatAmount(v)} ${token.code}`;

  const call = {
    join: () => tx.invoke('Join circle', (c) => c.join({ circle_id: circleId, member: address! })),
    exit: () =>
      tx.invoke('Leave circle', (c) =>
        c.exit_before_start({ circle_id: circleId, member: address! }),
      ),
    start: () =>
      tx.invoke('Start circle', (c) => c.start({ circle_id: circleId, caller: address! })),
    contribute: () =>
      tx.invoke('Contribute', (c) => c.contribute({ circle_id: circleId, member: address! })),
    payout: () => tx.invoke('Payout', (c) => c.payout({ circle_id: circleId })),
    close: () =>
      tx.invoke('Close circle', (c) => c.close({ circle_id: circleId, caller: address! })),
  };

  return (
    <div className="space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-sm text-stone-600 hover:text-stone-900"
      >
        <ChevronLeft className="size-4" aria-hidden /> All circles
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1
              className="text-2xl font-bold text-stone-900 sm:text-3xl"
              data-testid="circle-title"
            >
              {name}
            </h1>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>
          {indexed.data?.description && (
            <p className="text-stone-600">{indexed.data.description}</p>
          )}
          <p className="text-sm text-stone-500">
            Circle #{id} · organised by <Address address={circle.admin} />
          </p>
        </div>
        {(isAdmin || isMember) && circle.status === CircleStatus.Open && (
          <InvitePanel circleId={id} />
        )}
      </header>

      <Card aria-labelledby="terms-heading">
        <h2 id="terms-heading" className="sr-only">
          Terms
        </h2>
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <Stat label="Each pays" value={amount(circle.contribution_amount)} hint="per round" />
          <Stat label="Pot" value={amount(pot)} hint="to one member per round" />
          <Stat label="Round length" value={formatPeriod(Number(circle.period_secs))} />
          <Stat label="Members" value={`${circle.members.length}/${circle.max_members}`} />
          <Stat
            label="Collateral"
            value={amount(circle.collateral_amount)}
            hint="returned at the end"
          />
          <Stat
            label="Payout order"
            value={circle.payout_order === PayoutOrder.Shuffled ? 'Shuffled' : 'Join order'}
          />
        </dl>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card aria-labelledby="now-heading">
            <h2 id="now-heading" className="text-lg font-semibold text-stone-900">
              {active && current ? `Round ${current.index + 1} of ${circle.max_members}` : 'Status'}
            </h2>
            {circle.status === CircleStatus.Open && (
              <div className="mt-3 space-y-2">
                <p className="text-stone-700">
                  {full
                    ? 'Every seat is taken. Any member can start the circle.'
                    : `Waiting for ${seatsLeft} more ${seatsLeft === 1 ? 'member' : 'members'}.`}
                </p>
                <Progress
                  value={circle.members.length}
                  max={circle.max_members}
                  label="Seats taken"
                />
              </div>
            )}
            {active && current && (
              <div className="mt-3 space-y-4">
                <div className="flex flex-wrap gap-x-8 gap-y-3">
                  <div>
                    <p className="text-xs font-medium text-stone-500 uppercase">Next recipient</p>
                    <p className="mt-1" data-testid="next-recipient">
                      <Address address={current.recipient} />
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-stone-500 uppercase">Deadline</p>
                    <p className="mt-1 font-semibold">
                      <Countdown to={current.deadline} />
                    </p>
                  </div>
                </div>
                <Progress
                  value={contributed.length}
                  max={circle.members.length}
                  label="Members paid"
                />
                {payoutDue && (
                  <p className="text-sm text-amber-800">
                    {contributed.length >= circle.members.length
                      ? 'Everyone has paid. The pot can be released now.'
                      : 'The deadline has passed. Releasing the payout covers missed contributions from collateral.'}
                  </p>
                )}
              </div>
            )}
            {circle.status === CircleStatus.Completed && (
              <p className="mt-3 flex items-center gap-2 text-stone-700">
                <Trophy className="size-5 text-amber-500" aria-hidden />
                Every member has received the pot. Close the circle to return remaining collateral.
              </p>
            )}
            {circle.status === CircleStatus.Closed && (
              <p className="mt-3 text-stone-700">
                This circle is closed and collateral has been returned.
              </p>
            )}
          </Card>

          {circle.payout_queue.length > 0 && (
            <Card aria-labelledby="timeline-heading">
              <h2 id="timeline-heading" className="mb-4 text-lg font-semibold text-stone-900">
                Round timeline
              </h2>
              <RoundTimeline
                rounds={timeline}
                tokenCode={token.code}
                members={circle.max_members}
              />
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card aria-labelledby="actions-heading">
            <h2 id="actions-heading" className="text-lg font-semibold text-stone-900">
              {isMember ? 'Your seat' : 'Take part'}
            </h2>
            <div className="mt-3 space-y-3">
              {!address && (
                <>
                  <p className="text-sm text-stone-600">
                    Connect a Stellar wallet to join or contribute.
                  </p>
                  <Button onClick={() => void connect()} loading={walletStatus === 'connecting'}>
                    Connect wallet
                  </Button>
                </>
              )}

              {address && circle.status === CircleStatus.Open && !isMember && !full && (
                <>
                  <p className="text-sm text-stone-600">
                    Joining locks {amount(circle.collateral_amount)} as collateral. You get it back
                    when the circle closes, minus any contributions you miss.
                  </p>
                  <AccountSetup token={token} required={circle.collateral_amount} />
                  <Button
                    onClick={() => void call.join()}
                    loading={tx.busy}
                    className="w-full"
                    data-testid="join"
                  >
                    Join and lock {amount(circle.collateral_amount)}
                  </Button>
                </>
              )}

              {address && circle.status === CircleStatus.Open && (isMember || isAdmin) && (
                <>
                  {isMember && (
                    <p className="text-sm text-stone-700">You have a seat in this circle.</p>
                  )}
                  {full && (
                    <Button
                      onClick={() => void call.start()}
                      loading={tx.busy}
                      className="w-full"
                      data-testid="start"
                    >
                      Start the circle
                    </Button>
                  )}
                  {isMember && (
                    <Button
                      variant="secondary"
                      onClick={() => void call.exit()}
                      loading={tx.busy}
                      className="w-full"
                    >
                      Leave and get collateral back
                    </Button>
                  )}
                  {isAdmin && (
                    <Button
                      variant="danger"
                      onClick={() => void call.close()}
                      loading={tx.busy}
                      className="w-full"
                    >
                      Cancel circle
                    </Button>
                  )}
                </>
              )}

              {address && active && isMember && !youPaid && (
                <>
                  <AccountSetup token={token} required={circle.contribution_amount} />
                  <Button
                    onClick={() => void call.contribute()}
                    loading={tx.busy}
                    className="w-full"
                    data-testid="contribute"
                  >
                    Contribute {amount(circle.contribution_amount)} now
                  </Button>
                </>
              )}
              {address && active && isMember && youPaid && (
                <p
                  className="flex items-center gap-2 text-sm font-medium text-teal-800"
                  data-testid="paid-this-round"
                >
                  <CheckCircle2 className="size-5" aria-hidden /> You have paid this round.
                </p>
              )}
              {address && payoutDue && (
                <Button
                  variant={isMember && !youPaid ? 'secondary' : 'primary'}
                  onClick={() => void call.payout()}
                  loading={tx.busy}
                  className="w-full"
                  data-testid="payout"
                >
                  Release payout to {current?.recipient === address ? 'you' : 'recipient'}
                </Button>
              )}
              {address && circle.status === CircleStatus.Completed && (isMember || isAdmin) && (
                <Button onClick={() => void call.close()} loading={tx.busy} className="w-full">
                  Close and return collateral
                </Button>
              )}
              {address && !isMember && active && (
                <p className="text-sm text-stone-600">
                  This circle is running and its seats are full.
                </p>
              )}

              <TxStatus state={tx.state} onDismiss={tx.reset} />

              {me && (
                <dl className="grid grid-cols-2 gap-3 border-t border-stone-100 pt-3 text-sm">
                  <div>
                    <dt className="text-stone-500">Your payout</dt>
                    <dd className="font-medium">
                      {me.received_payout
                        ? 'Received'
                        : me.payout_round !== undefined
                          ? `${ordinal(me.payout_round + 1)} round`
                          : 'Set at start'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-stone-500">Collateral left</dt>
                    <dd className="font-medium">{amount(me.collateral_remaining)}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-stone-500">Your record here</dt>
                    <dd className="font-medium">
                      {me.on_time} on time · {me.late} late · {me.missed} missed
                    </dd>
                  </div>
                </dl>
              )}
              {active && isMember && <AnchorDepositButton />}
            </div>
          </Card>

          <Card aria-labelledby="members-heading">
            <h2 id="members-heading" className="text-lg font-semibold text-stone-900">
              Members
            </h2>
            {circle.members.length === 0 ? (
              <p className="mt-2 text-sm text-stone-600">Nobody has joined yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-stone-100" data-testid="members">
                {(circle.payout_queue.length ? circle.payout_queue : circle.members).map((m, i) => {
                  const indexedMember = indexed.data?.members.find((x) => x.address === m);
                  const paid = contributed.includes(m);
                  return (
                    <li key={m} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <span className="flex items-center gap-2">
                        {circle.payout_queue.length > 0 && (
                          <span
                            className="w-5 text-xs text-stone-400"
                            aria-label={`Paid in round ${i + 1}`}
                          >
                            {i + 1}
                          </span>
                        )}
                        <Address address={m} />
                      </span>
                      <span className="flex gap-1">
                        {indexedMember?.defaulted && (
                          <Badge tone="red">
                            <ShieldAlert className="size-3" aria-hidden /> Missed
                          </Badge>
                        )}
                        {active &&
                          (paid ? <Badge tone="teal">Paid</Badge> : <Badge>Pending</Badge>)}
                        {indexedMember?.receivedPayout && <Badge tone="amber">Received pot</Badge>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function Progress({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max === 0 ? 0 : Math.round((value / max) * 100);
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-stone-600">
        <span>{label}</span>
        <span>
          {value} of {max}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        className="h-2 overflow-hidden rounded-full bg-stone-100"
      >
        <div
          className="h-full rounded-full bg-teal-600 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
