'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { FormCard, LoadError } from '@/components/FormPage';
import { Button, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { SiteChecks, useSiteOptions } from '../../services/websites';

const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

/** The Websites tab: which websites list this job while it is open */
export function JobWebsitesPanel({
  jobId,
  saved,
  onSaved,
  onDirty,
}: {
  jobId: string;
  saved: string[];
  onSaved: () => Promise<unknown>;
  onDirty: (dirty: boolean) => void;
}) {
  const sites = useSiteOptions();
  // null = not touched yet, so the saved list shows
  const [picked, setPicked] = useState<string[] | null>(null);
  const value = picked ?? saved;
  const dirty = picked !== null && !same(picked, saved);
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  const save = useMutation({
    mutationFn: (siteIds: string[]) => api.put(`/careers/jobs/${jobId}/sites`, { siteIds }),
    onSuccess: async () => {
      await onSaved();
      setPicked(null);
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
        backHref="/careers"
        backLabel="All jobs"
        retrying={sites.isFetching}
        onRetry={() => sites.refetch()}
      />
    );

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
        text="Which websites list this job on their careers page. Careers runs on the main website for now."
      >
        <SiteChecks
          sites={sites.data}
          value={value}
          onChange={setPicked}
          legend="Websites that list this job"
        />
        {value.length === 0 && (
          <p className="rounded-2xl border border-warning/40 bg-warning/5 p-3 text-sm text-ink-soft">
            No website is ticked: even when it is live, nobody can see this job or apply to it.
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
