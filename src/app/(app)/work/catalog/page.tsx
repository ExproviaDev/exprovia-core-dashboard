'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { move } from '@/app/(app)/mappings/order';
import { LoadError } from '@/components/FormPage';
import { LucideIconPreview } from '@/components/LucideIconField';
import { Button, inputClass, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { useUrlState } from '@/lib/useUrlState';
import { LogoBox } from '../editor/CatalogPicker';
import { CATALOG, catalogByKey, type CatalogRow } from './catalog';
import { CatalogDrawer } from './CatalogDrawer';

/** /work/catalog — technologies, plugins, project sizes and plugin stages, written once for every project */
export default function WorkCatalogPage() {
  const qc = useQueryClient();
  const { sp, update } = useUrlState();
  const kind = catalogByKey(sp.get('tab'));
  const queryKey = ['work-catalog', kind.path];
  const list = useQuery({ queryKey, queryFn: () => api.get<CatalogRow[]>(kind.path) });
  // undefined = closed, null = new, row = edit
  const [editing, setEditing] = useState<CatalogRow | null | undefined>(undefined);
  const [q, setQ] = useState('');

  const reorder = useMutation({
    mutationFn: (ids: string[]) => api.put(`${kind.path}/reorder`, { ids }),
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey });
      const before = qc.getQueryData<CatalogRow[]>(queryKey);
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

  const rows = list.data ?? [];
  const term = q.trim().toLowerCase();
  const shown = term
    ? rows.filter((r) => r.name.toLowerCase().includes(term) || r.slug.includes(term))
    : rows;
  const visual = (r: CatalogRow) =>
    // a size: its step on the meter
    kind.key === 'sizes' ? (
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-sm font-semibold text-accent">
        {rows.indexOf(r) + 1}
      </span>
    ) : kind.key === 'stages' ? (
      <LucideIconPreview name={r.icon} size="sm" />
    ) : (
      <LogoBox item={{ id: r.id, slug: r.slug, name: r.name, logoSrc: r.logoSrc ?? null }} />
    );

  return (
    <div className="space-y-5">
      <header className="space-y-3">
        <Link href="/work" className="inline-flex text-sm font-medium text-ink-soft hover:text-accent">
          ← All Work
        </Link>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Tech, plugins & sizes</h1>
            <p className="max-w-2xl text-ink-soft">
              Written once and picked on each project in the Work editor. A change here shows on every project
              page that uses it.
            </p>
          </div>
          <Button variant="primary" onClick={() => setEditing(null)}>
            <span aria-hidden className="text-lg leading-none">
              +
            </span>
            Add {kind.noun[0]}
          </Button>
        </div>
      </header>

      <nav
        aria-label="Lists"
        className="flex gap-1 overflow-x-auto rounded-2xl border border-line bg-surface p-1"
      >
        {CATALOG.map((k) => (
          <button
            key={k.key}
            type="button"
            aria-current={k.key === kind.key ? 'page' : undefined}
            onClick={() => {
              setQ('');
              update({ tab: k.key === CATALOG[0]!.key ? undefined : k.key });
            }}
            className={`shrink-0 rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none focus-visible:ring-inset ${k.key === kind.key ? 'bg-accent-soft text-accent' : 'text-ink-soft hover:bg-canvas hover:text-ink'}`}
          >
            {k.label}
          </button>
        ))}
      </nav>

      <p className="text-sm text-ink-soft">{kind.intro}</p>

      {!kind.reorder && (
        <input
          type="search"
          aria-label={`Search ${kind.noun[1]}`}
          placeholder={`Search ${kind.noun[1]}…`}
          className={`${inputClass} sm:max-w-sm`}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      )}

      {list.isPending ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : list.isError ? (
        <LoadError
          error={list.error}
          noun={kind.noun[1]}
          backHref="/work"
          backLabel="All Work"
          retrying={list.isFetching}
          onRetry={() => list.refetch()}
        />
      ) : shown.length ? (
        <ul className="divide-y divide-line rounded-3xl border border-line bg-surface shadow-sm">
          {shown.map((r) => {
            const i = rows.indexOf(r);
            const ids = rows.map((x) => x.id);
            return (
              <li key={r.id} className="flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap sm:p-4">
                {visual(r)}
                <div className="min-w-0 flex-1">
                  <p className="font-bold break-words text-ink">{r.name}</p>
                  <p className="text-xs break-words text-ink-faint">
                    <span className="font-mono break-all">{r.slug}</span> · {kind.line(r)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  {kind.reorder && (
                    <>
                      <Button
                        className="px-3"
                        aria-label={`Move ${r.name} up`}
                        disabled={i === 0 || reorder.isPending}
                        onClick={() => reorder.mutate(move(ids, i, i - 1))}
                      >
                        ↑
                      </Button>
                      <Button
                        className="px-3"
                        aria-label={`Move ${r.name} down`}
                        disabled={i === rows.length - 1 || reorder.isPending}
                        onClick={() => reorder.mutate(move(ids, i, i + 1))}
                      >
                        ↓
                      </Button>
                    </>
                  )}
                  <Button onClick={() => setEditing(r)}>Edit</Button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-3xl border border-dashed border-line p-8 text-center text-sm text-ink-faint">
          {term ? `No ${kind.noun[0]} matches “${q.trim()}”.` : `No ${kind.noun[1]} yet.`}
        </p>
      )}

      {editing !== undefined && (
        <CatalogDrawer
          key={`${kind.key}-${editing?.id ?? 'new'}`}
          kind={kind}
          row={editing}
          onClose={() => setEditing(undefined)}
        />
      )}
    </div>
  );
}
