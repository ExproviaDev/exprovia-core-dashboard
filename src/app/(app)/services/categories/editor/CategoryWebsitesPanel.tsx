'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { FormCard, LoadError } from '@/components/FormPage';
import { Button, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { SiteChecks, SiteModeChoice, useSiteOptions } from '../../websites';

const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

/** The Websites tab: which websites show this service category and its services */
export function CategoryWebsitesPanel({
  categoryId,
  saved,
  onSaved,
  onDirty,
}: {
  categoryId: string;
  /** the websites it is on now */
  saved: string[];
  onSaved: () => Promise<unknown>;
  onDirty: (dirty: boolean) => void;
}) {
  const sites = useSiteOptions();
  // null = not touched yet, so the saved list shows
  const [picked, setPicked] = useState<string[] | null>(null);
  // null = follow the list (every website ticked → Every website); true/false once a card is clicked
  const [mode, setMode] = useState<boolean | null>(null);
  const [error, setError] = useState<string>();
  const value = picked ?? saved;
  const dirty = picked !== null && !same(picked, saved);
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  const save = useMutation({
    mutationFn: (siteIds: string[]) => api.put(`/service-categories/${categoryId}/sites`, { siteIds }),
    onSuccess: async () => {
      await onSaved();
      setPicked(null);
      setMode(null);
      toast({ tone: 'green', message: 'Websites were saved' });
    },
    onError: (err) => showApiError(err),
  });

  if (sites.isPending)
    return (
      <div className="flex justify-center py-10">
        <Spinner />
      </div>
    );
  if (sites.isError)
    return (
      <LoadError
        error={sites.error}
        noun="websites"
        backHref="/services/categories"
        backLabel="Service categories"
        retrying={sites.isFetching}
        onRetry={() => sites.refetch()}
      />
    );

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
        text="Which websites show this service category. Other websites hide it and its services, and get 403 for them."
      >
        <SiteModeChoice
          all={all}
          onChange={choose}
          everyText={`Shows on all ${allIds.length} websites. A website added later must be added here too.`}
          onlyText="Other websites hide it and its services, and get 403 for them."
        />
        {!all && (
          <SiteChecks
            sites={sites.data}
            value={value}
            onChange={(ids) => {
              setPicked(ids);
              setError(undefined);
            }}
            legend="Websites that show this service category"
            error={error}
          />
        )}
        <p className="text-xs text-ink-faint">
          A website it is added to gets it at the end, not featured: turn on Featured in Mappings → Service
          categories to show it on that home page (at most 6). Each service also needs its own websites.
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
