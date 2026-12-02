'use client';

import { useEffect, useState } from 'react';

import { formatCountdown, formatDateTime } from '@/lib/format';

/** Live countdown. Updates every second but only announces changes on focus. */
export function Countdown({ to }: { to: Date }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const remaining = to.getTime() - now;
  return (
    <time
      dateTime={to.toISOString()}
      title={formatDateTime(to)}
      className={remaining < 0 ? 'text-red-700' : undefined}
    >
      {formatCountdown(remaining)}
    </time>
  );
}
