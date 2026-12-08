'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { LoadError } from '@/components/FormPage';
import { Button, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { move } from '../../mappings/order';
import { CATEGORIES_KEY, useCategories, type CategoryRow } from '../types';
import { CategoryDrawer } from './CategoryDrawer';

const box = 'rounded-3xl border border-line bg-surface shadow-sm';

/** /insights/categories — the topics of the blog (global: every website has the same list) */
export default function InsightCategoriesPage() {
  const qc = useQueryClient();
  const list = useCategories();
  // undefined = closed, null = new, id = edit
  const [editing, setEditing] = useState<string | null | undefined>(undefined);

  const reorder = useMutation({
    mutationFn: (ids: string[]) => api.put('/insight-categories/reorder', { ids }),
    onMutate: async (ids) => {
      // move the rows at once; the server answer confirms it
      await qc.cancelQueries({ queryKey: CATEGORIES_KEY });
      const before = qc.getQueryData<CategoryRow[]>(CATEGORIES_KEY);
      if (before)
        qc.setQueryData(
          CATEGORIES_KEY,
          ids.map((id) => before.find((c) => c.id === id)!),
        );
      return { before };
    },
    onError: (err, _ids, ctx) => {
      if (ctx?.before) qc.setQueryData(CATEGORIES_KEY, ctx.before);
      showApiError(err);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  });
  const ids = (list.data ?? []).map((c) => c.id);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <Link
            href="/insights"
            className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
          >
            ← All articles
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Insight categories</h1>
          <p className="max-w-3xl text-ink-soft">
            The topic filters on /insights and the small label on each card. Every website has the same list,
            in this order; a website hides a category it has no article in.
          </p>
        </div>
        <Button variant="primary" className="shrink-0 whitespace-nowrap" onClick={() => setEditing(null)}>
          <span aria-hidden className="text-lg leading-none">
            +
          </span>
          Add category
        </Button>
      </header>

      {list.isPending ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : list.isError ? (
        <LoadError
          error={list.error}
          noun="categories"
          backHref="/insights"
          backLabel="All articles"
          retrying={list.isFetching}
          onRetry={() => list.refetch()}
        />
      ) : list.data.length === 0 ? (
        <div className={`${box} space-y-3 p-8 text-center`}>
          <p className="text-ink-soft">No categories yet. An article needs a category first.</p>
          <Button variant="primary" onClick={() => setEditing(null)}>
            Add the first category
          </Button>
        </div>
      ) : (
        <ol className="space-y-3">
          {list.data.map((c, i) => (
            <li key={c.id} className={`${box} flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5`}>
              <span className="w-12 shrink-0 font-mono text-sm text-ink-faint tabular-nums">
                {String(i + 1).padStart(2, '0')}/{String(list.data.length).padStart(2, '0')}
              </span>
              <span
                aria-hidden
                className="size-9 shrink-0 rounded-xl border border-line"
                style={{ background: c.color ?? '#5B3DF5' }}
              />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-bold break-words text-ink">{c.label}</span>
                  <span className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-soft">
                    {c.tag}
                  </span>
                </p>
                <p className="text-xs text-ink-faint">
                  <span className="font-mono break-all">{c.slug}</span> ·{' '}
                  <Link
                    href={`/insights?categoryId=${c.id}`}
                    className="font-medium text-accent hover:underline"
                  >
                    {c.articleCount} {c.articleCount === 1 ? 'article' : 'articles'}
                  </Link>
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  variant="subtle"
                  className="size-10 px-0"
                  aria-label={`Move ${c.label} up`}
                  title="Move up"
                  disabled={i === 0 || reorder.isPending}
                  onClick={() => reorder.mutate(move(ids, i, i - 1))}
                >
                  ↑
                </Button>
                <Button
                  variant="subtle"
                  className="size-10 px-0"
                  aria-label={`Move ${c.label} down`}
                  title="Move down"
                  disabled={i === list.data.length - 1 || reorder.isPending}
                  onClick={() => reorder.mutate(move(ids, i, i + 1))}
                >
                  ↓
                </Button>
                <Button onClick={() => setEditing(c.id)}>Edit</Button>
              </div>
            </li>
          ))}
        </ol>
      )}

      {editing !== undefined && (
        <CategoryDrawer
          category={list.data?.find((c) => c.id === editing) ?? null}
          onClose={() => setEditing(undefined)}
        />
      )}
    </div>
  );
}
