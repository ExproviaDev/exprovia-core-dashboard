'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DataTable } from '@/components/DataTable';
import { fmtDate } from '@/lib/format';
import type { CaseStudyRow } from './types';

export default function CaseStudiesPage() {
  const router = useRouter();
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Case studies</h1>
        <p className="text-ink-soft">
          Stories of work done for clients, with the results. Click one to change it.
        </p>
      </header>

      <DataTable<CaseStudyRow>
        path="/case-studies"
        noun={['case study', 'case studies']}
        searchPlaceholder="Search by title, client or slug"
        onRowClick={(c) => router.push(`/case-studies/edit?id=${c.id}`)}
        rowLabel={(c) => `Edit ${c.title}`}
        emptyText="No case studies yet. Press “New case study” to add the first one."
        toolbar={
          <Link
            href="/case-studies/new"
            className="inline-flex items-center justify-center gap-2 min-h-11 shrink-0 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold whitespace-nowrap text-on-primary shadow-md shadow-primary-strong/30 transition-colors hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <span aria-hidden className="text-lg leading-none">
              +
            </span>
            New case study
          </Link>
        }
        columns={[
          {
            key: 'title',
            label: 'Case study',
            sortable: true,
            render: (c) => (
              <span className="block max-w-md">
                <span className="block font-medium text-ink">{c.title}</span>
                <span className="line-clamp-1 text-xs text-ink-soft">{c.summary}</span>
              </span>
            ),
          },
          {
            key: 'clientName',
            label: 'Client',
            sortable: true,
            render: (c) => <span className="whitespace-nowrap text-ink-soft">{c.clientName}</span>,
          },
          {
            key: 'updatedAt',
            label: 'Last changed',
            sortable: true,
            className: 'hidden sm:table-cell',
            render: (c) => <span className="whitespace-nowrap text-ink-soft">{fmtDate(c.updatedAt)}</span>,
          },
        ]}
      />
    </div>
  );
}
