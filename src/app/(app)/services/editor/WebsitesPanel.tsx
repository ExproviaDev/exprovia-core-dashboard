'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { LoadError, FormCard } from '@/components/FormPage';
import { Button, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { SiteChecks, SiteModeChoice, useSiteOptions } from '../websites';

/** GET /admin/services/:id/sites */
type ServiceSites = { siteIds: string[]; categorySiteIds: string[] };

const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

/** The Websites tab: which websites show this service (the same rows as the Mappings page) */
export function WebsitesPanel({
  serviceId,
  onSaved,
  onDirty,
}: {
  serviceId: string;
  onSaved: () => Promise<unknown>;
  onDirty: (dirty: boolean) => void;
}) {
  const qc = useQueryClient();
  const key = ['service-sites', serviceId];
  const sites = useSiteOptions();
  const current = useQuery({
    queryKey: key,
    queryFn: () => api.get<ServiceSites>(`/services/${serviceId}/sites`),
  });
  // null = not touched yet, so the saved list shows
  const [picked, setPicked] = useState<string[] | null>(null);
  // null = follow the list (every website ticked → Every website); true/false once a card is clicked
  const [mode, setMode] = useState<boolean | null>(null);
  const [error, setError] = useState<string>();
  const saved = current.data?.siteIds ?? [];
  const value = picked ?? saved;
  const dirty = picked !== null && !same(picked, saved);
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  const save = useMutation({
    mutationFn: (siteIds: string[]) => api.put(`/services/${serviceId}/sites`, { siteIds }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: key });
      qc.invalidateQueries({ queryKey: ['mappings'] });
      await onSaved();
      setPicked(null);
      setMode(null);
      toast({ tone: 'green', message: 'Websites were saved' });
    },
    onError: (err) => showApiError(err),
  });

  if (current.isPending || sites.isPending)
    return (
      <div className="flex justify-center py-10">
        <Spinner />
      </div>
    );
  if (current.isError || sites.isError)
    return (
      <LoadError
        error={(current.error ?? sites.error)!}
        noun="websites"
        backHref="/services"
        backLabel="All services"
        retrying={current.isFetching || sites.isFetching}
        onRetry={() => {
          current.refetch();
          sites.refetch();
        }}
      />
    );

  const limited = current.data.categorySiteIds;
  const allIds = sites.data.map((s) => s.id);
  const isAll = allIds.length > 0 && allIds.every((id) => value.includes(id));
  const all = mode ?? isAll;
  const choose = (every: boolean) => {
    setMode(every);
    setError(undefined);
    // Only…: start from the current ticks, or from none when every website was ticked
    setPicked(every ? allIds : isAll ? [] : value);
  };
  const undo = () => {
    setPicked(null);
    setMode(null);
    setError(undefined);
  };
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!all && value.length === 0) return setError('Tick at least one website, or pick Every website');
        save.mutate(all ? allIds : value);
      }}
      className="space-y-6"
    >
      <FormCard
        title="Websites"
        text="Which websites show this service. Other websites do not list it, and get 403 when they ask for it."
      >
        {allIds.some((id) => !limited.includes(id)) && (
          <p className="rounded-2xl border border-warning/40 bg-warning/5 p-3 text-sm text-ink-soft">
            Its service category is not on every website. On the others this service stays hidden, even when
            ticked here. Change that under Service categories or Mappings.
          </p>
        )}
        <SiteModeChoice
          all={all}
          onChange={choose}
          everyText={`Shows on all ${allIds.length} websites. A website added later must be added here too.`}
          onlyText="Other websites do not list it, and get 403 for it."
        />
        {!all && (
          <SiteChecks
            sites={sites.data}
            value={value}
            onChange={(ids) => {
              setPicked(ids);
              setError(undefined);
            }}
            legend="Websites that show this service"
            error={error}
            warn={(site, checked) =>
              checked && !limited.includes(site.id)
                ? 'Hidden here: its service category is not on this website'
                : undefined
            }
          />
        )}
        <p className="text-xs text-ink-faint">
          Its service category must be on a website too: it stays hidden on a website its service category is
          not on.
        </p>
      </FormCard>
      <div className="sticky bottom-0 z-10 -mx-1 flex flex-col-reverse gap-2 rounded-2xl border border-line bg-surface/90 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <p className="hidden text-sm text-ink-soft sm:block">
          {dirty ? 'You have unsaved changes in this tab.' : 'No changes in this tab.'}
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button disabled={(!dirty && mode === null) || save.isPending} onClick={undo}>
            Undo changes
          </Button>
          <Button type="submit" variant="primary" loading={save.isPending} disabled={!dirty}>
            Save websites
          </Button>
        </div>
      </div>
    </form>
  );
}
