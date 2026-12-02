import {
  Client,
  CircleStatus,
  PayoutOrder,
  type Circle,
  type MemberStatus,
  type Round,
} from 'circle-bindings';
import type { contract } from '@stellar/stellar-sdk';

import { config } from './config';
import { contractErrorFromName } from './errors';

export { CircleStatus, PayoutOrder };
export type { Circle, MemberStatus, Round };

export type SignTransaction = (
  xdr: string,
  opts?: { networkPassphrase?: string; address?: string },
) => Promise<{ signedTxXdr: string; signerAddress?: string }>;

/** Generated contract client. Reads need no signer; writes need both options. */
export function circleClient(opts: { publicKey?: string; signTransaction?: SignTransaction } = {}) {
  return new Client({
    contractId: config.circleContractId,
    networkPassphrase: config.networkPassphrase,
    rpcUrl: config.rpcUrl,
    allowHttp: config.rpcUrl.startsWith('http://'),
    publicKey: opts.publicKey,
    signTransaction: opts.signTransaction as contract.ClientOptions['signTransaction'],
  });
}

type Simulated<T> = { result: contract.Result<T> };

/** Unwraps a simulated read. Contract errors become `ContractCallError`; "not found" becomes null. */
function unwrapRead<T>(tx: Simulated<T>, notFound: string[]): T | null {
  const result = tx.result;
  if (result.isOk()) return result.unwrap();
  const name = result.unwrapErr().message;
  if (notFound.includes(name)) return null;
  throw contractErrorFromName(name);
}

const reader = () => circleClient();

export async function readCircle(id: bigint): Promise<Circle | null> {
  return unwrapRead(await reader().get_circle({ circle_id: id }), ['CircleNotFound']);
}

export async function readRound(id: bigint, round: number): Promise<Round | null> {
  return unwrapRead(await reader().get_round({ circle_id: id, round }), [
    'CircleNotFound',
    'RoundNotFound',
  ]);
}

export async function readMemberStatus(id: bigint, member: string): Promise<MemberStatus | null> {
  return unwrapRead(await reader().get_member_status({ circle_id: id, member }), [
    'CircleNotFound',
    'NotMember',
  ]);
}

export async function readCircleCount(): Promise<bigint> {
  return (await reader().circle_count()).result;
}

/** The success type of a contract call: `Result<T>` unwraps to `T`. */
export type Unwrapped<T> = T extends contract.Result<infer U> ? U : T;

export interface SentCall<T> {
  hash: string | undefined;
  value: Unwrapped<T>;
}

/**
 * Checks the simulation for a contract error before asking the wallet to
 * sign, then signs, submits and waits for the result.
 */
export async function sendCall<T>(tx: contract.AssembledTransaction<T>): Promise<SentCall<T>> {
  const simulated = tx.result as unknown;
  if (isResult(simulated) && simulated.isErr()) {
    throw contractErrorFromName(simulated.unwrapErr().message);
  }
  const sent = await tx.signAndSend();
  const value: unknown = sent.result;
  if (isResult(value)) {
    if (value.isErr()) throw contractErrorFromName(value.unwrapErr().message);
    return { hash: sent.sendTransactionResponse?.hash, value: value.unwrap() as Unwrapped<T> };
  }
  return { hash: sent.sendTransactionResponse?.hash, value: value as Unwrapped<T> };
}

function isResult(value: unknown): value is contract.Result<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'isErr' in value &&
    typeof (value as { isErr: unknown }).isErr === 'function'
  );
}
