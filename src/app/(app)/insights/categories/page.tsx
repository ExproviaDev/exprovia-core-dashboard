'use client';

import { CategoryCount, CategoryListPage } from '@/components/CategoryListPage';
import { CATEGORIES_KEY, useCategories } from '../types';
import { CategoryDrawer } from './CategoryDrawer';

/** /insights/categories — the topics of the blog (global: every website has the same list) */
export default function InsightCategoriesPage() {
  return (
    <CategoryListPage
      backHref="/insights"
      backLabel="All articles"
      title="Insight categories"
      intro="The topic filters on /insights and the small label on each card. Every website has the same list, in this order; a website hides a category it has no article in."
      emptyText="An article needs a category first."
      query={useCategories()}
      queryKey={CATEGORIES_KEY}
      reorderPath="/insight-categories/reorder"
      name={(c) => c.label}
      visual={(c) => (
        <span
          aria-hidden
          className="size-9 shrink-0 rounded-xl border border-line"
          style={{ background: c.color ?? '#5B3DF5' }}
        />
      )}
      details={(c) => (
        <>
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-bold break-words text-ink">{c.label}</span>
            <span className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-soft">{c.tag}</span>
          </p>
          <p className="text-xs text-ink-faint">
            <span className="font-mono break-all">{c.slug}</span> ·{' '}
            <CategoryCount
              count={c.articleCount}
              noun={['article', 'articles']}
              href={`/insights?categoryId=${c.id}`}
            />
          </p>
        </>
      )}
      drawer={(c, close) => <CategoryDrawer category={c} onClose={close} />}
    />
  );
}
