import { config } from './config';
import type { HistoryRound } from './schedule';

/** Response types mirror the API's OpenAPI schema (GET /docs-json). */
export interface CircleSummary {
  id: string;
  contractId: string;
  name: string | null;
  description: string | null;
  admin: string;
  token: string;
  contributionAmount: string;
  collateralAmount: string;
  periodSecs: number;
  maxMembers: number;
  memberCount: number;
  payoutOrder: 'JOIN_ORDER' | 'SHUFFLED';
  status: 'OPEN' | 'ACTIVE' | 'COMPLETED' | 'CLOSED';
  currentRound: number;
  nextDeadline: string | null;
  nextRecipient: string | null;
  createdAt: string;
  startedAt: string | null;
  closedAt: string | null;
}

export interface ApiRound extends HistoryRound {
  recipient: string;
  contributions: {
    member: string;
    amount: string;
    onTime: boolean;
    txHash: string;
    createdAt: string;
  }[];
  defaults: {
    member: string;
    covered: string;
    shortfall: string;
    txHash: string;
    createdAt: string;
  }[];
}

export interface ApiMember {
  address: string;
  joinIndex: number;
  payoutRound: number | null;
  collateralLocked: string;
  collateralRemaining: string;
  defaulted: boolean;
  receivedPayout: boolean;
  joinedAt: string;
}

export interface CircleDetail extends CircleSummary {
  members: ApiMember[];
  rounds: ApiRound[];
}

export interface CircleList {
  items: CircleSummary[];
  total: number;
}

export interface Reliability {
  address: string;
  score: number | null;
  grade: 'new' | 'excellent' | 'good' | 'fair' | 'poor';
  settledRounds: number;
  onTime: number;
  late: number;
  missed: number;
  circlesJoined: number;
  payoutsReceived: number;
  circles: {
    circleId: string;
    name: string | null;
    status: string;
    settledRounds: number;
    onTime: number;
    late: number;
    missed: number;
  }[];
}

export interface Invite {
  code: string;
  url: string;
  circleId: string;
  expiresAt: string;
  maxUses: number | null;
  uses: number;
}

export interface ResolvedInvite extends Invite {
  createdBy: string;
  circle: CircleSummary | null;
}

export interface Me {
  address: string;
  email: string | null;
  remindersEnabled: boolean;
}

export interface Session {
  token: string;
  account: string;
  expiresAt: string;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(
  path: string,
  { token, body, method = 'GET' }: { token?: string; body?: unknown; method?: string } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${config.apiUrl}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Could not reach the Ajo Circles API.');
  }
  if (!response.ok) {
    let message = response.statusText || 'Request failed';
    try {
      const data = (await response.json()) as { message?: string | string[] };
      if (data.message)
        message = Array.isArray(data.message) ? data.message.join(', ') : data.message;
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(response.status, message);
  }
  return (await response.json()) as T;
}

/** Returns null instead of throwing for 404s. */
async function optional<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

export const api = {
  circles: (params: { status?: string; member?: string; limit?: number } = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, String(v)]),
    );
    return request<CircleList>(`/circles?${qs.toString()}`);
  },
  circle: (id: string) => optional(request<CircleDetail>(`/circles/${id}`)),
  walletCircles: (address: string) => request<CircleList>(`/wallets/${address}/circles`),
  reliability: (address: string) => request<Reliability>(`/wallets/${address}/reliability`),

  invite: (code: string) => request<ResolvedInvite>(`/invites/${encodeURIComponent(code)}`),
  createInvite: (circleId: string, token: string) =>
    request<Invite>(`/circles/${circleId}/invites`, { method: 'POST', token, body: {} }),
  acceptInvite: (code: string, token: string) =>
    request<Invite>(`/invites/${encodeURIComponent(code)}/accept`, { method: 'POST', token }),

  updateMetadata: (circleId: string, token: string, body: { name: string; description?: string }) =>
    request(`/circles/${circleId}/metadata`, { method: 'PATCH', token, body }),

  challenge: (account: string) =>
    request<{ transaction: string; networkPassphrase: string; expiresAt: string }>(
      `/auth/challenge?account=${account}`,
    ),
  verify: (transaction: string) =>
    request<Session>('/auth/verify', { method: 'POST', body: { transaction } }),
  me: (token: string) => request<Me>('/me', { token }),
  updateMe: (token: string, body: { email?: string | null; remindersEnabled?: boolean }) =>
    request<Me>('/me', { method: 'PATCH', token, body }),

  faucet: (address: string) =>
    request<{ txHash: string; amount: string; asset: string }>('/faucet/tusdc', {
      method: 'POST',
      body: { address },
    }),
};
