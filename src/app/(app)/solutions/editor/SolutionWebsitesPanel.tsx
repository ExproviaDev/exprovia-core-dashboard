'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { FormCard, LoadError } from '@/components/FormPage';
import { Button, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { SiteChecks, SiteModeChoice, useSiteOptions } from '../../services/websites';

/** GET /admin/solutions/:id/sites */
type SolutionSites = { siteIds: string[]; groupSiteIds: string[] };

const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
const NO_GROUP =
  'This site does not have its category, so it will not show in the menu or on /solutions. It will open only from its own link.';

/** The Websites tab: which websites show this page (the same rows as Mappings → Solutions) */
export function SolutionWebsitesPanel({
  solutionId,
  onSaved,
  onDirty,
}: {
  solutionId: string;
  onSaved: () => Promise<unknown>;
  onDirty: (dirty: boolean) => void;
}) {
  const qc = useQueryClient();
  const key = ['solution-sites', solutionId];
  const sites = useSiteOptions();
  const current = useQuery({
    queryKey: key,
    queryFn: () => api.get<SolutionSites>(`/solutions/${solutionId}/sites`),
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
    mutationFn: (siteIds: string[]) => api.put(`/solutions/${solutionId}/sites`, { siteIds }),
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
        backHref="/solutions"
        backLabel="All solutions"
        retrying={current.isFetching || sites.isFetching}
        onRetry={() => {
          current.refetch();
          sites.refetch();
        }}
      />
    );

  const groupOn = current.data.groupSiteIds;
  const allIds = sites.data.map((s) => s.id);
  const isAll = allIds.length > 0 && allIds.every((id) => value.includes(id));
  const all = mode ?? isAll;
  const chosen = all ? allIds : value;
  const missingGroup = sites.data.filter((s) => chosen.includes(s.id) && !groupOn.includes(s.id));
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
        text="Which websites show this page. Other websites do not list it, and its link there shows “not found”."
      >
        {missingGroup.length > 0 && (
          <p
            role="status"
            className="rounded-2xl border border-warning/40 bg-warning/5 p-3 text-sm text-ink-soft"
          >
            <strong className="text-ink">{missingGroup.map((s) => s.name).join(', ')}:</strong> {NO_GROUP} Add
            the group to {missingGroup.length === 1 ? 'that website' : 'those websites'} under Solutions →
            Groups.
          </p>
        )}
        <SiteModeChoice
          all={all}
          onChange={choose}
          everyText={`Shows on all ${allIds.length} websites. A website added later must be added here too.`}
          onlyText="Other websites do not list it, and its link there shows “not found”."
        />
        {!all && (
          <SiteChecks
            sites={sites.data}
            value={value}
            onChange={(ids) => {
              setPicked(ids);
              setError(undefined);
            }}
            legend="Websites that show this solution"
            error={error}
            warn={(site, checked) =>
              checked && !groupOn.includes(site.id)
                ? 'Group not on this site: only its own link works'
                : undefined
            }
          />
        )}
        <p className="text-xs text-ink-faint">
          Its order inside the group is the same everywhere (Solutions, filtered by group). “Most requested”
          is set per website under Mappings → Solutions.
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
