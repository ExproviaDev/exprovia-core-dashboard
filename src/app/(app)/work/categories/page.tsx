'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { LoadError } from '@/components/FormPage';
import { Button, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { move } from '../../mappings/order';
import type { WorkCategory } from '../types';
import { WorkCategoryDrawer } from './WorkCategoryDrawer';

const KEY = ['work-categories'] as const;
const box = 'rounded-3xl border border-line bg-surface shadow-sm';

export default function WorkCategoriesPage() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: KEY, queryFn: () => api.get<WorkCategory[]>('/work-categories') });
  const [editing, setEditing] = useState<string | null | undefined>(undefined);
  const reorder = useMutation({
    mutationFn: (ids: string[]) => api.put('/work-categories/reorder', { ids }),
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: KEY });
      const before = qc.getQueryData<WorkCategory[]>(KEY);
      if (before)
        qc.setQueryData(
          KEY,
          ids.map((id) => before.find((category) => category.id === id)!),
        );
      return { before };
    },
    onError: (error, _ids, context) => {
      if (context?.before) qc.setQueryData(KEY, context.before);
      showApiError(error);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
  const ids = (list.data ?? []).map((category) => category.id);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <Link
            href="/work"
            className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
          >
            ← All Work
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Work categories</h1>
          <p className="max-w-3xl text-ink-soft">
            Categories are shared by Work items. Tags are added separately to each Work item.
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
          backHref="/work"
          backLabel="All Work"
          retrying={list.isFetching}
          onRetry={() => list.refetch()}
        />
      ) : list.data.length === 0 ? (
        <div className={`${box} space-y-3 p-8 text-center`}>
          <p className="text-ink-soft">
            No categories yet. Add one before assigning categories to Work items.
          </p>
          <Button variant="primary" onClick={() => setEditing(null)}>
            Add the first category
          </Button>
        </div>
      ) : (
        <ol className="space-y-3">
          {list.data.map((category, index) => (
            <li
              key={category.id}
              className={`${box} flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5`}
            >
              <span className="w-12 shrink-0 font-mono text-sm text-ink-faint tabular-nums">
                {String(index + 1).padStart(2, '0')}/{String(list.data.length).padStart(2, '0')}
              </span>
              <span
                aria-hidden
                className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-accent/10 font-bold text-accent"
              >
                {category.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-bold break-words text-ink">{category.name}</p>
                <p className="font-mono text-xs break-all text-ink-faint">{category.slug}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  variant="subtle"
                  className="size-10 px-0"
                  aria-label={`Move ${category.name} up`}
                  title="Move up"
                  disabled={index === 0 || reorder.isPending}
                  onClick={() => reorder.mutate(move(ids, index, index - 1))}
                >
                  ↑
                </Button>
                <Button
                  variant="subtle"
                  className="size-10 px-0"
                  aria-label={`Move ${category.name} down`}
                  title="Move down"
                  disabled={index === list.data.length - 1 || reorder.isPending}
                  onClick={() => reorder.mutate(move(ids, index, index + 1))}
                >
                  ↓
                </Button>
                <Button onClick={() => setEditing(category.id)}>Edit</Button>
              </div>
            </li>
          ))}
        </ol>
      )}
      {editing !== undefined && (
        <WorkCategoryDrawer
          category={list.data?.find((category) => category.id === editing) ?? null}
          onClose={() => setEditing(undefined)}
        />
      )}
    </div>
  );
}
