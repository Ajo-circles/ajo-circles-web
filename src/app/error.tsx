'use client';

import { ErrorState } from '@/components/states';

export default function RouteError({ error, reset }: { error: Error; reset: () => void }) {
  return <ErrorState title="This page hit an error" error={error} onRetry={reset} />;
}
