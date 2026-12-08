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
import type { CaseStudyEditor as CaseStudy } from '../types';
import { CaseStudyTabPanel } from './CaseStudyTabPanel';
import { CaseStudyWebsitesPanel } from './CaseStudyWebsitesPanel';
import { RoadmapEditor } from './roadmap/RoadmapEditor';
import { TABS, tabByKey } from './tabs';

const GROUPS = ['Page', 'Story', 'Listing'] as const;
const LEAVE = 'This tab has changes that are not saved. Leave without saving?';

export function CaseStudyEditor({ id }: { id: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { sp, update } = useUrlState();
  const tab = tabByKey(sp.get('tab'));
  const key = ['case-study', id];
  const query = useQuery({ queryKey: key, queryFn: () => api.get<CaseStudy>(`/case-studies/${id}`) });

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
      qc.invalidateQueries({ queryKey: ['list', '/case-studies'] }),
    ]);

  const act = useMutation({
    mutationFn: (path: 'publish' | 'unpublish') => api.post(`/case-studies/${id}/${path}`),
    onSuccess: async (_d, path) => {
      await refresh();
      toast({
        tone: 'green',
        message:
          path === 'publish'
            ? 'The case study is live on the websites it is on'
            : 'The case study was taken offline',
      });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'PUBLISH_INCOMPLETE') {
        const missing = (err.details as unknown as { missing?: string[] }).missing ?? [];
        return toast({
          tone: 'red',
          title: 'Not published',
          message: missing.length ? `Fill these in first: ${missing.join(', ')}.` : err.message,
        });
      }
      showApiError(err);
    },
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/case-studies/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['list', '/case-studies'] });
      qc.invalidateQueries({ queryKey: ['mappings'] });
      qc.removeQueries({ queryKey: key });
      toast({ tone: 'green', message: `${query.data?.client ?? 'The case study'} was deleted` });
      router.push('/case-studies');
    },
    onError: (err) => showApiError(err),
  });

  if (query.isPending)
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  if (query.isError)
    return (
      <LoadError
        error={query.error}
        noun="case study"
        backHref="/case-studies"
        backLabel="All case studies"
        retrying={query.isFetching}
        onRetry={() => query.refetch()}
      />
    );

  const cs = query.data;
  const live = cs.status === 'published';
  const panelProps = { onSaved: refresh, onDirty };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          href="/case-studies"
          className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
        >
          ← All case studies
        </Link>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 space-y-2">
            <h1 className="text-2xl font-bold tracking-tight break-words text-ink sm:text-3xl">
              {cs.client}
            </h1>
            <p className="break-words text-ink-soft">{cs.headline}</p>
            <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
              <Badge tone={live ? 'green' : 'gray'}>{STATUS_LABEL[cs.status]}</Badge>
              {cs.demo && <Badge tone="gray">Demo</Badge>}
              <span className="font-mono text-xs break-all">/case-studies/{cs.slug}</span>
              <span>· Last changed {fmtDate(cs.updatedAt)}</span>
            </div>
          </div>
          <Button
            variant={live ? 'default' : 'primary'}
            loading={act.isPending}
            onClick={() => act.mutate(live ? 'unpublish' : 'publish')}
          >
            {live ? 'Take case study offline' : 'Put case study live'}
          </Button>
        </div>
        <p className="text-sm text-ink-soft">
          The case study shows on a website when it is live and that website is ticked in its Websites tab.
          Every tab is saved on its own.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        {/* phones: a dropdown, no sideways scrolling */}
        <label className="block lg:hidden">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Part of the case study</span>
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
        <nav aria-label="Parts of the case study" className="hidden lg:block">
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
          {/* key: a new tab (or fresh data after a save) gets a fresh form */}
          {tab.custom === 'websites' ? (
            <CaseStudyWebsitesPanel key={tab.key} caseStudyId={cs.id} {...panelProps} />
          ) : tab.custom === 'roadmap' ? (
            <RoadmapEditor key={`${tab.key}-${cs.updatedAt}`} caseStudy={cs} {...panelProps} />
          ) : (
            <CaseStudyTabPanel key={tab.key} tab={tab} caseStudy={cs} {...panelProps} />
          )}
          {tab.key === TABS[0]!.key && (
            <DeleteCard
              title="Delete this case study"
              text="Its page and its place on every website are removed. This cannot be undone."
              label="Delete case study"
              confirm={`Delete ${cs.client}? Its page and its place on every website are removed too. This cannot be undone.`}
              deleting={remove.isPending}
              onDelete={() => remove.mutate()}
            />
          )}
        </div>
      </div>
    </div>
  );
}
