'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { LoadError } from '@/components/FormPage';
import { Badge, Button, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { CATEGORIES_KEY, STATUS_LABEL, useCategories, type CategoryRow } from '../types';
import { siteNames, useSiteOptions } from '../websites';
import { CategoryDrawer } from './CategoryDrawer';

const box = 'rounded-3xl border border-line bg-surface shadow-sm';

export default function CategoriesPage() {
  const qc = useQueryClient();
  const list = useCategories();
  const sites = useSiteOptions();
  // undefined = closed, null = new, id = edit
  const [editing, setEditing] = useState<string | null | undefined>(undefined);

  const reorder = useMutation({
    mutationFn: (ids: string[]) => api.put('/service-categories/reorder', { ids }),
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
  const move = (i: number, to: number) => {
    const ids = (list.data ?? []).map((c) => c.id);
    const [id] = ids.splice(i, 1);
    ids.splice(to, 0, id!);
    reorder.mutate(ids);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <Link
            href="/services"
            className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
          >
            ← All services
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Main services</h1>
          <p className="max-w-3xl text-ink-soft">
            The big blocks on /services and in the mega menu (01/06 …). Each holds its service cards. A
            website shows the ones it is on; the featured ones (Mappings → Main services) are its home page
            cards. Moving one here sets this order on every website.
          </p>
        </div>
        <Button variant="primary" className="shrink-0 whitespace-nowrap" onClick={() => setEditing(null)}>
          <span aria-hidden className="text-lg leading-none">
            +
          </span>
          New main service
        </Button>
      </header>

      {list.isPending ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : list.isError ? (
        <LoadError
          error={list.error}
          noun="main services"
          backHref="/services"
          backLabel="All services"
          retrying={list.isFetching}
          onRetry={() => list.refetch()}
        />
      ) : (
        <ol className="space-y-3">
          {list.data.map((c, i) => (
            <li key={c.id} className={`${box} flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5`}>
              <span className="w-12 shrink-0 font-mono text-sm text-ink-faint tabular-nums">
                {String(i + 1).padStart(2, '0')}/{String(list.data.length).padStart(2, '0')}
              </span>
              {c.imageUrl ? (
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
              )}
              <div className="min-w-0 flex-1 space-y-1">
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
                  <Link
                    href={`/services?categoryId=${c.id}`}
                    className="font-medium text-accent hover:underline"
                  >
                    {c.serviceCount} {c.serviceCount === 1 ? 'service' : 'services'}
                  </Link>
                </p>
                <p className="text-xs text-ink-soft">
                  {!!sites.data?.length && sites.data.every((s) => c.siteIds.includes(s.id)) ? (
                    'On every website'
                  ) : c.siteIds.length === 0 ? (
                    <span className="font-semibold text-warning">On no website</span>
                  ) : (
                    <>
                      <span className="font-semibold text-warning">Only on:</span>{' '}
                      {siteNames(sites.data, c.siteIds).join(', ') || `${c.siteIds.length} websites`}
                    </>
                  )}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  variant="subtle"
                  className="size-10 px-0"
                  aria-label={`Move ${c.name} up`}
                  title="Move up"
                  disabled={i === 0 || reorder.isPending}
                  onClick={() => move(i, i - 1)}
                >
                  ↑
                </Button>
                <Button
                  variant="subtle"
                  className="size-10 px-0"
                  aria-label={`Move ${c.name} down`}
                  title="Move down"
                  disabled={i === list.data.length - 1 || reorder.isPending}
                  onClick={() => move(i, i + 1)}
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
          id={editing}
          serviceCount={list.data?.find((c) => c.id === editing)?.serviceCount ?? 0}
          onClose={() => setEditing(undefined)}
        />
      )}
    </div>
  );
}
