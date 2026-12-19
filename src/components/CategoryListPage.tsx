'use client';

import { useMutation, useQueryClient, type QueryKey, type UseQueryResult } from '@tanstack/react-query';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { move } from '@/app/(app)/mappings/order';
import { LoadError } from '@/components/FormPage';
import { Button, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';

const box = 'rounded-3xl border border-line bg-surface shadow-sm';

/**
 * The categories page of a module (services, solutions, Work, insights), all built the same way:
 * ← back link, title, "Add category", then the categories in order with ↑ ↓ and Edit.
 * Moving one saves the new order at once (PUT <reorderPath> { ids }); Edit and Add open `drawer`.
 */
export function CategoryListPage<T extends { id: string }>({
  backHref,
  backLabel,
  title,
  intro,
  emptyText,
  query,
  queryKey,
  reorderPath,
  name,
  visual,
  details,
  drawer,
  editHref,
  noun = ['category', 'categories'],
}: {
  backHref: string;
  /** "All services" */
  backLabel: string;
  /** "Service categories" */
  title: string;
  intro: ReactNode;
  /** after "No categories yet.": what a category is needed for */
  emptyText: string;
  query: UseQueryResult<T[]>;
  queryKey: QueryKey;
  /** "/service-categories/reorder" */
  reorderPath: string;
  name: (item: T) => string;
  /** a picture, icon or colour on the left */
  visual?: (item: T) => ReactNode;
  /** the lines under the name (status, slug, count, websites) */
  details: (item: T) => ReactNode;
  /** the editor: item = null to add one */
  drawer: (item: T | null, close: () => void) => ReactNode;
  /** a page that edits one (tabs, like the service editor): Edit goes there, the drawer only adds */
  editHref?: (item: T) => string;
  /** what one item is called, when not a category: ['department', 'departments'] */
  noun?: readonly [string, string];
}) {
  const router = useRouter();
  const qc = useQueryClient();
  // undefined = closed, null = new, id = edit
  const [editing, setEditing] = useState<string | null | undefined>(undefined);
  const reorder = useMutation({
    mutationFn: (ids: string[]) => api.put(reorderPath, { ids }),
    onMutate: async (ids) => {
      // move the rows at once; the server answer confirms it
      await qc.cancelQueries({ queryKey });
      const before = qc.getQueryData<T[]>(queryKey);
      if (before)
        qc.setQueryData(
          queryKey,
          ids.map((id) => before.find((x) => x.id === id)!),
        );
      return { before };
    },
    onError: (err, _ids, ctx) => {
      if (ctx?.before) qc.setQueryData(queryKey, ctx.before);
      showApiError(err);
    },
    onSettled: () => qc.invalidateQueries({ queryKey }),
  });
  const rows = query.data ?? [];
  const ids = rows.map((x) => x.id);
  const close = () => setEditing(undefined);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <Link
            href={backHref}
            className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
          >
            ← {backLabel}
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h1>
          <p className="max-w-3xl text-ink-soft">{intro}</p>
        </div>
        <Button variant="primary" className="shrink-0 whitespace-nowrap" onClick={() => setEditing(null)}>
          <span aria-hidden className="text-lg leading-none">
            +
          </span>
          Add {noun[0]}
        </Button>
      </header>

      {query.isPending ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : query.isError ? (
        <LoadError
          error={query.error}
          noun={noun[1]}
          backHref={backHref}
          backLabel={backLabel}
          retrying={query.isFetching}
          onRetry={() => query.refetch()}
        />
      ) : rows.length === 0 ? (
        <div className={`${box} space-y-3 p-8 text-center`}>
          <p className="text-ink-soft">
            No {noun[1]} yet. {emptyText}
          </p>
          <Button variant="primary" onClick={() => setEditing(null)}>
            Add the first {noun[0]}
          </Button>
        </div>
      ) : (
        <ol className="space-y-3">
          {rows.map((x, i) => (
            <li key={x.id} className={`${box} flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5`}>
              <span className="w-12 shrink-0 font-mono text-sm text-ink-faint tabular-nums">
                {String(i + 1).padStart(2, '0')}/{String(rows.length).padStart(2, '0')}
              </span>
              {visual?.(x)}
              <div className="min-w-0 flex-1 space-y-1">{details(x)}</div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  variant="subtle"
                  className="size-10 px-0"
                  aria-label={`Move ${name(x)} up`}
                  title="Move up"
                  disabled={i === 0 || reorder.isPending}
                  onClick={() => reorder.mutate(move(ids, i, i - 1))}
                >
                  ↑
                </Button>
                <Button
                  variant="subtle"
                  className="size-10 px-0"
                  aria-label={`Move ${name(x)} down`}
                  title="Move down"
                  disabled={i === rows.length - 1 || reorder.isPending}
                  onClick={() => reorder.mutate(move(ids, i, i + 1))}
                >
                  ↓
                </Button>
                <Button onClick={() => (editHref ? router.push(editHref(x)) : setEditing(x.id))}>Edit</Button>
              </div>
            </li>
          ))}
        </ol>
      )}

      {editing !== undefined &&
        drawer(editing === null ? null : (rows.find((x) => x.id === editing) ?? null), close)}
    </div>
  );
}

/** "3 services" linking to the module list filtered by this category */
export function CategoryCount({
  count,
  noun,
  href,
}: {
  count: number;
  noun: readonly [string, string];
  href: string;
}) {
  return (
    <Link href={href} className="font-medium text-accent hover:underline">
      {count} {count === 1 ? noun[0] : noun[1]}
    </Link>
  );
}
