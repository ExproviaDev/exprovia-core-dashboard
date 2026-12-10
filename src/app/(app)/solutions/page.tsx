'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { DataTable } from '@/components/DataTable';
import { SolutionIconPreview } from '@/components/IconPreview';
import { Badge, Button, inputClass } from '@/components/ui';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { showApiError } from '@/lib/formErrors';
import { useUrlState } from '@/lib/useUrlState';
import { SERVICE_STATUSES } from '@/schemas/service';
import { isUuid } from '../locations/types';
import { move } from '../mappings/order';
import { STATUS_LABEL } from '../services/types';
import { useSiteOptions } from '../services/websites';
import { NewSolutionModal } from './NewSolutionModal';
import { SitesLine } from './SitesLine';
import { GROUPS_KEY, useGroups, type SolutionRow } from './types';

const linkButton =
  'inline-flex w-full min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none sm:w-auto border border-ink/15 bg-surface/80 text-ink shadow-sm hover:bg-canvas';

/** Clicks and keys inside it do not open the row */
const Inert = ({ children }: { children: ReactNode }) => (
  <span className="flex gap-1" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
    {children}
  </span>
);

export default function SolutionsPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { sp, update } = useUrlState();
  const groups = useGroups();
  const sites = useSiteOptions();
  const [creating, setCreating] = useState(false);
  const groupId = isUuid(sp.get('groupId') ?? '') ? sp.get('groupId')! : '';
  const status = sp.get('status') ?? '';
  // ↑ ↓ only when one group is shown in its own order (no search, no other sort)
  const canOrder = !!groupId && !sp.get('q') && !sp.get('sortBy') && !status;

  // the whole group in order, for the ↑ ↓ buttons (a page of the table may hold only part of it)
  const inGroup = useQuery({
    queryKey: ['solutions-in-group', groupId],
    queryFn: () =>
      api.list<SolutionRow>(`/solutions?groupId=${groupId}&limit=200&sortBy=position&sortOrder=asc`),
    enabled: canOrder,
  });
  const order = (inGroup.data?.data ?? []).map((s) => s.id);
  const reorder = useMutation({
    mutationFn: (ids: string[]) => api.put(`/solution-groups/${groupId}/solutions/reorder`, { ids }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['list', '/solutions'] });
      qc.invalidateQueries({ queryKey: ['solutions-in-group', groupId] });
    },
    onError: (err) => showApiError(err),
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Solutions</h1>
          <p className="max-w-2xl text-ink-soft">
            Each solution is a page at /solutions/&lt;slug&gt; and an item in its group’s menu column. Click
            one to change it. Pick a group to change the order inside it.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link href="/solutions/groups" className={linkButton}>
            Groups
          </Link>
          <Link href="/solutions/default-process" className={linkButton}>
            Default process
          </Link>
        </div>
      </header>

      <DataTable<SolutionRow>
        path="/solutions"
        filters={['groupId', 'status']}
        // a broken link (?groupId=x, ?status=x) shows everything instead of a 400; default: in group order
        mapParams={(p) => ({
          ...p,
          groupId: isUuid(String(p.groupId)) ? p.groupId : undefined,
          status: (SERVICE_STATUSES as readonly string[]).includes(String(p.status)) ? p.status : undefined,
          ...(p.sortBy ? {} : { sortBy: 'position', sortOrder: 'asc' }),
        })}
        noun={['solution', 'solutions']}
        searchPlaceholder="Search by name or slug"
        onRowClick={(s) => router.push(`/solutions/edit?id=${s.id}`)}
        rowLabel={(s) => `Edit ${s.name}`}
        emptyText={
          groupId || status
            ? 'No solutions match these filters.'
            : 'No solutions yet. Press “New solution” to add the first one.'
        }
        toolbar={
          <>
            <select
              aria-label="Show solutions of"
              value={groupId}
              onChange={(e) => update({ groupId: e.target.value, page: undefined })}
              className={`${inputClass} w-full sm:w-52`}
            >
              <option value="">All groups</option>
              {groups.data?.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
            <select
              aria-label="Show solutions that are"
              value={(SERVICE_STATUSES as readonly string[]).includes(status) ? status : ''}
              onChange={(e) => update({ status: e.target.value, page: undefined })}
              className={`${inputClass} w-full sm:w-40`}
            >
              <option value="">Live and draft</option>
              {SERVICE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
            <Button
              variant="primary"
              className="w-full whitespace-nowrap sm:w-auto"
              disabled={!groups.data?.length}
              title={groups.data?.length === 0 ? 'Add a group first' : undefined}
              onClick={() => setCreating(true)}
            >
              <span aria-hidden className="text-lg leading-none">
                +
              </span>
              New solution
            </Button>
          </>
        }
        columns={[
          {
            key: 'name',
            label: 'Solution',
            sortable: true,
            render: (s) => (
              <span className="flex max-w-md items-start gap-3">
                <SolutionIconPreview icon={s.icon} iconUrl={s.iconUrl} />
                <span className="min-w-0">
                  <span className="block font-medium text-ink">{s.name}</span>
                  <span className="block font-mono text-xs break-all text-ink-faint">
                    /solutions/{s.slug}
                  </span>
                  <span className="line-clamp-1 text-xs text-ink-soft">{s.summary}</span>
                </span>
              </span>
            ),
          },
          {
            key: 'group',
            label: 'Group',
            className: 'hidden md:table-cell',
            render: (s) => <span className="whitespace-nowrap text-ink-soft">{s.groupLabel}</span>,
          },
          {
            key: 'status',
            label: 'On the websites',
            render: (s) => (
              <span className="flex flex-col gap-1">
                <span>
                  <Badge tone={s.status === 'published' ? 'green' : 'gray'}>{STATUS_LABEL[s.status]}</Badge>
                </span>
                <SitesLine sites={sites.data} ids={s.siteIds} />
              </span>
            ),
          },
          {
            key: 'updatedAt',
            label: 'Last changed',
            sortable: true,
            className: 'hidden lg:table-cell',
            render: (s) => <span className="whitespace-nowrap text-ink-soft">{fmtDate(s.updatedAt)}</span>,
          },
          ...(canOrder
            ? [
                {
                  key: 'order',
                  label: 'Order',
                  render: (s: SolutionRow) => {
                    const i = order.indexOf(s.id);
                    return (
                      <Inert>
                        <Button
                          variant="subtle"
                          className="size-10 px-0"
                          aria-label={`Move ${s.name} up`}
                          disabled={i <= 0 || reorder.isPending}
                          onClick={() => reorder.mutate(move(order, i, i - 1))}
                        >
                          ↑
                        </Button>
                        <Button
                          variant="subtle"
                          className="size-10 px-0"
                          aria-label={`Move ${s.name} down`}
                          disabled={i < 0 || i === order.length - 1 || reorder.isPending}
                          onClick={() => reorder.mutate(move(order, i, i + 1))}
                        >
                          ↓
                        </Button>
                      </Inert>
                    );
                  },
                },
              ]
            : []),
        ]}
      />

      {creating && (
        <NewSolutionModal
          groupId={groupId}
          onClose={() => setCreating(false)}
          onCreated={(id) => {
            qc.invalidateQueries({ queryKey: ['list', '/solutions'] });
            qc.invalidateQueries({ queryKey: ['solutions-in-group'] });
            qc.invalidateQueries({ queryKey: GROUPS_KEY });
            router.push(`/solutions/edit?id=${id}`);
          }}
        />
      )}
    </div>
  );
}
