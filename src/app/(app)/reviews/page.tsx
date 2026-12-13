'use client';

import { useState } from 'react';
import { DataTable } from '@/components/DataTable';
import { Badge, Button, inputClass } from '@/components/ui';
import { fmtDate } from '@/lib/format';
import { useUrlState } from '@/lib/useUrlState';
import { SERVICE_STATUSES } from '@/schemas/service';
import { STATUS_LABEL } from '../services/types';
import { useSiteOptions } from '../services/websites';
import { SitesLine } from '../solutions/SitesLine';
import { ReviewAvatar, ReviewDrawer } from './ReviewDrawer';
import type { Review } from './types';

/** "★★★★☆" with the number for screen readers */
function Stars({ rating }: { rating: number }) {
  return (
    <span className="whitespace-nowrap text-amber-500" aria-label={`${rating} out of 5 stars`}>
      {'★'.repeat(rating)}
      <span className="text-ink/20">{'★'.repeat(5 - rating)}</span>
    </span>
  );
}

/** /reviews — client reviews: the homepage carousel and /reviews of each website */
export default function ReviewsPage() {
  const { sp, update } = useUrlState();
  const sites = useSiteOptions();
  // undefined = closed, null = new, id = edit
  const [editing, setEditing] = useState<string | null | undefined>(undefined);
  const status = sp.get('status') ?? '';

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Reviews</h1>
        <p className="max-w-2xl text-ink-soft">
          Client reviews for the homepage carousel and /reviews. Each website shows its own live reviews, and
          its average rating and count are worked out from them. Click one to change it.
        </p>
      </header>

      <DataTable<Review>
        path="/reviews"
        filters={['status']}
        // a broken link (?status=x) shows everything instead of a 400
        mapParams={(p) => ({
          ...p,
          status: (SERVICE_STATUSES as readonly string[]).includes(String(p.status)) ? p.status : undefined,
        })}
        noun={['review', 'reviews']}
        searchPlaceholder="Search by name, review or project"
        onRowClick={(r) => setEditing(r.id)}
        rowLabel={(r) => `Edit the review by ${r.name}`}
        emptyText={
          status
            ? 'No reviews match this filter.'
            : 'No reviews yet. Press “Add review” to add the first one.'
        }
        toolbar={
          <>
            <select
              aria-label="Show reviews that are"
              value={(SERVICE_STATUSES as readonly string[]).includes(status) ? status : ''}
              onChange={(e) => update({ status: e.target.value, page: undefined })}
              className={`${inputClass} w-full sm:w-40`}
            >
              <option value="">Live and draft</option>
              {SERVICE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
            <Button
              variant="primary"
              className="w-full whitespace-nowrap sm:w-auto"
              onClick={() => setEditing(null)}
            >
              <span aria-hidden className="text-lg leading-none">
                +
              </span>
              Add review
            </Button>
          </>
        }
        columns={[
          {
            key: 'name',
            label: 'Review',
            render: (r) => (
              <span className="flex max-w-md min-w-0 items-start gap-3">
                <ReviewAvatar name={r.name} avatarUrl={r.avatarUrl} color={r.color} size="sm" />
                <span className="min-w-0">
                  <span className="block font-medium break-words text-ink">{r.name}</span>
                  {r.project && <span className="block text-xs text-ink-faint">{r.project}</span>}
                  {/* at most 3 lines, then "…"; the whole review opens in the drawer (click the row) */}
                  <span title={r.quote} className="line-clamp-3 text-xs break-words text-ink-soft">
                    {r.quote}
                  </span>
                </span>
              </span>
            ),
          },
          {
            key: 'rating',
            label: 'Rating',
            className: 'hidden sm:table-cell',
            render: (r) => <Stars rating={r.rating} />,
          },
          {
            key: 'status',
            label: 'On the websites',
            render: (r) => (
              <span className="flex flex-col gap-1">
                <span>
                  <Badge tone={r.status === 'published' ? 'green' : 'gray'}>{STATUS_LABEL[r.status]}</Badge>
                </span>
                <SitesLine sites={sites.data} ids={r.siteIds} />
              </span>
            ),
          },
          {
            key: 'updatedAt',
            label: 'Last changed',
            className: 'hidden lg:table-cell',
            render: (r) => <span className="whitespace-nowrap text-ink-soft">{fmtDate(r.updatedAt)}</span>,
          },
        ]}
      />

      {editing !== undefined && <ReviewDrawer id={editing} onClose={() => setEditing(undefined)} />}
    </div>
  );
}
