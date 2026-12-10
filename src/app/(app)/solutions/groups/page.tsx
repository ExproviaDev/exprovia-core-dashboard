'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { SolutionIconPreview } from '@/components/IconPreview';
import { LoadError } from '@/components/FormPage';
import { Badge, Button, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { useSiteOptions } from '../../services/websites';
import { STATUS_LABEL } from '../../services/types';
import { move } from '../../mappings/order';
import { SitesLine } from '../SitesLine';
import { GROUPS_KEY, useGroups, type GroupRow } from '../types';
import { GroupDrawer } from './GroupDrawer';

const box = 'rounded-3xl border border-line bg-surface shadow-sm';

/** /solutions/groups — the main solutions: mega menu columns and /solutions sections */
export default function SolutionGroupsPage() {
  const qc = useQueryClient();
  const list = useGroups();
  const sites = useSiteOptions();
  // undefined = closed, null = new, id = edit
  const [editing, setEditing] = useState<string | null | undefined>(undefined);

  const reorder = useMutation({
    mutationFn: (ids: string[]) => api.put('/solution-groups/reorder', { ids }),
    onMutate: async (ids) => {
      // move the rows at once; the server answer confirms it
      await qc.cancelQueries({ queryKey: GROUPS_KEY });
      const before = qc.getQueryData<GroupRow[]>(GROUPS_KEY);
      if (before)
        qc.setQueryData(
          GROUPS_KEY,
          ids.map((id) => before.find((g) => g.id === id)!),
        );
      return { before };
    },
    onError: (err, _ids, ctx) => {
      if (ctx?.before) qc.setQueryData(GROUPS_KEY, ctx.before);
      showApiError(err);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: GROUPS_KEY }),
  });
  const ids = (list.data ?? []).map((g) => g.id);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <Link
            href="/solutions"
            className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
          >
            ← All solutions
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Solution groups</h1>
          <p className="max-w-3xl text-ink-soft">
            Each group is a column in the Solutions menu and a section on /solutions (By industry, By business
            goal …). A website shows the live groups it is on. Moving one here sets this order on every
            website.
          </p>
        </div>
        <Button variant="primary" className="shrink-0 whitespace-nowrap" onClick={() => setEditing(null)}>
          <span aria-hidden className="text-lg leading-none">
            +
          </span>
          Add group
        </Button>
      </header>

      {list.isPending ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : list.isError ? (
        <LoadError
          error={list.error}
          noun="solution groups"
          backHref="/solutions"
          backLabel="All solutions"
          retrying={list.isFetching}
          onRetry={() => list.refetch()}
        />
      ) : list.data.length === 0 ? (
        <div className={`${box} space-y-3 p-8 text-center`}>
          <p className="text-ink-soft">No groups yet. A solution page needs a group first.</p>
          <Button variant="primary" onClick={() => setEditing(null)}>
            Add the first group
          </Button>
        </div>
      ) : (
        <ol className="space-y-3">
          {list.data.map((g, i) => (
            <li key={g.id} className={`${box} flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5`}>
              <span className="w-12 shrink-0 font-mono text-sm text-ink-faint tabular-nums">
                {String(i + 1).padStart(2, '0')}/{String(list.data.length).padStart(2, '0')}
              </span>
              <SolutionIconPreview icon={g.icon} iconUrl={g.iconUrl} />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-bold break-words text-ink">{g.label}</span>
                  <Badge tone={g.status === 'published' ? 'green' : 'gray'}>{STATUS_LABEL[g.status]}</Badge>
                </p>
                <p className="text-sm break-words text-ink-soft">{g.title}</p>
                <p className="text-xs text-ink-faint">
                  <span className="font-mono break-all">/solutions#{g.anchor ?? g.slug}</span> ·{' '}
                  <Link
                    href={`/solutions?groupId=${g.id}`}
                    className="font-medium text-accent hover:underline"
                  >
                    {g.solutionCount} {g.solutionCount === 1 ? 'solution' : 'solutions'}
                  </Link>
                </p>
                <SitesLine sites={sites.data} ids={g.siteIds} />
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  variant="subtle"
                  className="size-10 px-0"
                  aria-label={`Move ${g.label} up`}
                  title="Move up"
                  disabled={i === 0 || reorder.isPending}
                  onClick={() => reorder.mutate(move(ids, i, i - 1))}
                >
                  ↑
                </Button>
                <Button
                  variant="subtle"
                  className="size-10 px-0"
                  aria-label={`Move ${g.label} down`}
                  title="Move down"
                  disabled={i === list.data.length - 1 || reorder.isPending}
                  onClick={() => reorder.mutate(move(ids, i, i + 1))}
                >
                  ↓
                </Button>
                <Button onClick={() => setEditing(g.id)}>Edit</Button>
              </div>
            </li>
          ))}
        </ol>
      )}

      {editing !== undefined && (
        <GroupDrawer
          id={editing}
          solutionCount={list.data?.find((g) => g.id === editing)?.solutionCount ?? 0}
          onClose={() => setEditing(undefined)}
        />
      )}
    </div>
  );
}
