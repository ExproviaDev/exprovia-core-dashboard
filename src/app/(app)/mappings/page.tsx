'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import type { SiteOption } from '@/app/(app)/sites/types';
import { Pager, pagePlace } from '@/components/Pager';
import { Badge, Button, ConfirmButton, inputClass, Spinner, Switch } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { readParams } from '@/lib/listParams';
import { useUrlState } from '@/lib/useUrlState';
import { CATEGORIES_KEY } from '../services/types';
import { AttachModal } from './AttachModal';
import {
  ENTITY_TYPES,
  featuredLabel,
  hasFeatured,
  featuredLimit,
  hasHomeSwitch,
  HOME_LIMIT,
  isMainService,
  limitToast,
  notLiveToast,
  NOUN,
  offlineLabel,
  readType,
  TYPE_LABEL,
} from './order';

type Mapping = {
  id: string;
  siteId: string;
  entityType: string;
  entityId: string;
  displayOrder: number;
  isFeatured: boolean;
  /** insights only: on this website's home page */
  isOnHome: boolean;
  /** status: draft / published / archived (null: the item was deleted) */
  entity: { title: string; slug: string; status: string | null } | null;
};

const box = 'rounded-3xl border border-line bg-surface shadow-sm';
const SAVED = 'Saved — the website is refreshing.';

export default function MappingsPage() {
  const qc = useQueryClient();
  const { sp, update } = useUrlState();
  const [attachOpen, setAttachOpen] = useState(false);

  const sites = useQuery({
    queryKey: ['site-options'],
    queryFn: () => api.get<SiteOption[]>('/site-options'),
  });
  // ?siteId= keeps the choice on reload and Back; no (or an unknown) id = the first website
  const site = sites.data?.find((s) => s.id === sp.get('siteId')) ?? sites.data?.[0];
  const siteId = site?.id;
  const type = readType(sp.get('entityType'));
  const main = isMainService(type);
  // 20 a page: ?cursor= says where the page starts, ?page= is only the number shown
  const { cursor, page: urlPage, limit: pageSize } = readParams(sp);
  const base = ['mappings', siteId, type];

  const mappings = useQuery({
    queryKey: [...base, cursor ?? null, pageSize],
    queryFn: () =>
      api.list<Mapping>(
        `/mappings?siteId=${siteId}&entityType=${type}&limit=${pageSize}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`,
      ),
    enabled: !!siteId,
    // the old page stays on screen while the next one loads, but never another website's or type's
    placeholderData: (prev, prevQuery) =>
      prevQuery?.queryKey[1] === siteId && prevQuery?.queryKey[2] === type ? prev : undefined,
  });
  const rows = mappings.data?.data ?? [];
  const meta = mappings.data?.meta;
  const place = pagePlace(meta, urlPage, rows.length);
  // a cursor the backend does not take (an old link): start over at page 1
  const badCursor =
    mappings.error instanceof ApiError && mappings.error.details.some((d) => d.path === 'cursor') && !!cursor;
  useEffect(() => {
    if (badCursor) update({ page: undefined }, 'replace');
  }, [badCursor]); // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = (message = SAVED) => {
    qc.invalidateQueries({ queryKey: base });
    // the Service categories page lists each one's websites
    if (main) qc.invalidateQueries({ queryKey: CATEGORIES_KEY });
    toast({ tone: 'green', message });
  };

  // ↑ / ↓ on the server: it swaps the item with the one before or after it, also across a page break
  const moveItem = useMutation({
    mutationFn: ({ m, direction }: { m: Mapping; direction: 'up' | 'down' }) =>
      api.post<{ moved: boolean }>(`/mappings/${m.id}/move`, { direction }),
    onSuccess: () => refresh(),
    onError: (err) => {
      qc.invalidateQueries({ queryKey: base });
      showApiError(err);
    },
  });

  /** A draft or archived item cannot be switched on: the reason, instead of a greyed-out switch */
  const notLive = (which: 'featured' | 'home') => toast({ tone: 'red', ...notLiveToast(type, which) });
  const offline = (m: Mapping) => offlineLabel(m.entity?.status) !== null;
  /** The website already has as many as it may (reviews: 6 on the home page; insights: 1 pick, 6 on home) */
  const full = (which: 'featured' | 'home') => toast({ tone: 'red', ...limitToast(type, which) });
  const feature = useMutation({
    mutationFn: (m: Mapping) => api.patch<Mapping>(`/mappings/${m.id}`, { isFeatured: !m.isFeatured }),
    onSuccess: (m) => refresh(m.isFeatured ? 'Featured — the website is refreshing.' : SAVED),
    // the server checks too (someone else may have featured one meanwhile)
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'FEATURED_LIMIT') {
        qc.invalidateQueries({ queryKey: base });
        return full('featured');
      }
      // a draft article: only live articles can be the Editor's pick
      if (err instanceof ApiError && err.details.some((d) => d.path === 'isFeatured'))
        return toast({ tone: 'red', ...notLiveToast(type, 'featured') });
      showApiError(err);
    },
  });
  const toHome = useMutation({
    mutationFn: (m: Mapping) => api.patch<Mapping>(`/mappings/${m.id}`, { isOnHome: !m.isOnHome }),
    onSuccess: (m) => refresh(m.isOnHome ? 'On the home page — the website is refreshing.' : SAVED),
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'HOME_LIMIT') {
        qc.invalidateQueries({ queryKey: base });
        return full('home');
      }
      // a draft: only live articles can be on the home page
      if (err instanceof ApiError && err.details.some((d) => d.path === 'isOnHome'))
        return toast({ tone: 'red', ...notLiveToast(type, 'home') });
      showApiError(err);
    },
  });

  const detach = useMutation({
    mutationFn: (m: Mapping) => api.del(`/mappings/${m.id}`),
    onSuccess: () => refresh('Removed from the website — it is refreshing.'),
    onError: (err) => showApiError(err),
  });

  const noun = TYPE_LABEL[type].toLowerCase();
  // reviews and service categories: at most 6 featured (the home page); insights: 1 Editor's pick and 6 on the home page.
  // When one is full, turning another one on explains why not (a toast), instead of a greyed-out switch.
  const limit = featuredLimit(type);
  // over every page, live ones only (a draft never holds a place): the server counts them
  const featuredCount = meta?.counts?.featured ?? 0;
  const featuredFull = limit !== null && featuredCount >= limit;
  const homeSwitch = hasHomeSwitch(type);
  const homeCount = meta?.counts?.onHome ?? 0;
  const homeFull = homeCount >= HOME_LIMIT;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Mappings</h1>
        <p className="text-ink-soft">
          Choose which services, service categories, case studies, work, solutions, insights and reviews each
          website shows, and in what order.
        </p>
      </header>

      {type === 'SOLUTION_GROUP' && (
        <p className="rounded-2xl border border-line bg-canvas/60 p-4 text-sm text-ink-soft">
          The live groups on this list are this website’s Solutions menu columns and /solutions sections, in
          this order. A group that is not here is left out of the menu; its pages still open by link.{' '}
          <strong className="text-ink">On the home page</strong> shows the group and its pages on the home
          page. Only live groups can be on the home page: taking one offline turns it off by itself.
        </p>
      )}
      {type === 'SOLUTION' && (
        <p className="rounded-2xl border border-line bg-canvas/60 p-4 text-sm text-ink-soft">
          The live solutions on this list have a page on this website.{' '}
          <strong className="text-ink">Most requested</strong> marks the highlighted one on /solutions (the
          first one wins). This order is the order of the solutions inside each category on the website (its
          menu column and its /solutions section). Only live solutions can be Most requested: taking one
          offline turns it off by itself.
        </p>
      )}
      {type === 'SERVICE' && (
        <p className="rounded-2xl border border-line bg-canvas/60 p-4 text-sm text-ink-soft">
          This order is the order of the services inside each service category on the website: the mega menu,
          /services and the category page. A service whose category is not on this website stays hidden.
        </p>
      )}
      {type === 'WORK' && (
        <p className="rounded-2xl border border-line bg-canvas/60 p-4 text-sm text-ink-soft">
          The live work items on this list show on this website’s /work page, in this order.{' '}
          <strong className="text-ink">On the home page</strong>: the projects this website shows on its home
          page, in this order, at most {limit}
          {meta ? ` (${featuredCount} of ${limit} now)` : ''}. Only live projects can be on the home page:
          taking one offline turns it off by itself.
        </p>
      )}
      {type === 'REVIEW' && (
        <p className="rounded-2xl border border-line bg-canvas/60 p-4 text-sm text-ink-soft">
          <strong className="text-ink">On the home page</strong>: the reviews this website shows on its home
          page, at most {limit}
          {meta ? ` (${featuredCount} of ${limit} now)` : ''}. The first of them is also quoted at the top of
          /reviews. Every live review on this list shows on /reviews. Only live reviews can be on the home
          page: taking one offline turns it off by itself.
        </p>
      )}
      {type === 'INSIGHT' && (
        <p className="rounded-2xl border border-line bg-canvas/60 p-4 text-sm text-ink-soft">
          <strong className="text-ink">Editor’s pick</strong>: the big card at the top of /insights, only 1
          {meta ? ` (${featuredCount} of 1 now)` : ''}. <strong className="text-ink">On the home page</strong>
          : the articles this website shows on its home page, in this list’s order, at most {HOME_LIMIT}
          {meta ? ` (${homeCount} of ${HOME_LIMIT} now)` : ''}. Nothing else is added when there are fewer.
          Only live articles can be the pick or on the home page: taking one offline turns both off by itself.
          Every live article on this list shows on /insights.
        </p>
      )}
      {main && (
        <p className="rounded-2xl border border-line bg-canvas/60 p-4 text-sm text-ink-soft">
          <strong className="text-ink">Featured</strong> service categories are the home page cards, at most{' '}
          {limit}
          {meta ? ` (${featuredCount} of ${limit} now)` : ''}. All of them (featured or not) show in the mega
          menu and on their service pages. A service category that is not on this list is hidden here with its
          services (403). Only live service categories can be featured: taking one offline turns it off by
          itself.
        </p>
      )}

      {/* the website and Add on one line; the content types below, wrapping instead of running off the side */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <select
            aria-label="Website"
            value={siteId ?? ''}
            disabled={!sites.data?.length}
            onChange={(e) => update({ siteId: e.target.value, page: undefined })}
            className={`${inputClass} w-full sm:max-w-xs`}
          >
            {sites.isPending && <option value="">Loading websites…</option>}
            {sites.data?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.isActive ? '' : ' (turned off)'}
              </option>
            ))}
          </select>
          <Button
            variant="primary"
            className="shrink-0 whitespace-nowrap"
            disabled={!siteId || !mappings.data}
            onClick={() => setAttachOpen(true)}
          >
            Add {noun}
          </Button>
        </div>
        <div
          role="group"
          aria-label="Content type"
          className="grid grid-cols-2 gap-1 rounded-2xl border border-line p-1 sm:flex sm:flex-wrap"
        >
          {ENTITY_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={t === type}
              onClick={() => update({ entityType: t === 'SERVICE' ? undefined : t, page: undefined })}
              className={`flex-1 rounded-xl px-3 py-1.5 text-sm font-medium whitespace-nowrap transition ${
                t === type ? 'bg-ink text-surface' : 'text-ink-soft hover:text-ink'
              }`}
            >
              {TYPE_LABEL[t]}
            </button>
          ))}
        </div>
      </div>

      <div className={box}>
        {sites.isError || mappings.isError ? (
          <div role="alert" className="space-y-3 p-8 text-center">
            <p className="text-ink">Could not load the list.</p>
            <Button onClick={() => (sites.isError ? sites.refetch() : mappings.refetch())}>Try again</Button>
          </div>
        ) : !siteId && sites.data ? (
          <p className="p-8 text-center text-ink-soft">There are no websites yet.</p>
        ) : !mappings.data ? (
          <div className="flex justify-center py-12">
            <Spinner />
          </div>
        ) : rows.length === 0 && !meta?.prevCursor ? (
          <div className="space-y-3 p-8 text-center">
            <p className="text-ink-soft">
              {site?.name} shows no {noun} yet.
            </p>
            <Button onClick={() => setAttachOpen(true)}>Add {noun}</Button>
          </div>
        ) : (
          <ol className="divide-y divide-line" aria-label={`${TYPE_LABEL[type]} on ${site?.name}, in order`}>
            {/* the switches sit under the name until the screen is wide enough for both on one line */}
            {rows.map((m, i) => (
              <li key={m.id} className="flex flex-col gap-3 p-4 sm:px-6 xl:flex-row xl:items-center xl:gap-4">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="mt-0.5 w-6 shrink-0 text-right text-sm text-ink-faint tabular-nums">
                    {(place.first || 1) + i}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium break-words text-ink">
                      {m.entity?.title ?? '(deleted)'}
                      {offlineLabel(m.entity?.status) && (
                        <span className="ml-2 align-middle">
                          <Badge>{offlineLabel(m.entity?.status)}</Badge>
                        </span>
                      )}
                    </p>
                    <p className="truncate font-mono text-xs text-ink-soft">{m.entity?.slug}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pl-9 xl:shrink-0 xl:pl-0">
                  {hasFeatured(type) && (
                    <Switch
                      label={featuredLabel(type)}
                      checked={m.isFeatured}
                      disabled={feature.isPending && feature.variables?.id === m.id}
                      onChange={() =>
                        m.isFeatured
                          ? feature.mutate(m)
                          : offline(m)
                            ? notLive('featured')
                            : featuredFull
                              ? full('featured')
                              : feature.mutate(m)
                      }
                    />
                  )}
                  {homeSwitch && (
                    <Switch
                      label="On the home page"
                      checked={m.isOnHome}
                      disabled={toHome.isPending && toHome.variables?.id === m.id}
                      onChange={() =>
                        m.isOnHome
                          ? toHome.mutate(m)
                          : offline(m)
                            ? notLive('home')
                            : homeFull
                              ? full('home')
                              : toHome.mutate(m)
                      }
                    />
                  )}
                  <div className="flex gap-1">
                    <Button
                      variant="subtle"
                      aria-label={`Move ${m.entity?.title ?? 'item'} up`}
                      disabled={(i === 0 && !meta?.prevCursor) || moveItem.isPending}
                      onClick={() => moveItem.mutate({ m, direction: 'up' })}
                    >
                      ↑
                    </Button>
                    <Button
                      variant="subtle"
                      aria-label={`Move ${m.entity?.title ?? 'item'} down`}
                      disabled={(i === rows.length - 1 && !meta?.nextCursor) || moveItem.isPending}
                      onClick={() => moveItem.mutate({ m, direction: 'down' })}
                    >
                      ↓
                    </Button>
                  </div>
                  <ConfirmButton
                    label="Remove"
                    message={`Remove “${m.entity?.title ?? 'this item'}” from ${site?.name}? The content itself is not deleted.`}
                    loading={detach.isPending && detach.variables?.id === m.id}
                    onConfirm={() => detach.mutate(m)}
                  />
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

      {meta && (
        <Pager
          meta={meta}
          urlPage={urlPage}
          rowCount={rows.length}
          noun={NOUN[type]}
          fetching={mappings.isFetching}
        />
      )}

      {siteId && attachOpen && (
        <AttachModal
          open={attachOpen}
          onClose={() => setAttachOpen(false)}
          siteId={siteId}
          siteName={site?.name ?? ''}
          entityType={type}
          onSaved={(r) => {
            setAttachOpen(false);
            refresh(
              r.attached
                ? `${r.attached} added${r.skipped ? `, ${r.skipped} already there` : ''} — the website is refreshing.`
                : 'Nothing new: they were already on this website.',
            );
          }}
        />
      )}
    </div>
  );
}
