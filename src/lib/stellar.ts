import { Asset, BASE_FEE, Operation, TransactionBuilder, rpc } from '@stellar/stellar-sdk';

import { config, type TokenOption } from './config';

export const server = new rpc.Server(config.rpcUrl, {
  allowHttp: config.rpcUrl.startsWith('http://'),
});

export async function accountExists(address: string): Promise<boolean> {
  try {
    await server.getAccount(address);
    return true;
  } catch (err) {
    if (err instanceof Error && /not found/i.test(err.message)) return false;
    throw err;
  }
}

/** Creates and funds a testnet account. Succeeds if it was already funded. */
export async function fundWithFriendbot(address: string): Promise<void> {
  const response = await fetch(`${config.friendbotUrl}?addr=${encodeURIComponent(address)}`);
  if (response.ok) return;
  const body = await response.text();
  if (/already exist|createAccountAlreadyExist/i.test(body)) return;
  throw new Error('Friendbot could not fund this account. Try again in a minute.');
}

export interface TokenBalance {
  hasTrustline: boolean;
  balance: bigint;
}

export async function tokenBalance(address: string, token: TokenOption): Promise<TokenBalance> {
  const result = await server.getAssetBalance(address, new Asset(token.code, token.issuer));
  if (!result.balanceEntry) return { hasTrustline: false, balance: 0n };
  return { hasTrustline: true, balance: BigInt(result.balanceEntry.amount) };
}

/** Unsigned XDR for a classic `changeTrust` so the wallet can hold the token. */
export async function buildTrustlineTx(address: string, token: TokenOption): Promise<string> {
  const account = await server.getAccount(address);
  return new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: config.networkPassphrase,
  })
    .addOperation(Operation.changeTrust({ asset: new Asset(token.code, token.issuer) }))
    .setTimeout(120)
    .build()
    .toXDR();
}

/** Submits a signed classic transaction and waits for it to land. Returns the hash. */
export async function submitSigned(signedXdr: string): Promise<string> {
  const tx = TransactionBuilder.fromXDR(signedXdr, config.networkPassphrase);
  const sent = await server.sendTransaction(tx);
  if (sent.status === 'ERROR') {
    throw new Error(
      `Transaction rejected: ${JSON.stringify(sent.errorResult?.toJSON() ?? sent.status)}`,
    );
  }
  const final = await server.pollTransaction(sent.hash, { attempts: 30 });
  if (final.status !== rpc.Api.GetTransactionStatus.SUCCESS) {
    throw new Error(`Transaction ${final.status.toLowerCase()}`);
  }
  return sent.hash;
}
