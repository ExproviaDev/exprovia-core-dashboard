'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef } from 'react';
import { DeleteCard, LoadError } from '@/components/FormPage';
import { Badge, Button, inputClass, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { showApiError } from '@/lib/formErrors';
import { useUrlState } from '@/lib/useUrlState';
import { STATUS_LABEL } from '../../services/types';
import { GROUPS_KEY, useGroups, type SolutionEditor as Solution } from '../types';
import { PickerPanel } from './PickerPanel';
import { SolutionTabPanel } from './SolutionTabPanel';
import { SolutionWebsitesPanel } from './SolutionWebsitesPanel';
import { TABS, tabByKey } from './tabs';

const GROUPS = ['Listing', 'Page', 'Links'] as const;
const LEAVE = 'This tab has changes that are not saved. Leave without saving?';

export function SolutionEditor({ id }: { id: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { sp, update } = useUrlState();
  const tab = tabByKey(sp.get('tab'));
  const groups = useGroups();
  const key = ['solution', id];
  const solution = useQuery({ queryKey: key, queryFn: () => api.get<Solution>(`/solutions/${id}`) });

  // unsaved changes in the open tab: ask before switching tabs or leaving the page
  const dirty = useRef(false);
  const onDirty = useCallback((d: boolean) => {
    dirty.current = d;
  }, []);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);
  const openTab = (k: string) => {
    if (k === tab.key || (dirty.current && !window.confirm(LEAVE))) return;
    dirty.current = false;
    update({ tab: k === TABS[0]!.key ? undefined : k });
  };

  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: key }),
      qc.invalidateQueries({ queryKey: ['list', '/solutions'] }),
      // the ↑ ↓ order list of every group: a group change moves the solution between them
      qc.invalidateQueries({ queryKey: ['solutions-in-group'] }),
      qc.invalidateQueries({ queryKey: GROUPS_KEY }),
    ]);

  const act = useMutation({
    mutationFn: (path: 'publish' | 'unpublish') => api.post(`/solutions/${id}/${path}`),
    onSuccess: async (_d, path) => {
      await refresh();
      toast({
        tone: 'green',
        message:
          path === 'publish' ? 'The page is live on the websites it is on' : 'The page was taken offline',
      });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'PAGE_INCOMPLETE')
        return toast({
          tone: 'red',
          title: 'Not published',
          message: 'Fill the Hero heading and intro, and the CTA heading and text first.',
        });
      showApiError(err);
    },
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/solutions/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['list', '/solutions'] });
      qc.invalidateQueries({ queryKey: ['solutions-in-group'] });
      qc.invalidateQueries({ queryKey: GROUPS_KEY });
      qc.removeQueries({ queryKey: key });
      toast({ tone: 'green', message: `${solution.data?.name ?? 'The solution'} was deleted` });
      router.push('/solutions');
    },
    onError: (err) => showApiError(err),
  });

  if (solution.isPending)
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  if (solution.isError)
    return (
      <LoadError
        error={solution.error}
        noun="solution"
        backHref="/solutions"
        backLabel="All solutions"
        retrying={solution.isFetching}
        onRetry={() => solution.refetch()}
      />
    );

  const s = solution.data;
  const live = s.status === 'published';
  const options = { groupId: (groups.data ?? []).map((g) => ({ value: g.id, label: g.label })) };
  const panelProps = { onSaved: refresh, onDirty };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          href="/solutions"
          className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
        >
          ← All solutions
        </Link>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 space-y-2">
            <h1 className="text-2xl font-bold tracking-tight break-words text-ink sm:text-3xl">{s.name}</h1>
            <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
              <Badge tone={live ? 'green' : 'gray'}>{STATUS_LABEL[s.status]}</Badge>
              <span>{s.group.label}</span>
              <span className="font-mono text-xs break-all">/solutions/{s.slug}</span>
              <span>· Last changed {fmtDate(s.updatedAt)}</span>
            </div>
          </div>
          <Button
            variant={live ? 'default' : 'primary'}
            loading={act.isPending}
            onClick={() => act.mutate(live ? 'unpublish' : 'publish')}
          >
            {live ? 'Take page offline' : 'Put page live'}
          </Button>
        </div>
        <p className="text-sm text-ink-soft">
          The page shows on a website when it is live and that website is ticked in its Websites tab. Every
          tab is saved on its own.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        {/* phones: a dropdown, no sideways scrolling */}
        <label className="block lg:hidden">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Part of the solution</span>
          <select className={inputClass} value={tab.key} onChange={(e) => openTab(e.target.value)}>
            {GROUPS.map((g) => (
              <optgroup key={g} label={g}>
                {TABS.filter((t) => t.group === g).map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <nav aria-label="Parts of the solution" className="hidden lg:block">
          <div className="sticky top-4 space-y-4 rounded-3xl border border-line bg-surface p-3 shadow-sm">
            {GROUPS.map((g) => (
              <div key={g} className="space-y-1 border-t border-line pt-3 first:border-t-0 first:pt-0">
                <p className="flex items-center gap-2 px-3 pb-1 text-xs font-bold tracking-wider text-ink uppercase">
                  <span aria-hidden className="h-3.5 w-1 rounded-full bg-accent" />
                  {g}
                </p>
                {TABS.filter((t) => t.group === g).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    aria-current={t.key === tab.key ? 'page' : undefined}
                    onClick={() => openTab(t.key)}
                    className={`block w-full rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
                      t.key === tab.key
                        ? 'bg-accent-soft text-accent'
                        : 'text-ink-soft hover:bg-canvas hover:text-ink'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </nav>

        <div className="min-w-0 space-y-6">
          {/* key: a new tab gets a fresh form */}
          {tab.custom === 'websites' ? (
            <SolutionWebsitesPanel key={tab.key} solutionId={s.id} {...panelProps} />
          ) : tab.custom === 'services' ? (
            <PickerPanel
              key={`${tab.key}-${s.updatedAt}`}
              kind="services"
              solutionId={s.id}
              initial={s.services.map((x) => ({ id: x.id, title: x.title, slug: x.slug }))}
              title="Services involved"
              text={tab.text}
              {...panelProps}
            />
          ) : tab.custom === 'related' ? (
            <PickerPanel
              key={`${tab.key}-${s.updatedAt}`}
              kind="related"
              solutionId={s.id}
              initial={s.related.map((x) => ({ id: x.id, title: x.name, slug: x.slug }))}
              title="Related solutions"
              text={tab.text}
              {...panelProps}
            />
          ) : (
            <SolutionTabPanel key={tab.key} tab={tab} solution={s} options={options} {...panelProps} />
          )}
          {tab.key === TABS[0]!.key && (
            <DeleteCard
              title="Delete this solution"
              text="Its page, its lists and its place on every website are removed. Other pages drop it from Related. This cannot be undone."
              label="Delete solution"
              confirm={`Delete ${s.name}? Its page and its place on every website are removed too. This cannot be undone.`}
              deleting={remove.isPending}
              onDelete={() => remove.mutate()}
            />
          )}
        </div>
      </div>
    </div>
  );
}
