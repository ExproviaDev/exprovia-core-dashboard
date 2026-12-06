'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { SiteOption } from '@/app/(app)/sections/types';
import { Button, ConfirmButton, inputClass, Spinner, Switch } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { useUrlState } from '@/lib/useUrlState';
import { AttachModal } from './AttachModal';
import { siteNames } from '../services/websites';
import { useCategories } from '../services/types';
import { ENTITY_TYPES, isMainService, move, readType, TYPE_LABEL } from './order';

type Mapping = {
  id: string;
  siteId: string;
  entityType: string;
  entityId: string;
  displayOrder: number;
  isFeatured: boolean;
  entity: { title: string; slug: string } | null;
};

const box = 'rounded-3xl border border-line bg-surface shadow-sm';
const SAVED = 'Saved — the website is refreshing.';

export default function MappingsPage() {
  const qc = useQueryClient();
  const { sp, update } = useUrlState();
  const [attachOpen, setAttachOpen] = useState(false);

  const sites = useQuery({
    queryKey: ['section-sites'],
    queryFn: () => api.get<SiteOption[]>('/sections/sites'),
  });
  // ?siteId= keeps the choice on reload and Back; no (or an unknown) id = the first website
  const site = sites.data?.find((s) => s.id === sp.get('siteId')) ?? sites.data?.[0];
  const siteId = site?.id;
  const type = readType(sp.get('entityType'));
  const main = isMainService(type);
  // for main services: on which websites each one is kept
  const categories = useCategories();
  const key = ['mappings', siteId, type];

  const mappings = useQuery({
    queryKey: key,
    queryFn: () =>
      api.list<Mapping>(`/mappings?siteId=${siteId}&entityType=${type}&limit=500`).then((r) => r.data),
    enabled: !!siteId,
  });
  const rows = mappings.data ?? [];

  const refresh = (message = SAVED) => {
    qc.invalidateQueries({ queryKey: key });
    if (main) qc.invalidateQueries({ queryKey: ['service-categories'] });
    toast({ tone: 'green', message });
  };

  const reorder = useMutation({
    mutationFn: (ids: string[]) => api.put('/mappings/reorder', { siteId, entityType: type, entityIds: ids }),
    // show the new order at once; the refetch confirms it
    onMutate: (ids) => {
      const byId = new Map(rows.map((r) => [r.entityId, r]));
      qc.setQueryData<Mapping[]>(
        key,
        ids.map((id) => byId.get(id)!),
      );
    },
    onSuccess: () => refresh(),
    onError: (err) => {
      qc.invalidateQueries({ queryKey: key });
      showApiError(err);
    },
  });

  const feature = useMutation({
    mutationFn: (m: Mapping) => api.patch<Mapping>(`/mappings/${m.id}`, { isFeatured: !m.isFeatured }),
    onSuccess: (m) => refresh(m.isFeatured ? 'Featured — the website is refreshing.' : SAVED),
    onError: (err) => showApiError(err),
  });

  const detach = useMutation({
    mutationFn: (m: Mapping) => api.del(`/mappings/${m.id}`),
    onSuccess: () => refresh('Removed from the website — it is refreshing.'),
    onError: (err) => showApiError(err),
  });

  const noun = TYPE_LABEL[type].toLowerCase();
  // reorder takes the content ids (entityId), in the new order
  const ids = rows.map((r) => r.entityId);

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Mappings</h1>
        <p className="text-ink-soft">
          Choose which services, main services, city pages and case studies each website shows, and in what
          order.
        </p>
      </header>

      {main && (
        <p className="rounded-2xl border border-warning/40 bg-warning/5 p-4 text-sm text-ink-soft">
          A main service that is on no website here shows on <strong>every</strong> website. Once it is added
          to one or more websites, only those show it and its services; the others get 403. Their order is set
          under Main services.
        </p>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <select
            aria-label="Website"
            value={siteId ?? ''}
            disabled={!sites.data?.length}
            onChange={(e) => update({ siteId: e.target.value })}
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
          <div
            role="group"
            aria-label="Content type"
            className="grid grid-cols-2 gap-1 rounded-2xl border border-line p-1 sm:flex sm:gap-0"
          >
            {ENTITY_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={t === type}
                onClick={() => update({ entityType: t === 'SERVICE' ? undefined : t })}
                className={`flex-1 rounded-xl px-3 py-1.5 text-sm font-medium whitespace-nowrap transition ${
                  t === type ? 'bg-ink text-surface' : 'text-ink-soft hover:text-ink'
                }`}
              >
                {TYPE_LABEL[t]}
              </button>
            ))}
          </div>
        </div>
        <Button variant="primary" disabled={!siteId || !mappings.data} onClick={() => setAttachOpen(true)}>
          Add {noun}
        </Button>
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
        ) : rows.length === 0 ? (
          <div className="space-y-3 p-8 text-center">
            <p className="text-ink-soft">
              {main
                ? `No main service is kept for ${site?.name}. It shows every main service that is not kept for other websites.`
                : `${site?.name} shows no ${noun} yet.`}
            </p>
            <Button onClick={() => setAttachOpen(true)}>Add {noun}</Button>
          </div>
        ) : (
          <ol className="divide-y divide-line" aria-label={`${TYPE_LABEL[type]} on ${site?.name}, in order`}>
            {rows.map((m, i) => (
              <li key={m.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:px-6">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="mt-0.5 w-6 shrink-0 text-right text-sm text-ink-faint tabular-nums">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium break-words text-ink">{m.entity?.title ?? '(deleted)'}</p>
                    <p className="truncate font-mono text-xs text-ink-soft">{m.entity?.slug}</p>
                    {main && (
                      <p className="text-xs text-ink-soft">
                        Only on:{' '}
                        {siteNames(
                          sites.data,
                          categories.data?.find((c) => c.id === m.entityId)?.siteIds ?? [m.siteId],
                        ).join(', ')}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pl-9 sm:pl-0">
                  {!main && (
                    <Switch
                      label="Featured"
                      checked={m.isFeatured}
                      disabled={feature.isPending && feature.variables?.id === m.id}
                      onChange={() => feature.mutate(m)}
                    />
                  )}
                  <div className={main ? 'hidden' : 'flex gap-1'}>
                    <Button
                      variant="subtle"
                      aria-label={`Move ${m.entity?.title ?? 'item'} up`}
                      disabled={i === 0 || reorder.isPending}
                      onClick={() => reorder.mutate(move(ids, i, i - 1))}
                    >
                      ↑
                    </Button>
                    <Button
                      variant="subtle"
                      aria-label={`Move ${m.entity?.title ?? 'item'} down`}
                      disabled={i === rows.length - 1 || reorder.isPending}
                      onClick={() => reorder.mutate(move(ids, i, i + 1))}
                    >
                      ↓
                    </Button>
                  </div>
                  <ConfirmButton
                    label="Remove"
                    message={
                      main
                        ? `Remove “${m.entity?.title ?? 'this main service'}” from ${site?.name}? If no website is left, it shows on every website again.`
                        : `Remove “${m.entity?.title ?? 'this item'}” from ${site?.name}? The content itself is not deleted.`
                    }
                    loading={detach.isPending && detach.variables?.id === m.id}
                    onConfirm={() => detach.mutate(m)}
                  />
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

      {siteId && attachOpen && (
        <AttachModal
          open={attachOpen}
          onClose={() => setAttachOpen(false)}
          siteId={siteId}
          siteName={site?.name ?? ''}
          entityType={type}
          attached={new Set(rows.map((r) => r.entityId))}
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
