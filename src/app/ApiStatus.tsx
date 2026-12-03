'use client';

import { useQuery } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';

type Me = { id: string; name: string; email: string; role: string };

// 200 → signed in, 401 → server is fine but nobody is signed in, anything else → problem
async function checkServer() {
  try {
    return { me: await api.get<Me>('/auth/me') };
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return { me: null };
    throw e;
  }
}

export function ApiStatus() {
  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['server-status'],
    queryFn: checkServer,
    retry: false,
  });

  if (isPending) {
    return <StatusRow tone="checking" title="Checking the connection…" text="This takes a second." />;
  }

  if (isError) {
    return (
      <StatusRow
        tone="error"
        title="Can't reach the server"
        text={error instanceof ApiError ? error.message : 'Something went wrong. Please try again.'}
        action={
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="rounded-full border border-ink/15 bg-surface px-4 py-2 text-sm font-semibold text-ink shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:opacity-60"
          >
            {isFetching ? 'Trying…' : 'Try again'}
          </button>
        }
      />
    );
  }

  return data.me ? (
    <StatusRow tone="ok" title={`Signed in as ${data.me.name}`} text={data.me.email} />
  ) : (
    <StatusRow
      tone="ok"
      title="Connected to the server"
      text="Everything is working. The sign-in page comes next."
    />
  );
}

const tones = {
  checking: { dot: 'bg-ink-faint animate-pulse', box: 'bg-surface border-line' },
  ok: { dot: 'bg-success', box: 'bg-success-soft border-success/20' },
  error: { dot: 'bg-danger', box: 'bg-danger-soft border-danger/20' },
} as const;

function StatusRow({
  tone,
  title,
  text,
  action,
}: {
  tone: keyof typeof tones;
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  const t = tones[tone];
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border p-4 ${t.box}`}
    >
      <span className="relative flex size-3 shrink-0 self-start sm:self-center mt-1.5 sm:mt-0">
        {tone === 'ok' && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
        )}
        <span className={`relative inline-flex size-3 rounded-full ${t.dot}`} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink">{title}</p>
        <p className="text-sm break-words text-ink-soft">{text}</p>
      </div>
      {action}
    </div>
  );
}
