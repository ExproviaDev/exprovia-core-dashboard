'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DataTable } from '@/components/DataTable';
import { Button, Badge } from '@/components/ui';
import { fmtDate } from '@/lib/format';
import { useUrlState } from '@/lib/useUrlState';
import type { WorkRow } from './types';

export default function WorkPage() {
  const router = useRouter();
  const { sp } = useUrlState();
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Work</h1>
          <p className="text-ink-soft">Manage portfolio cards and detail pages.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/work/categories">
            <Button>Categories</Button>
          </Link>
          <Link href="/work/new">
            <Button variant="primary">+ Add Work</Button>
          </Link>
        </div>
      </header>
      <DataTable<WorkRow>
        path="/work"
        filters={['status']}
        noun={['Work item', 'Work items']}
        searchPlaceholder="Search by client, headline or slug"
        onRowClick={(w) => router.push(`/work/edit?id=${w.id}`)}
        rowLabel={(w) => `Edit ${w.client}: ${w.headline}`}
        emptyText={sp.get('status') ? 'No Work items match this filter.' : 'No Work items yet.'}
        columns={[
          {
            key: 'client',
            label: 'Client',
            render: (w) => (
              <span>
                <strong className="block">{w.client}</strong>
                <small className="font-mono text-ink-faint">/work/{w.slug}</small>
              </span>
            ),
          },
          {
            key: 'headline',
            label: 'Headline',
            className: 'hidden md:table-cell',
            render: (w) => w.headline,
          },
          {
            key: 'status',
            label: 'Status',
            render: (w) => (
              <span className="flex flex-wrap gap-1.5">
                <Badge tone={w.status === 'published' ? 'green' : 'gray'}>Card: {w.status}</Badge>
                <Badge tone={w.pagePublished ? (w.status === 'published' ? 'green' : 'blue') : 'gray'}>
                  Page: {w.pagePublished ? 'Published' : 'Draft'}
                </Badge>
              </span>
            ),
          },
          {
            key: 'updatedAt',
            label: 'Updated',
            className: 'hidden lg:table-cell',
            render: (w) => fmtDate(w.updatedAt),
          },
        ]}
      />
    </div>
  );
}
