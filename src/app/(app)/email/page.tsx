'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DataTable } from '@/components/DataTable';
import { Badge } from '@/components/ui';
import { fmtDate } from '@/lib/format';
import { SendingOffBanner, type Campaign } from './types';

const linkButton =
  'inline-flex w-full min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none sm:w-auto';

/** "120 delivered · 3 failed" — only the parts that are not zero */
function Summary({ c }: { c: Campaign['counts'] }) {
  const reached = (c.SENT ?? 0) + (c.DELIVERED ?? 0);
  const bad = (c.FAILED ?? 0) + (c.BOUNCED ?? 0) + (c.COMPLAINED ?? 0);
  return (
    <span className="flex flex-wrap gap-1.5">
      <Badge tone="green">{reached} sent</Badge>
      {!!c.QUEUED && <Badge tone="blue">{c.QUEUED} waiting</Badge>}
      {bad > 0 && <Badge tone="red">{bad} failed</Badge>}
      {!!c.SKIPPED && <Badge>{c.SKIPPED} skipped</Badge>}
    </span>
  );
}

export default function EmailPage() {
  const router = useRouter();
  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Email</h1>
          <p className="text-ink-soft">
            Every promotional email that was sent. To send a new one, pick leads on the{' '}
            <Link href="/leads" className="font-medium text-accent underline">
              Leads page
            </Link>
            .
          </p>
        </div>
        <Link
          href="/email/templates"
          className={`${linkButton} border border-ink/15 bg-surface/80 text-ink shadow-sm hover:bg-canvas`}
        >
          Templates
        </Link>
      </header>

      <SendingOffBanner />

      <DataTable<Campaign>
        path="/email/campaigns"
        search={false}
        noun={['email', 'emails']}
        emptyText="Nothing sent yet."
        onRowClick={(c) => router.push(`/email/campaign?id=${c.id}`)}
        rowLabel={(c) => `Open ${c.name}`}
        columns={[
          {
            key: 'name',
            label: 'Email',
            render: (c) => (
              <span className="block max-w-md">
                <span className="block font-medium break-words text-ink">{c.name}</span>
                <span className="line-clamp-1 text-xs text-ink-soft">{c.subject}</span>
              </span>
            ),
          },
          {
            key: 'counts',
            label: 'People',
            render: (c) => (
              <span className="space-y-1">
                <span className="block text-xs text-ink-soft">{c.counts.total} people</span>
                <Summary c={c.counts} />
              </span>
            ),
          },
          {
            key: 'createdAt',
            label: 'Sent',
            className: 'hidden md:table-cell',
            render: (c) => (
              <span className="whitespace-nowrap text-ink-soft">
                {c.status === 'SENDING' ? 'Sending…' : fmtDate(c.createdAt)}
              </span>
            ),
          },
        ]}
      />
    </div>
  );
}
