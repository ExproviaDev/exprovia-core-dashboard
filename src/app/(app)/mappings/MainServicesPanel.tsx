'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import type { SiteOption } from '@/app/(app)/sections/types';
import { Badge, Button, Spinner, Switch } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { CATEGORIES_KEY, STATUS_LABEL, useCategories, type CategoryRow } from '../services/types';
import { siteNames } from '../services/websites';

/**
 * Main services on one website. Unlike the other tabs, every main service is listed:
 * one with no website picked shows on every website, so it is on this one too.
 * The switch changes its website list (PUT /service-categories/:id/sites):
 *   off on an "every website" one → every website except this one;
 *   on again so that every website is picked → back to "every website" ([]).
 */
export function MainServicesPanel({ site, sites }: { site: SiteOption; sites: SiteOption[] }) {
  const qc = useQueryClient();
  const list = useCategories();
  const all = sites.map((s) => s.id);

  const save = useMutation({
    mutationFn: ({ c, siteIds }: { c: CategoryRow; siteIds: string[] }) =>
      api.put(`/service-categories/${c.id}/sites`, { siteIds }),
    onSuccess: (_d, { c, siteIds }) => {
      qc.invalidateQueries({ queryKey: CATEGORIES_KEY });
      qc.invalidateQueries({ queryKey: ['mappings'] });
      qc.removeQueries({ queryKey: ['service-category', c.id] });
      const shown = siteIds.length === 0 || siteIds.includes(site.id);
      toast({
        tone: 'green',
        message: `${c.name} is ${shown ? 'shown' : 'hidden'} on ${site.name} — the websites are refreshing.`,
      });
    },
    onError: (err) => showApiError(err),
  });

  const toggle = (c: CategoryRow, on: boolean) => {
    const now = c.siteIds.length ? c.siteIds : all;
    const next = on ? [...new Set([...now, site.id])] : now.filter((id) => id !== site.id);
    // every website picked = "every website", so a website added later gets it too
    const siteIds = all.every((id) => next.includes(id)) ? [] : next;
    save.mutate({ c, siteIds });
  };

  if (list.isPending)
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  if (list.isError)
    return (
      <div role="alert" className="space-y-3 p-8 text-center">
        <p className="text-ink">Could not load the main services.</p>
        <Button onClick={() => list.refetch()}>Try again</Button>
      </div>
    );
  if (list.data.length === 0)
    return <p className="p-8 text-center text-ink-soft">There are no main services yet.</p>;

  return (
    <ol className="divide-y divide-line" aria-label={`Main services on ${site.name}`}>
      {list.data.map((c, i) => {
        const every = c.siteIds.length === 0;
        const here = every || c.siteIds.includes(site.id);
        // the last website of its list: switching it off would mean "every website" again
        const last = !every && c.siteIds.length === 1 && here;
        const busy = save.isPending && save.variables?.c.id === c.id;
        return (
          <li key={c.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:px-6">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span className="mt-0.5 w-6 shrink-0 text-right text-sm text-ink-faint tabular-nums">
                {i + 1}
              </span>
              <div className="min-w-0 space-y-0.5">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-medium break-words text-ink">{c.name}</span>
                  {c.status !== 'published' && <Badge tone="gray">{STATUS_LABEL[c.status]}</Badge>}
                </p>
                <p className="truncate font-mono text-xs text-ink-soft">{c.slug}</p>
                <p className={`text-xs ${here ? 'text-ink-soft' : 'font-medium text-warning'}`}>
                  {every
                    ? 'On every website'
                    : here
                      ? `Only on: ${siteNames(sites, c.siteIds).join(', ')}`
                      : `Hidden here. Only on: ${siteNames(sites, c.siteIds).join(', ')}`}
                </p>
                {last && (
                  <p className="text-xs text-ink-faint">
                    The only website it is kept for. To hide it everywhere, make it a draft under{' '}
                    <Link href="/services/categories" className="font-medium text-accent hover:underline">
                      Main services
                    </Link>
                    .
                  </p>
                )}
              </div>
            </div>
            <div className="pl-9 sm:pl-0">
              <Switch
                label={`Shown on ${site.name}`}
                checked={here}
                disabled={busy || last}
                onChange={(e) => toggle(c, e.target.checked)}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
