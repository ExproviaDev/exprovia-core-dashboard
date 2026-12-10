'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { FormCard, LoadError } from '@/components/FormPage';
import { Button, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { SiteChecks, SiteModeChoice, useSiteOptions } from '../../services/websites';

const same = (a: string[], b: string[]) => a.length === b.length && a.every((id) => b.includes(id));

export function WorkWebsitesPanel({
  workId,
  onSaved,
  onDirty,
}: {
  workId: string;
  onSaved: () => Promise<unknown>;
  onDirty: (dirty: boolean) => void;
}) {
  const qc = useQueryClient();
  const sites = useSiteOptions();
  const key = ['work-sites', workId];
  const current = useQuery({
    queryKey: key,
    queryFn: () => api.get<{ siteIds: string[] }>(`/work/${workId}/sites`),
  });
  const [picked, setPicked] = useState<string[] | null>(null);
  const [mode, setMode] = useState<boolean | null>(null);
  const [error, setError] = useState<string>();
  const saved = current.data?.siteIds ?? [];
  const value = picked ?? saved;
  const allIds = sites.data?.map((site) => site.id) ?? [];
  const isAll = allIds.length > 0 && allIds.every((id) => value.includes(id));
  const all = mode ?? isAll;
  const dirty = picked !== null && !same(picked, saved);
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  const save = useMutation({
    mutationFn: (siteIds: string[]) => api.put(`/work/${workId}/sites`, { siteIds }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: key });
      qc.invalidateQueries({ queryKey: ['mappings'] });
      await onSaved();
      setPicked(null);
      setMode(null);
      toast({ tone: 'green', message: 'Websites were saved' });
    },
    onError: (cause) => showApiError(cause),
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
        backHref="/work"
        backLabel="All Work"
        retrying={current.isFetching || sites.isFetching}
        onRetry={() => {
          current.refetch();
          sites.refetch();
        }}
      />
    );

  const chooseMode = (every: boolean) => {
    setMode(every);
    setError(undefined);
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
      onSubmit={(event) => {
        event.preventDefault();
        if (!all && value.length === 0)
          return setError('Choose at least one website or select Every website.');
        save.mutate(all ? allIds : value);
      }}
      className="space-y-6"
    >
      <FormCard
        title="Websites"
        text="Choose which websites show this Work card. The detail page follows the same mapping."
      >
        <SiteModeChoice
          all={all}
          onChange={chooseMode}
          everyText={`Shows on all ${allIds.length} websites. Add new websites here when they should show this Work item.`}
          onlyText="Only the websites you tick below can show this Work item."
        />
        {!all && (
          <SiteChecks
            sites={sites.data}
            value={value}
            onChange={(ids) => {
              setPicked(ids);
              setError(undefined);
            }}
            legend="Websites that show this Work item"
            error={error}
          />
        )}
      </FormCard>
      <div className="sticky bottom-0 z-10 -mx-1 flex flex-col-reverse gap-2 rounded-2xl border border-line bg-surface/90 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <p className="hidden text-sm text-ink-soft sm:block">
          {dirty ? 'You have unsaved changes in this tab.' : 'No changes in this tab.'}
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button disabled={(mode === null && !dirty) || save.isPending} onClick={undo}>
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
