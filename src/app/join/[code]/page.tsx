import type { Metadata } from 'next';

import { JoinInvite } from './join-invite';

export const metadata: Metadata = { title: 'Join a circle' };

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <JoinInvite code={code} />;
}
