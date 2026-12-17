'use client';

import Link from 'next/link';
import { headerLinkClass } from '@/components/CategoriesLink';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { DataTable } from '@/components/DataTable';
import { Badge, inputClass } from '@/components/ui';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { useUrlState } from '@/lib/useUrlState';
import { isUuid } from '@/lib/listParams';
import type { WorkCategory, WorkRow, WorkStatus } from './types';

const linkButton =
  'inline-flex w-full min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none sm:w-auto';

const WORK_STATUSES: { value: WorkStatus; label: string }[] = [
  { value: 'published', label: 'Live' },
  { value: 'draft', label: 'Draft' },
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
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Work</h1>
          <p className="max-w-2xl text-ink-soft">
            Each project is a card on /work and a page of its own. Click one to change it.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link href="/work/catalog" className={headerLinkClass}>
            Tech, plugins & sizes
          </Link>
          <Link href="/work/categories" className={headerLinkClass}>
            Industries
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
        noun={['project', 'projects']}
        searchPlaceholder="Search by name, tagline or slug"
        onRowClick={(w) => router.push(`/work/edit?id=${w.id}`)}
        rowLabel={(w) => `Edit ${w.title}`}
        emptyText={categoryId || status ? 'No projects match these filters.' : 'No projects yet.'}
        toolbar={
          <>
            <select
              aria-label="Show projects in industry"
              value={isUuid(categoryId) ? categoryId : ''}
              onChange={(e) => update({ categoryId: e.target.value, page: undefined })}
              className={`${inputClass} w-full sm:w-56`}
            >
              <option value="">All industries</option>
              {categories.data?.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Show projects by status"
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
              Add project
            </Link>
          </>
        }
        columns={[
          {
            key: 'title',
            label: 'Project',
            render: (w) => (
              <span className="flex items-center gap-3">
                {w.screenshotSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element -- a remote screenshot of any size
                  <img
                    src={w.screenshotSrc}
                    alt=""
                    className="hidden h-10 w-16 shrink-0 rounded-lg border border-line object-cover object-top sm:block"
                  />
                ) : (
                  <span
                    aria-hidden
                    className="hidden h-10 w-16 shrink-0 rounded-lg border border-dashed border-line sm:block"
                  />
                )}
                <span className="min-w-0">
                  <strong className="block break-words">{w.title}</strong>
                  <small className="font-mono break-all text-ink-faint">/work/{w.slug}</small>
                </span>
              </span>
            ),
          },
          {
            key: 'tagline',
            label: 'Tagline',
            className: 'hidden md:table-cell',
            render: (w) => w.tagline ?? '',
          },
          {
            key: 'status',
            label: 'Status',
            render: (w) => (
              <span className="flex flex-wrap gap-1">
                <Badge tone={w.status === 'published' ? 'green' : 'gray'}>
                  Card: {w.status === 'published' ? 'Live' : 'Draft'}
                </Badge>
                <Badge
                  tone={
                    w.status === 'published' && w.pagePublished ? 'green' : w.pagePublished ? 'blue' : 'gray'
                  }
                >
                  Page: {w.pagePublished ? (w.status === 'published' ? 'Live' : 'Ready') : 'Not published'}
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
