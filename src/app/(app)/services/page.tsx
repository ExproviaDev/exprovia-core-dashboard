'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DataTable } from '@/components/DataTable';
import { fmtDate } from '@/lib/format';
import type { ServiceRow } from './types';

export default function ServicesPage() {
  const router = useRouter();
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Services</h1>
        <p className="text-ink-soft">
          The services Exprovia offers. Each one has its own page on the websites. Click one to change it.
        </p>
      </header>

      <DataTable<ServiceRow>
        path="/services"
        noun={['service', 'services']}
        searchPlaceholder="Search by title or slug"
        onRowClick={(s) => router.push(`/services/edit?id=${s.id}`)}
        rowLabel={(s) => `Edit ${s.title}`}
        emptyText="No services yet. Press “New service” to add the first one."
        toolbar={
          <Link
            href="/services/new"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary shadow-lg shadow-primary-strong/40 transition-colors hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <span aria-hidden className="text-lg leading-none">
              +
            </span>
            New service
          </Link>
        }
        columns={[
          {
            key: 'title',
            label: 'Service',
            sortable: true,
            render: (s) => (
              <span className="block max-w-md">
                <span className="block font-medium text-ink">{s.title}</span>
                <span className="line-clamp-1 text-xs text-ink-soft">{s.shortDescription}</span>
              </span>
            ),
          },
          {
            key: 'slug',
            label: 'Slug',
            sortable: true,
            render: (s) => (
              <span className="font-mono text-xs whitespace-nowrap text-ink-soft">{s.slug}</span>
            ),
          },
          {
            key: 'updatedAt',
            label: 'Last changed',
            sortable: true,
            render: (s) => <span className="whitespace-nowrap text-ink-soft">{fmtDate(s.updatedAt)}</span>,
          },
        ]}
      />
    </div>
  );
}
