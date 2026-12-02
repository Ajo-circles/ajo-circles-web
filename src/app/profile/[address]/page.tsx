import type { Metadata } from 'next';

import { ProfileView } from './profile-view';

export const metadata: Metadata = { title: 'Profile' };

export default async function ProfilePage({ params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  return <ProfileView address={address} />;
}
