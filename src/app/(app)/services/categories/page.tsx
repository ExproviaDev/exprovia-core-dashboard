'use client';

import Link from 'next/link';
import { CategoryCount, CategoryListPage } from '@/components/CategoryListPage';
import { Badge } from '@/components/ui';
import { CATEGORIES_KEY, STATUS_LABEL, useCategories } from '../types';
import { useSiteOptions } from '../websites';
import { SitesLine } from '../../solutions/SitesLine';
import { CategoryDrawer } from './CategoryDrawer';

/** /services/categories — the service categories: blocks on /services, mega menu columns, home cards */
export default function CategoriesPage() {
  const sites = useSiteOptions();
  return (
    <CategoryListPage
      backHref="/services"
      backLabel="All services"
      title="Service categories"
      intro="The service categories: the big blocks on /services and in the mega menu (01/06 …). Each holds its service cards. A website shows the ones it is on; the featured ones (Mappings → Service categories) are its home page cards. Moving one here sets this order on every website."
      emptyText="A service needs a category first."
      query={useCategories()}
      queryKey={CATEGORIES_KEY}
      reorderPath="/service-categories/reorder"
      name={(c) => c.name}
      visual={(c) =>
        c.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={c.imageUrl}
            alt=""
            className="size-14 shrink-0 rounded-xl border border-line object-cover"
          />
        ) : (
          <span
            title="No picture yet: open Edit to add the link"
            className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-dashed border-warning/50 text-xs text-warning"
          >
            No picture
          </span>
        )
      }
      details={(c) => (
        <>
          <p className="flex flex-wrap items-center gap-2">
            <span
              aria-hidden
              title={c.color}
              className="size-3 shrink-0 rounded-full ring-1 ring-ink/10"
              style={{ backgroundColor: c.color }}
            />
            <span className="font-bold text-ink">{c.name}</span>
            <Badge tone={c.status === 'published' ? 'green' : 'gray'}>{STATUS_LABEL[c.status]}</Badge>
          </p>
          <p className="text-sm text-ink-soft">{c.tagline}</p>
          <p className="text-xs text-ink-faint">
            <span className="font-mono">/services#{c.slug}</span> ·{' '}
            <CategoryCount
              count={c.serviceCount}
              noun={['service', 'services']}
              href={`/services?categoryId=${c.id}`}
            />
          </p>
          <p>
            <SitesLine sites={sites.data} ids={c.siteIds} />
          </p>
          <p className="text-xs text-ink-faint">
            <Link
              href={`/services/categories/overview?id=${c.id}`}
              className="font-semibold text-accent hover:underline"
            >
              {c.overviewTitle ? 'Edit page Overview' : 'Add page Overview'} →
            </Link>{' '}
            {c.overviewTitle ? (
              <span className="break-words">· {c.overviewTitle}</span>
            ) : (
              <span>· its page shows none yet</span>
            )}
          </p>
        </>
      )}
      drawer={(c, close) => (
        <CategoryDrawer id={c?.id ?? null} serviceCount={c?.serviceCount ?? 0} onClose={close} />
      )}
    />
  );
}
