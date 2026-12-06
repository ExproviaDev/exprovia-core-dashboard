'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { LoadError, FormCard } from '@/components/FormPage';
import { Button, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { SiteChecks, useSiteOptions } from '../websites';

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
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(value);
      }}
      className="space-y-6"
    >
      <FormCard
        title="Websites"
        text="Tick the websites that show this service. Other websites do not list it, and get 403 when they ask for it."
      >
        {limited.length > 0 && (
          <p className="rounded-2xl border border-warning/40 bg-warning/5 p-3 text-sm text-ink-soft">
            Its main service is kept for some websites only. On the others this service stays hidden, even
            when ticked here. Change that under Main services.
          </p>
        )}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button
            disabled={sites.data.length === 0 || value.length === sites.data.length}
            onClick={() => setPicked(sites.data.map((s) => s.id))}
          >
            Every website
          </Button>
          <Button disabled={value.length === 0} onClick={() => setPicked([])}>
            None
          </Button>
          <p className="text-xs text-ink-faint">
            Ticks all {sites.data.length} websites at once. A website added later needs to be ticked here too.
          </p>
        </div>
        <SiteChecks
          sites={sites.data}
          value={value}
          onChange={setPicked}
          legend="Websites that show this service"
          warn={(s, checked) =>
            checked && limited.length > 0 && !limited.includes(s.id)
              ? 'Hidden here: its main service is not on this website'
              : undefined
          }
        />
        {value.length === 0 && (
          <p className="text-xs font-medium text-warning">
            No website ticked: no website shows this service.
          </p>
        )}
      </FormCard>
      <div className="sticky bottom-0 z-10 -mx-1 flex flex-col-reverse gap-2 rounded-2xl border border-line bg-surface/90 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <p className="hidden text-sm text-ink-soft sm:block">
          {dirty ? 'You have unsaved changes in this tab.' : 'No changes in this tab.'}
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button disabled={!dirty || save.isPending} onClick={() => setPicked(null)}>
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
