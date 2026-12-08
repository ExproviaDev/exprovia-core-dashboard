'use client';

import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { DataTable } from '@/components/DataTable';
import { Badge, Button, inputClass } from '@/components/ui';
import { fmtDate } from '@/lib/format';
import { useUrlState } from '@/lib/useUrlState';
import { SERVICE_STATUSES } from '@/schemas/service';
import { isUuid } from '../locations/types';
import { STATUS_LABEL } from '../services/types';
import { useSiteOptions } from '../services/websites';
import { SitesLine } from '../solutions/SitesLine';
import { NewInsightModal } from './NewInsightModal';
import { CATEGORIES_KEY, useCategories, type InsightRow } from './types';

const linkButton =
  'inline-flex w-full min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none sm:w-auto border border-ink/15 bg-surface/80 text-ink shadow-sm hover:bg-canvas';

/** /insights — the blog articles of every website */
export default function InsightsPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { sp, update } = useUrlState();
  const categories = useCategories();
  const sites = useSiteOptions();
  const [creating, setCreating] = useState(false);
  const categoryId = isUuid(sp.get('categoryId') ?? '') ? sp.get('categoryId')! : '';
  const status = sp.get('status') ?? '';

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Insights</h1>
          <p className="max-w-2xl text-ink-soft">
            Each article is a page at /insights/&lt;slug&gt;. The website that shows it is its author. Click
            one to change it.
          </p>
        </div>
        <Link href="/insights/categories" className={linkButton}>
          Categories
        </Link>
      </header>

      <DataTable<InsightRow>
        path="/insights"
        filters={['categoryId', 'status']}
        // a broken link (?categoryId=x, ?status=x) shows everything instead of a 400
        mapParams={(p) => ({
          ...p,
          categoryId: isUuid(String(p.categoryId)) ? p.categoryId : undefined,
          status: (SERVICE_STATUSES as readonly string[]).includes(String(p.status)) ? p.status : undefined,
        })}
        noun={['article', 'articles']}
        searchPlaceholder="Search by title"
        onRowClick={(a) => router.push(`/insights/edit?id=${a.id}`)}
        rowLabel={(a) => `Edit ${a.title}`}
        emptyText={
          categoryId || status
            ? 'No articles match these filters.'
            : 'No articles yet. Press “New article” to add the first one.'
        }
        toolbar={
          <>
            <select
              aria-label="Show articles in"
              value={categoryId}
              onChange={(e) => update({ categoryId: e.target.value, page: undefined })}
              className={`${inputClass} w-full sm:w-56`}
            >
              <option value="">All categories</option>
              {categories.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <select
              aria-label="Show articles that are"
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
            <Button
              variant="primary"
              className="w-full whitespace-nowrap sm:w-auto"
              disabled={!categories.data?.length}
              title={categories.data?.length === 0 ? 'Add a category first' : undefined}
              onClick={() => setCreating(true)}
            >
              <span aria-hidden className="text-lg leading-none">
                +
              </span>
              New article
            </Button>
          </>
        }
        columns={[
          {
            key: 'title',
            label: 'Article',
            render: (a) => (
              <span className="block max-w-md min-w-0">
                <span className="block font-medium break-words text-ink">{a.title}</span>
                <span className="block font-mono text-xs break-all text-ink-faint">/insights/{a.slug}</span>
              </span>
            ),
          },
          {
            key: 'category',
            label: 'Category',
            className: 'hidden md:table-cell',
            render: (a) => <span className="whitespace-nowrap text-ink-soft">{a.category}</span>,
          },
          {
            key: 'status',
            label: 'On the websites',
            render: (a) => (
              <span className="flex flex-col gap-1">
                <span>
                  <Badge tone={a.status === 'published' ? 'green' : 'gray'}>{STATUS_LABEL[a.status]}</Badge>
                </span>
                <SitesLine sites={sites.data} ids={a.siteIds} />
              </span>
            ),
          },
          {
            key: 'publishedAt',
            label: 'Publish date',
            className: 'hidden lg:table-cell',
            render: (a) => (
              <span className="whitespace-nowrap text-ink-soft">
                {a.publishedAt ? fmtDate(a.publishedAt) : '—'}
              </span>
            ),
          },
          {
            key: 'updatedAt',
            label: 'Last changed',
            className: 'hidden xl:table-cell',
            render: (a) => <span className="whitespace-nowrap text-ink-soft">{fmtDate(a.updatedAt)}</span>,
          },
        ]}
      />

      {creating && (
        <NewInsightModal
          categoryId={categoryId}
          onClose={() => setCreating(false)}
          onCreated={(id) => {
            qc.invalidateQueries({ queryKey: ['list', '/insights'] });
            qc.invalidateQueries({ queryKey: CATEGORIES_KEY });
            router.push(`/insights/edit?id=${id}`);
          }}
        />
      )}
    </div>
  );
}
