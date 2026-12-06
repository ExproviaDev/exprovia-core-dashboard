'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DataTable } from '@/components/DataTable';
import { Badge, inputClass } from '@/components/ui';
import { fmtDate } from '@/lib/format';
import { useUrlState } from '@/lib/useUrlState';
import { SERVICE_STATUSES } from '@/schemas/service';
import { isUuid } from '../locations/types';
import { STATUS_LABEL, useCategories, type ServiceRow } from './types';

const linkButton =
  'inline-flex w-full min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none sm:w-auto';

export default function ServicesPage() {
  const router = useRouter();
  const { sp, update } = useUrlState();
  const categories = useCategories();
  const categoryId = sp.get('categoryId') ?? '';
  const status = sp.get('status') ?? '';

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Services</h1>
          <p className="max-w-2xl text-ink-soft">
            Each service is a card in one of the main services, and can have its own page. Click one to change
            it.
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <Link
            href="/services/categories"
            className={`${linkButton} border border-ink/15 bg-surface/80 text-ink shadow-sm hover:bg-canvas`}
          >
            Main services
          </Link>
          <Link
            href={isUuid(categoryId) ? `/services/new?categoryId=${categoryId}` : '/services/new'}
            className={`${linkButton} bg-primary text-on-primary shadow-md shadow-primary-strong/30 hover:bg-primary-hover`}
          >
            <span aria-hidden className="text-lg leading-none">
              +
            </span>
            New service
          </Link>
        </div>
      </header>

      <DataTable<ServiceRow>
        path="/services"
        filters={['categoryId', 'status']}
        // a broken link (?categoryId=x, ?status=x) shows everything instead of a 400
        mapParams={(p) => ({
          ...p,
          categoryId: isUuid(String(p.categoryId)) ? p.categoryId : undefined,
          status: (SERVICE_STATUSES as readonly string[]).includes(String(p.status)) ? p.status : undefined,
        })}
        noun={['service', 'services']}
        searchPlaceholder="Search by name or slug"
        onRowClick={(s) => router.push(`/services/edit?id=${s.id}`)}
        rowLabel={(s) => `Edit ${s.title}`}
        emptyText={
          categoryId || status
            ? 'No services match these filters.'
            : 'No services yet. Press “New service” to add the first one.'
        }
        toolbar={
          <>
            <select
              aria-label="Show services of"
              value={isUuid(categoryId) ? categoryId : ''}
              onChange={(e) => update({ categoryId: e.target.value, page: undefined })}
              className={`${inputClass} w-full sm:w-56`}
            >
              <option value="">All main services</option>
              {categories.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Show services that are"
              value={(SERVICE_STATUSES as readonly string[]).includes(status) ? status : ''}
              onChange={(e) => update({ status: e.target.value, page: undefined })}
              className={`${inputClass} w-full sm:w-40`}
            >
              <option value="">Live and draft</option>
              {SERVICE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </>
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
            key: 'category',
            label: 'Main service',
            className: 'hidden md:table-cell',
            render: (s) => <span className="text-ink-soft">{s.categoryName}</span>,
          },
          {
            key: 'status',
            label: 'On the websites',
            render: (s) => (
              <span className="flex flex-wrap gap-1.5">
                <Badge tone={s.status === 'published' ? 'green' : 'gray'}>
                  Card: {STATUS_LABEL[s.status]}
                </Badge>
                {s.pagePublished && <Badge tone={s.status === 'published' ? 'green' : 'blue'}>Page</Badge>}
              </span>
            ),
          },
          {
            key: 'updatedAt',
            label: 'Last changed',
            sortable: true,
            className: 'hidden lg:table-cell',
            render: (s) => <span className="whitespace-nowrap text-ink-soft">{fmtDate(s.updatedAt)}</span>,
          },
        ]}
      />
    </div>
  );
}
