'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useState, type FormEvent, type ReactNode } from 'react';

import { AccountSetup } from '@/components/account-setup';
import { TxStatus } from '@/components/tx-status';
import { Button, Card } from '@/components/ui';
import { useTx } from '@/hooks/use-tx';
import { api } from '@/lib/api';
import { TOKENS } from '@/lib/config';
import { PayoutOrder } from '@/lib/contract';
import { toUserMessage } from '@/lib/errors';
import { formatAmount, parseAmount } from '@/lib/format';
import { useSession } from '@/lib/session';
import { useWallet } from '@/lib/wallet/wallet-context';

export const PERIODS = [
  { value: 300, label: '5 minutes (demo)' },
  { value: 86_400, label: 'Daily' },
  { value: 604_800, label: 'Weekly' },
  { value: 1_209_600, label: 'Every 2 weeks' },
  { value: 2_592_000, label: 'Monthly (30 days)' },
];

interface FormState {
  name: string;
  description: string;
  token: string;
  contribution: string;
  period: number;
  members: string;
  collateral: string;
  order: PayoutOrder;
  joinNow: boolean;
}

type Errors = Partial<Record<keyof FormState, string>>;

export function validate(form: FormState): Errors {
  const errors: Errors = {};
  const contribution = parseAmount(form.contribution);
  if (contribution === null || contribution <= 0n)
    errors.contribution = 'Enter an amount above zero, up to 7 decimals.';
  const collateral = parseAmount(form.collateral);
  if (collateral === null) errors.collateral = 'Enter zero or a positive amount, up to 7 decimals.';
  const members = Number(form.members);
  if (!Number.isInteger(members) || members < 2 || members > 20)
    errors.members = 'Choose between 2 and 20 members.';
  if (form.name.length > 60) errors.name = 'Keep the name under 60 characters.';
  if (form.description.length > 280)
    errors.description = 'Keep the description under 280 characters.';
  return errors;
}

function Field({
  label,
  hint,
  error,
  children,
  id,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: (props: {
    id: string;
    'aria-describedby'?: string;
    'aria-invalid'?: boolean;
  }) => ReactNode;
  id: string;
}) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy =
    [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-stone-800">
        {label}
      </label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {hint && (
        <p id={hintId} className="text-xs text-stone-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-xs font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

const input =
  'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none aria-[invalid=true]:border-red-500';

export function CreateCircleForm() {
  const router = useRouter();
  const uid = useId();
  const { address, connect } = useWallet();
  const { getToken } = useSession();
  const tx = useTx();
  const [warning, setWarning] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>({
    name: '',
    description: '',
    token: TOKENS[0]!.contractId,
    contribution: '10',
    period: 300,
    members: '3',
    collateral: '5',
    order: PayoutOrder.JoinOrder,
    joinNow: true,
  });
  const errors = submitted ? validate(form) : {};
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const token = TOKENS.find((t) => t.contractId === form.token) ?? TOKENS[0]!;
  const contribution = parseAmount(form.contribution) ?? 0n;
  const collateral = parseAmount(form.collateral) ?? 0n;
  const members = Number(form.members) || 0;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setWarning(null);
    if (Object.keys(validate(form)).length > 0) return;
    if (!address) {
      await connect();
      return;
    }

    const created = await tx.invoke('Create circle', (c) =>
      c.create_circle({
        admin: address,
        token: token.contractId,
        contribution_amount: contribution,
        period_secs: BigInt(form.period),
        max_members: members,
        collateral_amount: collateral,
        payout_order_mode: form.order,
      }),
    );
    if (!created.ok) return;
    const id = created.value;

    if (form.name.trim()) {
      try {
        const authToken = await getToken();
        await api.updateMetadata(id.toString(), authToken, {
          name: form.name.trim(),
          description: form.description.trim() || undefined,
        });
      } catch (err) {
        setWarning(`Circle created, but the name was not saved: ${toUserMessage(err)}`);
      }
    }

    if (form.joinNow) {
      const joined = await tx.invoke('Join circle', (c) =>
        c.join({ circle_id: id, member: address }),
      );
      if (!joined.ok) {
        // Stay here so the error stays visible; the circle exists and can be joined later.
        setWarning('Circle created, but joining failed. You can join from the circle page.');
        setCreatedId(id.toString());
        return;
      }
    }
    router.push(`/circles/${id.toString()}`);
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} noValidate className="grid gap-6 lg:grid-cols-3">
      <Card className="space-y-5 lg:col-span-2">
        <Field
          id={`${uid}-name`}
          label="Circle name (optional)"
          error={errors.name}
          hint="Shown to members. Stored off-chain."
        >
          {(p) => (
            <input
              {...p}
              className={input}
              value={form.name}
              maxLength={60}
              onChange={(e) => set('name', e.target.value)}
              placeholder="Balogun Market Traders"
            />
          )}
        </Field>
        <Field id={`${uid}-desc`} label="Description (optional)" error={errors.description}>
          {(p) => (
            <textarea
              {...p}
              className={input}
              rows={2}
              value={form.description}
              maxLength={280}
              onChange={(e) => set('description', e.target.value)}
            />
          )}
        </Field>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-stone-800">Currency</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {TOKENS.map((t) => (
              <label
                key={t.contractId}
                className="flex cursor-pointer gap-3 rounded-lg border border-stone-200 p-3 has-checked:border-teal-600 has-checked:bg-teal-50/50 has-focus-visible:outline-2 has-focus-visible:outline-teal-600"
              >
                <input
                  type="radio"
                  name="token"
                  className="mt-1 accent-teal-700"
                  checked={form.token === t.contractId}
                  onChange={() => set('token', t.contractId)}
                />
                <span>
                  <span className="block text-sm font-semibold">{t.name}</span>
                  <span className="block text-xs text-stone-500">{t.description}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id={`${uid}-amount`}
            label={`Contribution per round (${token.code})`}
            error={errors.contribution}
          >
            {(p) => (
              <input
                {...p}
                className={input}
                inputMode="decimal"
                value={form.contribution}
                onChange={(e) => set('contribution', e.target.value)}
                data-testid="contribution"
              />
            )}
          </Field>
          <Field
            id={`${uid}-period`}
            label="Round length"
            hint="The demo option lets you finish a round in minutes."
          >
            {(p) => (
              <select
                {...p}
                className={input}
                value={form.period}
                onChange={(e) => set('period', Number(e.target.value))}
              >
                {PERIODS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field
            id={`${uid}-members`}
            label="Number of members"
            error={errors.members}
            hint="Including you. 2 to 20."
          >
            {(p) => (
              <input
                {...p}
                className={input}
                type="number"
                min={2}
                max={20}
                value={form.members}
                onChange={(e) => set('members', e.target.value)}
                data-testid="members-input"
              />
            )}
          </Field>
          <Field
            id={`${uid}-collateral`}
            label={`Collateral per member (${token.code})`}
            error={errors.collateral}
            hint="Locked when joining; covers missed payments."
          >
            {(p) => (
              <input
                {...p}
                className={input}
                inputMode="decimal"
                value={form.collateral}
                onChange={(e) => set('collateral', e.target.value)}
              />
            )}
          </Field>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-stone-800">Payout order</legend>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="order"
                className="accent-teal-700"
                checked={form.order === PayoutOrder.JoinOrder}
                onChange={() => set('order', PayoutOrder.JoinOrder)}
              />
              In the order people join
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="order"
                className="accent-teal-700"
                checked={form.order === PayoutOrder.Shuffled}
                onChange={() => set('order', PayoutOrder.Shuffled)}
              />
              Shuffled when the circle starts
            </label>
          </div>
        </fieldset>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-teal-700"
            checked={form.joinNow}
            onChange={(e) => set('joinNow', e.target.checked)}
          />
          Take the first seat myself (locks my collateral now)
        </label>
      </Card>

      <div className="space-y-4">
        <Card className="space-y-3 bg-stone-50">
          <h2 className="font-semibold text-stone-900">Summary</h2>
          <p className="text-sm text-stone-700">
            {members || '…'} members each pay{' '}
            <strong>
              {formatAmount(contribution)} {token.code}
            </strong>{' '}
            {PERIODS.find((p) => p.value === form.period)?.label.toLowerCase() ?? ''}. Each round
            one member receives{' '}
            <strong>
              {formatAmount(contribution * BigInt(members || 0))} {token.code}
            </strong>
            .
          </p>
          <p className="text-sm text-stone-700">
            Everyone locks{' '}
            <strong>
              {formatAmount(collateral)} {token.code}
            </strong>{' '}
            as collateral, returned when the circle closes.
          </p>
          {address && form.joinNow && <AccountSetup token={token} required={collateral} />}
          {address ? (
            <Button type="submit" className="w-full" loading={tx.busy} data-testid="create-submit">
              {form.joinNow ? 'Create and join' : 'Create circle'}
            </Button>
          ) : (
            <Button type="button" className="w-full" onClick={() => void connect()}>
              Connect wallet to continue
            </Button>
          )}
          <p className="text-xs text-stone-500">
            {form.joinNow
              ? 'Your wallet asks you to approve up to three steps: create, sign in (to save the name), join.'
              : 'Your wallet asks you to approve the creation.'}
          </p>
        </Card>
        <TxStatus state={tx.state} onDismiss={tx.reset} />
        {warning && (
          <p
            role="alert"
            className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
          >
            {warning}
            {createdId && (
              <>
                {' '}
                <Link href={`/circles/${createdId}`} className="font-semibold underline">
                  Open circle #{createdId}
                </Link>
              </>
            )}
          </p>
        )}
      </div>
    </form>
  );
}
