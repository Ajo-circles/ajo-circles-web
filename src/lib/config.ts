import { Networks } from '@stellar/stellar-sdk';

export interface TokenOption {
  key: 'tusdc' | 'usdc';
  code: string;
  name: string;
  /** Stellar Asset Contract address. */
  contractId: string;
  /** Classic issuer, needed for trustlines. */
  issuer: string;
  decimals: number;
  /** True when the Ajo API faucet can send this token. */
  faucet: boolean;
  description: string;
}

// NEXT_PUBLIC_* values are inlined at build time, so each must be read literally.
export const config = {
  network: process.env.NEXT_PUBLIC_STELLAR_NETWORK ?? 'testnet',
  rpcUrl: process.env.NEXT_PUBLIC_STELLAR_RPC_URL ?? 'https://soroban-testnet.stellar.org',
  networkPassphrase: process.env.NEXT_PUBLIC_NETWORK_PASSPHRASE ?? Networks.TESTNET,
  friendbotUrl: process.env.NEXT_PUBLIC_FRIENDBOT_URL ?? 'https://friendbot.stellar.org',
  circleContractId:
    process.env.NEXT_PUBLIC_CIRCLE_CONTRACT_ID ??
    'CBG72AWLFSARFQ3D45ZLSDLCVPKE6HKJXJ6ELPUYX5QCDHSKRI2F32KI',
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000',
  explorerUrl: process.env.NEXT_PUBLIC_EXPLORER_URL ?? 'https://stellar.expert/explorer/testnet',
  /** E2E only: sign with a keypair from localStorage instead of a wallet. */
  mockWallet: process.env.NEXT_PUBLIC_E2E_MOCK_WALLET === 'true',
} as const;

export const TOKENS: TokenOption[] = [
  {
    key: 'tusdc',
    code: 'TUSDC',
    name: 'Test USDC',
    contractId:
      process.env.NEXT_PUBLIC_TUSDC_CONTRACT_ID ??
      'CAATWVLVLRNQDVKTFACR53QRMF2A7A5DV2RPWCEQSBKN5LRUIINCCV5A',
    issuer:
      process.env.NEXT_PUBLIC_TUSDC_ISSUER ??
      'GB2CKQLGBFJE5UAGU7KYMZJAUIO5O5GC7YARA64X4KCZFFLBAJH7CEEE',
    decimals: 7,
    faucet: true,
    description: 'Free test dollars from the Ajo faucet. Best for trying things out.',
  },
  {
    key: 'usdc',
    code: 'USDC',
    name: 'USDC (Circle testnet)',
    contractId: 'CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA',
    issuer: 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5',
    decimals: 7,
    faucet: false,
    description: "Circle's testnet USDC. Get some at faucet.circle.com.",
  },
];

export const DEFAULT_TOKEN: TokenOption = TOKENS[0]!;

export function tokenByContract(contractId: string): TokenOption | undefined {
  return TOKENS.find((t) => t.contractId === contractId);
}

export const explorer = {
  tx: (hash: string) => `${config.explorerUrl}/tx/${hash}`,
  address: (address: string) =>
    `${config.explorerUrl}/${address.startsWith('C') ? 'contract' : 'account'}/${address}`,
};
