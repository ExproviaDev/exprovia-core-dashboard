'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { DataTable } from '@/components/DataTable';
import { Button, Badge, inputClass } from '@/components/ui';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { useUrlState } from '@/lib/useUrlState';
import { isUuid } from '../locations/types';
import type { WorkCategory, WorkRow, WorkStatus } from './types';

const linkButton =
  'inline-flex w-full min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none sm:w-auto';

const WORK_STATUSES: { value: WorkStatus; label: string }[] = [
  { value: 'published', label: 'Live' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
];

const isWorkStatus = (value: string): value is WorkStatus =>
  WORK_STATUSES.some((status) => status.value === value);

export default function WorkPage() {
  const router = useRouter();
  const { sp, update } = useUrlState();
  const categories = useQuery({
    queryKey: ['work-categories'],
    queryFn: () => api.get<WorkCategory[]>('/work-categories'),
  });
  const categoryId = sp.get('categoryId') ?? '';
  const status = sp.get('status') ?? '';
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
        </div>
      </header>
      <DataTable<WorkRow>
        path="/work"
        filters={['categoryId', 'status']}
        mapParams={(p) => ({
          ...p,
          categoryId: isUuid(String(p.categoryId)) ? p.categoryId : undefined,
          status: isWorkStatus(String(p.status)) ? p.status : undefined,
        })}
        noun={['Work item', 'Work items']}
        searchPlaceholder="Search by client, headline or slug"
        onRowClick={(w) => router.push(`/work/edit?id=${w.id}`)}
        rowLabel={(w) => `Edit ${w.client}: ${w.headline}`}
        emptyText={categoryId || status ? 'No Work items match these filters.' : 'No Work items yet.'}
        toolbar={
          <>
            <select
              aria-label="Show Work in category"
              value={isUuid(categoryId) ? categoryId : ''}
              onChange={(e) => update({ categoryId: e.target.value, page: undefined })}
              className={`${inputClass} w-full sm:w-56`}
            >
              <option value="">All categories</option>
              {categories.data?.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Show Work by status"
              value={isWorkStatus(status) ? status : ''}
              onChange={(e) => update({ status: e.target.value, page: undefined })}
              className={`${inputClass} w-full sm:w-40`}
            >
              <option value="">All statuses</option>
              {WORK_STATUSES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
            <Link
              href="/work/new"
              className={`${linkButton} bg-primary text-on-primary shadow-md shadow-primary-strong/30 hover:bg-primary-hover`}
            >
              <span aria-hidden className="text-lg leading-none">
                +
              </span>
              Add Work
            </Link>
          </>
        }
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
