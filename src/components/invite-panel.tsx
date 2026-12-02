'use client';

import { Link2 } from 'lucide-react';
import { useState } from 'react';

import { api } from '@/lib/api';
import { toUserMessage } from '@/lib/errors';
import { useSession } from '@/lib/session';

import { Button, CopyButton } from './ui';

/** Creates a shareable invite link. Needs an API session (one wallet signature). */
export function InvitePanel({ circleId }: { circleId: string }) {
  const { getToken } = useSession();
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (url) {
    return (
      <div className="space-y-1">
        <label htmlFor="invite-url" className="text-xs font-medium text-stone-600">
          Share this link with the people you want to invite
        </label>
        <div className="flex items-center gap-1">
          <input
            id="invite-url"
            readOnly
            value={url}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-md border border-stone-300 bg-stone-50 px-2 py-1.5 font-mono text-xs"
            data-testid="invite-url"
          />
          <CopyButton value={url} label="Copy invite link" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <Button
        variant="secondary"
        loading={loading}
        onClick={() => {
          setLoading(true);
          setError(null);
          getToken()
            .then((token) => api.createInvite(circleId, token))
            .then((invite) => setUrl(invite.url))
            .catch((err: unknown) => setError(toUserMessage(err)))
            .finally(() => setLoading(false));
        }}
        data-testid="create-invite"
      >
        <Link2 className="size-4" aria-hidden />
        Create invite link
      </Button>
      <p className="text-xs text-stone-500">Your wallet signs a sign-in message. No fee.</p>
      {error && (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
