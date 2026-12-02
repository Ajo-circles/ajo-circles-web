'use client';

import { CheckCircle2, Circle as CircleIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { useAccountExists, useTokenBalance } from '@/hooks/queries';
import { useTx } from '@/hooks/use-tx';
import { api } from '@/lib/api';
import type { TokenOption } from '@/lib/config';
import { formatAmount } from '@/lib/format';
import { buildTrustlineTx, fundWithFriendbot, submitSigned } from '@/lib/stellar';
import { useWallet } from '@/lib/wallet/wallet-context';

import { TxStatus } from './tx-status';
import { Button, ExternalLink } from './ui';

function Step({ done, title, children }: { done: boolean; title: string; children?: ReactNode }) {
  return (
    <li className="flex gap-3">
      {done ? (
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-teal-600" aria-hidden />
      ) : (
        <CircleIcon className="mt-0.5 size-5 shrink-0 text-stone-300" aria-hidden />
      )}
      <div className="flex-1 space-y-2">
        <p className={done ? 'text-stone-500' : 'font-medium text-stone-900'}>
          {title}
          <span className="sr-only">{done ? ' (done)' : ' (to do)'}</span>
        </p>
        {!done && children}
      </div>
    </li>
  );
}

/**
 * Gets a testnet wallet ready to use a circle: funded account, trustline for
 * the circle's token, and enough balance (test tokens from the faucet).
 * Renders nothing extra once everything is in place.
 */
export function AccountSetup({ token, required }: { token: TokenOption; required: bigint }) {
  const { address, signTransaction } = useWallet();
  const account = useAccountExists(address);
  const balance = useTokenBalance(address, token, account.data === true);
  const tx = useTx();

  if (!address) return null;
  const funded = account.data === true;
  const trusted = balance.data?.hasTrustline === true;
  const enough = (balance.data?.balance ?? 0n) >= required;
  if (funded && trusted && enough) {
    return (
      <p className="text-sm text-stone-600" data-testid="balance">
        Balance: <strong>{formatAmount(balance.data?.balance ?? 0n)}</strong> {token.code}
      </p>
    );
  }

  return (
    <div
      className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4"
      data-testid="account-setup"
    >
      <p className="text-sm font-semibold text-stone-900">Get your testnet wallet ready</p>
      <ol className="space-y-3 text-sm">
        <Step done={funded} title="Create your testnet account">
          <Button
            variant="secondary"
            loading={tx.busy && tx.state.label === 'Fund with Friendbot'}
            onClick={() =>
              void tx.run('Fund with Friendbot', async () => {
                await fundWithFriendbot(address);
                return { value: true };
              })
            }
          >
            Fund with Friendbot
          </Button>
        </Step>
        <Step done={trusted} title={`Allow ${token.code} in your wallet (trustline)`}>
          <Button
            variant="secondary"
            disabled={!funded}
            loading={tx.busy && tx.state.label === 'Add trustline'}
            onClick={() =>
              void tx.run('Add trustline', async ({ signing, submitting }) => {
                const xdr = await buildTrustlineTx(address, token);
                signing();
                const { signedTxXdr } = await signTransaction(xdr);
                submitting();
                return { hash: await submitSigned(signedTxXdr), value: true };
              })
            }
          >
            Add {token.code} trustline
          </Button>
        </Step>
        <Step done={enough} title={`Hold at least ${formatAmount(required)} ${token.code}`}>
          {token.faucet ? (
            <Button
              variant="secondary"
              disabled={!trusted}
              loading={tx.busy && tx.state.label === 'Get test tokens'}
              onClick={() =>
                void tx.run('Get test tokens', async () => {
                  const res = await api.faucet(address);
                  return { hash: res.txHash, value: true };
                })
              }
            >
              Get free test {token.code}
            </Button>
          ) : (
            <p>
              Get testnet USDC from{' '}
              <ExternalLink href="https://faucet.circle.com">faucet.circle.com</ExternalLink>.
            </p>
          )}
          {balance.data && (
            <p className="text-xs text-stone-600">
              Current balance: {formatAmount(balance.data.balance)} {token.code}
            </p>
          )}
        </Step>
      </ol>
      <TxStatus state={tx.state} onDismiss={tx.reset} />
    </div>
  );
}
