'use client';

import { useQuery } from '@tanstack/react-query';
import { CategoryCount, CategoryListPage } from '@/components/CategoryListPage';
import { api } from '@/lib/api';
import type { WorkCategory } from '../types';
import { WorkCategoryDrawer } from './WorkCategoryDrawer';

const KEY = ['work-categories'] as const;

/** /work/categories — the industries: the filters on /work, in this order */
export default function WorkCategoriesPage() {
  return (
    <CategoryListPage
      backHref="/work"
      backLabel="All Work"
      title="Industries"
      intro="The industry filters on /work, in this order, each with how many projects it has. A project can be in more than one."
      emptyText="A project needs an industry to be published."
      query={useQuery({ queryKey: KEY, queryFn: () => api.get<WorkCategory[]>('/work-categories') })}
      queryKey={KEY}
      reorderPath="/work-categories/reorder"
      name={(c) => c.name}
      visual={(c) => (
        <span
          aria-hidden
          className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-accent/10 font-bold text-accent"
        >
          {c.name.slice(0, 1).toUpperCase()}
        </span>
      )}
      details={(c) => (
        <>
          <p className="font-bold break-words text-ink">{c.name}</p>
          <p className="text-xs text-ink-faint">
            <span className="font-mono break-all">{c.slug}</span>
            {c.workCount !== undefined && (
              <>
                {' · '}
                <CategoryCount
                  count={c.workCount}
                  noun={['project', 'projects']}
                  href={`/work?categoryId=${c.id}`}
                />
              </>
            )}
          </p>
        </>
      )}
      drawer={(c, close) => <WorkCategoryDrawer category={c} onClose={close} />}
    />
  );
}
