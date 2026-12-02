'use client';

import { StrKey } from '@stellar/stellar-sdk';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';

import { CircleCard } from '@/components/circle-card';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { Badge, Button, ButtonLink, Card, CopyButton, ExternalLink } from '@/components/ui';
import { useReliability, useWalletCircles } from '@/hooks/queries';
import { api, type Reliability } from '@/lib/api';
import { explorer } from '@/lib/config';
import { toUserMessage } from '@/lib/errors';
import { shortAddress } from '@/lib/format';
import { useSession } from '@/lib/session';
import { useWallet } from '@/lib/wallet/wallet-context';

const GRADE = {
  new: { tone: 'neutral', label: 'No history yet' },
  excellent: { tone: 'teal', label: 'Excellent' },
  good: { tone: 'teal', label: 'Good' },
  fair: { tone: 'amber', label: 'Fair' },
  poor: { tone: 'red', label: 'Needs work' },
} as const;

function ScoreRing({ score }: { score: number | null }) {
  const pct = score ?? 0;
  return (
    <div
      className="relative grid size-32 place-items-center rounded-full"
      style={{ background: `conic-gradient(#0f766e ${pct * 3.6}deg, #e7e5e4 0deg)` }}
      role="img"
      aria-label={
        score === null ? 'No reliability score yet' : `Reliability score ${score} out of 100`
      }
    >
      <div className="grid size-24 place-items-center rounded-full bg-white">
        <span className="text-3xl font-bold text-stone-900" data-testid="reliability-score">
          {score ?? '—'}
        </span>
      </div>
    </div>
  );
}

function ReliabilityCard({ data }: { data: Reliability }) {
  const grade = GRADE[data.grade];
  return (
    <Card className="flex flex-col gap-6 sm:flex-row sm:items-center">
      <ScoreRing score={data.score} />
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-stone-900">Reliability score</h2>
          <Badge tone={grade.tone}>{grade.label}</Badge>
        </div>
        <p className="text-sm text-stone-600">
          Share of settled rounds paid on time, across every circle.
        </p>
        <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <div className="flex gap-1">
            <dt className="text-stone-500">On time</dt>
            <dd className="font-semibold">{data.onTime}</dd>
          </div>
          <div className="flex gap-1">
            <dt className="text-stone-500">Late</dt>
            <dd className="font-semibold">{data.late}</dd>
          </div>
          <div className="flex gap-1">
            <dt className="text-stone-500">Missed</dt>
            <dd className="font-semibold">{data.missed}</dd>
          </div>
          <div className="flex gap-1">
            <dt className="text-stone-500">Circles</dt>
            <dd className="font-semibold">{data.circlesJoined}</dd>
          </div>
          <div className="flex gap-1">
            <dt className="text-stone-500">Pots received</dt>
            <dd className="font-semibold">{data.payoutsReceived}</dd>
          </div>
        </dl>
      </div>
    </Card>
  );
}

function ReminderSettings() {
  const { address } = useWallet();
  const { getToken, isSignedIn } = useSession();
  const queryClient = useQueryClient();
  const [unlocked, setUnlocked] = useState(isSignedIn());
  const [email, setEmail] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const me = useQuery({
    queryKey: ['api', 'me', address],
    queryFn: async () => {
      const data = await api.me(await getToken());
      setEmail(data.email ?? '');
      setEnabled(data.remindersEnabled);
      return data;
    },
    enabled: unlocked,
  });

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(null);
    try {
      await api.updateMe(await getToken(), {
        email: email.trim() || null,
        remindersEnabled: enabled,
      });
      setSaved('Saved.');
      void queryClient.invalidateQueries({ queryKey: ['api', 'me'] });
    } catch (err) {
      setError(toUserMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card aria-labelledby="reminders-heading" className="space-y-3">
      <h2 id="reminders-heading" className="text-lg font-semibold text-stone-900">
        Deadline reminders
      </h2>
      <p className="text-sm text-stone-600">
        Get an email the day before a contribution is due. Your email is stored by the Ajo API,
        never on-chain.
      </p>
      {!unlocked ? (
        <Button
          variant="secondary"
          onClick={() =>
            void getToken()
              .then(() => setUnlocked(true))
              .catch((err: unknown) => setError(toUserMessage(err)))
          }
        >
          Sign in to manage reminders
        </Button>
      ) : me.isPending ? (
        <LoadingState rows={2} />
      ) : me.isError ? (
        <ErrorState error={me.error} onRetry={() => void me.refetch()} />
      ) : (
        <form onSubmit={(e) => void save(e)} className="space-y-3">
          <div className="space-y-1">
            <label htmlFor="reminder-email" className="block text-sm font-medium">
              Email
            </label>
            <input
              id="reminder-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full max-w-sm rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-teal-700"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
            />
            Send me reminders
          </label>
          <Button type="submit" loading={busy}>
            Save
          </Button>
          <p aria-live="polite" className="text-sm text-teal-800">
            {saved}
          </p>
        </form>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </Card>
  );
}

export function ProfileView({ address }: { address: string }) {
  const { address: me } = useWallet();
  const valid = StrKey.isValidEd25519PublicKey(address);
  const reliability = useReliability(address);
  const circles = useWalletCircles(valid ? address : null);
  const own = me === address;

  if (!valid)
    return (
      <ErrorState title="Not a Stellar address" error="Profile links use a G... public key." />
    );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900 sm:text-3xl">
          {own ? 'Your profile' : 'Member profile'}
        </h1>
        <p className="mt-1 flex flex-wrap items-center gap-1 font-mono text-sm text-stone-600">
          <span className="hidden sm:inline">{address}</span>
          <span className="sm:hidden">{shortAddress(address, 8)}</span>
          <CopyButton value={address} label="Copy address" />
          <ExternalLink href={explorer.address(address)}>Explorer</ExternalLink>
        </p>
      </div>

      {reliability.isPending ? (
        <Card>
          <LoadingState label="Loading reliability…" />
        </Card>
      ) : reliability.isError ? (
        <ErrorState
          title="Could not load the reliability score"
          error={reliability.error}
          onRetry={() => void reliability.refetch()}
        />
      ) : (
        <ReliabilityCard data={reliability.data} />
      )}

      {own && <ReminderSettings />}

      <section aria-labelledby="circles-heading" className="space-y-3">
        <h2 id="circles-heading" className="text-lg font-semibold text-stone-900">
          Circles
        </h2>
        {circles.isPending ? (
          <LoadingState />
        ) : circles.isError ? (
          <ErrorState error={circles.error} onRetry={() => void circles.refetch()} />
        ) : circles.data.items.length === 0 ? (
          <EmptyState
            title="No circles yet"
            action={own ? <ButtonLink href="/circles/new">Start a circle</ButtonLink> : undefined}
          >
            {own
              ? 'Start one, or ask a friend for an invite link.'
              : 'This wallet has not joined a circle.'}
          </EmptyState>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {circles.data.items.map((c) => (
              <CircleCard key={c.id} circle={c} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
