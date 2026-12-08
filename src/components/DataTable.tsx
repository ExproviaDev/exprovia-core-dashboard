'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { api } from '@/lib/api';
import { readParams, toQuery, type Params } from '@/lib/listParams';
import { useUrlState } from '@/lib/useUrlState';
import { Button, inputClass, Spinner } from './ui';

export type Column<T> = {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (row: T) => ReactNode;
  className?: string; // e.g. 'hidden md:table-cell' or 'text-right'
};

type Props<T> = {
  path: string; // '/users' → queryKey ['list', '/users', …]; invalidate this after a save
  columns: Column<T>[];
  filters?: string[]; // URL keys sent as-is, e.g. ['serviceId']
  search?: boolean; // false = no search box (endpoint has no q)
  searchPlaceholder?: string;
  onRowClick?: (row: T) => void;
  rowLabel?: (row: T) => string; // what a screen reader says for a clickable row
  toolbar?: ReactNode; // "New" button, filter selects …
  mapParams?: (p: Params) => Record<string, unknown>; // ADM-10: change URL values before the API call
  enabled?: boolean; // false = no request (e.g. a filter is invalid)
  noun?: [string, string]; // ['user', 'users'] for "3 users"
  emptyText?: ReactNode;
  /** Checkboxes in front of the rows. The ids stay picked across pages. */
  selection?: {
    selected: ReadonlySet<string>;
    onChange: (next: Set<string>) => void;
    rowName: (row: T) => string; // "Pick Mina Rahman"
  };
};

const SEARCH_ICON = 'M21 21l-4.3-4.3M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z';

export function DataTable<T extends { id: string }>({
  path,
  columns,
  filters = [],
  search = true,
  searchPlaceholder = 'Search…',
  onRowClick,
  rowLabel,
  toolbar,
  mapParams,
  enabled = true,
  noun = ['item', 'items'],
  emptyText = 'Nothing here yet.',
  selection,
}: Props<T>) {
  const { sp, update } = useUrlState();
  const params: Params = readParams(sp, filters);
  const sortable = columns.filter((c) => c.sortable).map((c) => c.key);
  if (params.sortBy && !sortable.includes(params.sortBy)) params.sortBy = undefined; // whitelist, like the backend
  if (!search) params.q = undefined;

  // Search box: the URL changes 300 ms after typing stops (2+ letters, like the backend)
  const [text, setText] = useState(params.q ?? '');
  const [shownQ, setShownQ] = useState(params.q);
  if (params.q !== shownQ) {
    // URL changed from outside (Back button, link) → show it in the box
    setShownQ(params.q);
    if ((text.trim() || undefined) !== params.q) setText(params.q ?? '');
  }
  useEffect(() => {
    const t = setTimeout(() => {
      const q = text.trim().length >= 2 ? text.trim() : undefined;
      if (q !== params.q) update({ q, page: undefined }, 'replace'); // new search → page 1
    }, 300);
    return () => clearTimeout(t);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = useQuery({
    queryKey: ['list', path, params],
    queryFn: () => api.list<T>(path + toQuery(mapParams ? mapParams(params) : params)),
    enabled,
    placeholderData: keepPreviousData,
  });

  function sortBy(key: string) {
    const order = params.sortBy === key && params.sortOrder === 'desc' ? 'asc' : 'desc';
    update({ sortBy: key, sortOrder: order, page: undefined });
  }

  const meta = list.data?.meta;
  const rows = list.data?.data ?? [];
  const first = meta && meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const last = meta ? Math.min(meta.page * meta.limit, meta.total) : 0;

  // the header box picks or drops every row on this page
  const pageIds = rows.map((r) => r.id);
  const pickedHere = selection ? pageIds.filter((id) => selection.selected.has(id)).length : 0;
  const allHere = pageIds.length > 0 && pickedHere === pageIds.length;
  function toggleAll() {
    if (!selection) return;
    const next = new Set(selection.selected);
    for (const id of pageIds) {
      if (allHere) next.delete(id);
      else next.add(id);
    }
    selection.onChange(next);
  }
  function toggle(id: string) {
    if (!selection) return;
    const next = new Set(selection.selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    selection.onChange(next);
  }
  const box = 'size-4 cursor-pointer accent-[var(--color-accent)]';

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        {search ? (
          <div className="relative w-full sm:max-w-xs xl:min-w-0 xl:flex-1">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-faint">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                className="size-4"
                aria-hidden
              >
                <path d={SEARCH_ICON} />
              </svg>
            </span>
            <input
              type="search"
              aria-label="Search"
              placeholder={searchPlaceholder}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className={`${inputClass} pl-9`}
            />
          </div>
        ) : (
          <span />
        )}
        {/* wide screens: one row, the search box gives way; narrower: search above the filters */}
        <div className="flex flex-wrap gap-2 xl:shrink-0 xl:flex-nowrap">{toolbar}</div>
      </div>

      {/* A wide table scrolls sideways inside this box only, never the whole page */}
      <div className="relative overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
        {list.isFetching && !list.isPending && (
          <div className="absolute inset-x-0 top-0 h-0.5 animate-pulse bg-accent" aria-hidden />
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-160 text-left text-sm">
            <thead className="border-b border-line bg-canvas/60 text-xs tracking-wide text-ink-soft uppercase">
              <tr>
                {selection && (
                  <th scope="col" className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Pick every row on this page"
                      checked={allHere}
                      ref={(el) => {
                        if (el) el.indeterminate = pickedHere > 0 && !allHere;
                      }}
                      onChange={toggleAll}
                      disabled={!pageIds.length}
                      className={box}
                    />
                  </th>
                )}
                {columns.map((c) => {
                  const active = params.sortBy === c.key;
                  return (
                    <th
                      key={c.key}
                      scope="col"
                      aria-sort={
                        active ? (params.sortOrder === 'asc' ? 'ascending' : 'descending') : undefined
                      }
                      className={`px-4 py-3 font-semibold whitespace-nowrap ${c.className ?? ''}`}
                    >
                      {c.sortable ? (
                        <button
                          type="button"
                          onClick={() => sortBy(c.key)}
                          className={`group inline-flex items-center gap-1 rounded-md uppercase transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${active ? 'text-accent' : ''}`}
                        >
                          {c.label}
                          <SortArrow state={active ? params.sortOrder : undefined} />
                        </button>
                      ) : (
                        c.label
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.isPending &&
                enabled &&
                Array.from({ length: 4 }, (_, i) => (
                  <tr key={i} aria-hidden>
                    {selection && <td className="px-4 py-4" />}
                    {columns.map((c) => (
                      <td key={c.key} className={`px-4 py-4 ${c.className ?? ''}`}>
                        <span className="block h-3 w-3/4 animate-pulse rounded-md bg-ink/10" />
                      </td>
                    ))}
                  </tr>
                ))}
              {rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick?.(row)}
                  onKeyDown={(e) => {
                    // only the row itself: Space on a checkbox inside it must not open the row
                    if (e.target !== e.currentTarget) return;
                    if (onRowClick && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      onRowClick(row);
                    }
                  }}
                  tabIndex={onRowClick ? 0 : undefined}
                  role={onRowClick ? 'button' : undefined}
                  aria-label={onRowClick && rowLabel ? rowLabel(row) : undefined}
                  className={`transition-colors ${onRowClick ? 'cursor-pointer hover:bg-accent-soft/50 focus-visible:bg-accent-soft/50 focus-visible:outline-none' : ''}`}
                >
                  {selection && (
                    // a click here picks the row, it does not open it
                    <td className="w-10 px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={selection.rowName(row)}
                        checked={selection.selected.has(row.id)}
                        onChange={() => toggle(row.id)}
                        className={box}
                      />
                    </td>
                  )}
                  {columns.map((c) => (
                    <td key={c.key} className={`px-4 py-3 text-ink ${c.className ?? ''}`}>
                      {c.render ? c.render(row) : String((row as Record<string, unknown>)[c.key] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {list.isError && (
          <div role="alert" className="flex flex-col items-center gap-3 px-4 py-10 text-center">
            <p className="font-semibold text-ink">Could not load the list</p>
            <p className="text-sm text-ink-soft">{list.error.message}</p>
            <Button loading={list.isFetching} onClick={() => list.refetch()}>
              Try again
            </Button>
          </div>
        )}
        {list.isSuccess && rows.length === 0 && (
          <div className="px-4 py-12 text-center text-sm text-ink-soft">
            {params.q ? (
              <>
                No results for <b className="text-ink">“{params.q}”</b>. Try another word.
              </>
            ) : (
              emptyText
            )}
          </div>
        )}
      </div>

      {meta && meta.total > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 text-sm text-ink-soft sm:flex-row">
          <p aria-live="polite">
            {meta.totalPages > 1 ? `Showing ${first}–${last} of ` : ''}
            <b className="text-ink">{meta.total}</b> {meta.total === 1 ? noun[0] : noun[1]}
          </p>
          {meta.totalPages > 1 && (
            <div className="flex items-center gap-2">
              <Button disabled={params.page <= 1} onClick={() => update({ page: params.page - 1 })}>
                ← Previous
              </Button>
              <span className="px-1">
                Page {params.page} of {meta.totalPages}
              </span>
              <Button
                disabled={params.page >= meta.totalPages}
                onClick={() => update({ page: params.page + 1 })}
              >
                Next →
              </Button>
              {list.isFetching && <Spinner small />}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SortArrow({ state }: { state?: 'asc' | 'desc' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`size-3.5 transition ${state ? '' : 'opacity-0 group-hover:opacity-50'} ${state === 'asc' ? 'rotate-180' : ''}`}
      aria-hidden
    >
      <path d="M12 5v14M6 13l6 6 6-6" />
    </svg>
  );
}
