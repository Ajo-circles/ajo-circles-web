'use client';

import { useQuery, type QueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';
import type { TokenOption } from '@/lib/config';
import { readCircle, readMemberStatus, readRound } from '@/lib/contract';
import { accountExists, tokenBalance } from '@/lib/stellar';

/** Query keys use strings: TanStack Query cannot hash bigint. */
export const keys = {
  circle: (id: string) => ['chain', 'circle', id] as const,
  round: (id: string, index: number) => ['chain', 'round', id, index] as const,
  member: (id: string, address: string) => ['chain', 'member', id, address] as const,
  account: (address: string) => ['chain', 'account', address] as const,
  balance: (address: string, token: string) => ['chain', 'balance', address, token] as const,
  apiCircle: (id: string) => ['api', 'circle', id] as const,
  circles: (filter: string) => ['api', 'circles', filter] as const,
  walletCircles: (address: string) => ['api', 'wallet-circles', address] as const,
  reliability: (address: string) => ['api', 'reliability', address] as const,
  invite: (code: string) => ['api', 'invite', code] as const,
};

/** Refresh chain reads now and indexed API data once the indexer has caught up. */
export function refreshAfterTx(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: ['chain'] });
  void queryClient.invalidateQueries({ queryKey: ['api'] });
  setTimeout(() => void queryClient.invalidateQueries({ queryKey: ['api'] }), 7_000);
}

export function parseCircleId(raw: string): bigint | null {
  return /^\d{1,20}$/.test(raw) && BigInt(raw) > 0n ? BigInt(raw) : null;
}

export function useChainCircle(id: string) {
  const circleId = parseCircleId(id);
  return useQuery({
    queryKey: keys.circle(id),
    queryFn: () => readCircle(circleId!),
    enabled: circleId !== null,
    refetchInterval: 15_000,
  });
}

export function useChainRound(id: string, index: number | undefined, enabled = true) {
  const circleId = parseCircleId(id);
  return useQuery({
    queryKey: keys.round(id, index ?? -1),
    queryFn: () => readRound(circleId!, index!),
    enabled: enabled && circleId !== null && index !== undefined,
    refetchInterval: 10_000,
  });
}

export function useMemberStatus(id: string, address: string | null) {
  const circleId = parseCircleId(id);
  return useQuery({
    queryKey: keys.member(id, address ?? ''),
    queryFn: () => readMemberStatus(circleId!, address!),
    enabled: circleId !== null && Boolean(address),
  });
}

export function useIndexedCircle(id: string) {
  return useQuery({
    queryKey: keys.apiCircle(id),
    queryFn: () => api.circle(id),
    refetchInterval: 20_000,
    retry: 1,
  });
}

export function useCircles(status?: string) {
  return useQuery({
    queryKey: keys.circles(status ?? 'all'),
    queryFn: () => api.circles({ status, limit: 6 }),
  });
}

export function useWalletCircles(address: string | null) {
  return useQuery({
    queryKey: keys.walletCircles(address ?? ''),
    queryFn: () => api.walletCircles(address!),
    enabled: Boolean(address),
  });
}

export function useReliability(address: string) {
  return useQuery({ queryKey: keys.reliability(address), queryFn: () => api.reliability(address) });
}

export function useInvite(code: string) {
  return useQuery({ queryKey: keys.invite(code), queryFn: () => api.invite(code), retry: false });
}

export function useAccountExists(address: string | null) {
  return useQuery({
    queryKey: keys.account(address ?? ''),
    queryFn: () => accountExists(address!),
    enabled: Boolean(address),
  });
}

export function useTokenBalance(
  address: string | null,
  token: TokenOption | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: keys.balance(address ?? '', token?.contractId ?? ''),
    queryFn: () => tokenBalance(address!, token!),
    enabled: enabled && Boolean(address && token),
  });
}
