'use client';

import type { ListMeta } from '@/lib/api';
import { useUrlState } from '@/lib/useUrlState';
import { Button, Spinner } from './ui';

/**
 * Where a cursor page is: the number shown ("Page 2 of 7") and the first and last row's place.
 * The URL's ?page= is only for the screen; the cursor says where the page starts, so a page with no
 * Previous is page 1 whatever the URL says.
 */
export function pagePlace(meta: ListMeta | undefined, urlPage: number, rowCount: number) {
  const totalPages = meta ? Math.max(1, Math.ceil(meta.total / meta.limit)) : 1;
  const page = meta?.prevCursor ? Math.min(Math.max(urlPage, 2), Math.max(totalPages, 2)) : 1;
  const first = meta && rowCount ? (page - 1) * meta.limit + 1 : 0;
  return { page, totalPages: Math.max(totalPages, page), first, last: first ? first + rowCount - 1 : 0 };
}

/** "Showing 21–40 of 137 services", then ← Previous · Page 2 of 7 · Next → (only when there is more than one page) */
export function Pager({
  meta,
  urlPage,
  rowCount,
  noun,
  fetching = false,
}: {
  meta: ListMeta;
  urlPage: number;
  rowCount: number;
  noun: [string, string];
  fetching?: boolean;
}) {
  const { update } = useUrlState();
  const { page, totalPages, first, last } = pagePlace(meta, urlPage, rowCount);
  const paged = !!meta.nextCursor || !!meta.prevCursor;
  if (meta.total === 0) return null;
  return (
    <div className="flex flex-col items-center justify-between gap-3 text-sm text-ink-soft sm:flex-row">
      <p aria-live="polite">
        {paged && first ? `Showing ${first}–${last} of ` : ''}
        <b className="text-ink">{meta.total}</b> {meta.total === 1 ? noun[0] : noun[1]}
      </p>
      {paged && (
        <div className="flex items-center gap-2">
          <Button
            disabled={!meta.prevCursor}
            // back to page 1: no cursor, the plain list
            onClick={() =>
              page > 2 && meta.prevCursor
                ? update({ page: page - 1, cursor: meta.prevCursor })
                : update({ page: undefined })
            }
          >
            ← Previous
          </Button>
          <span className="px-1">
            Page {page} of {totalPages}
          </span>
          <Button
            disabled={!meta.nextCursor}
            onClick={() => update({ page: page + 1, cursor: meta.nextCursor ?? undefined })}
          >
            Next →
          </Button>
          {fetching && <Spinner small />}
        </div>
      )}
    </div>
  );
}
