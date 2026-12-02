import type { Metadata } from 'next';

import { CircleDashboard } from './circle-dashboard';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  return { title: `Circle #${id}` };
}

export default async function CirclePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CircleDashboard id={id} />;
}
