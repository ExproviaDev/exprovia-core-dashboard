'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useRef } from 'react';
import { DeleteCard, LoadError } from '@/components/FormPage';
import { Badge, Button, inputClass, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { showApiError } from '@/lib/formErrors';
import { useUrlState } from '@/lib/useUrlState';
import { useLeaveGuard } from '@/lib/useLeaveGuard';
import type { CaseStudyRow } from '../../case-studies/types';
import { STATUS_LABEL, useCategories, type ServiceEditor as Service } from '../types';
import { TabPanel } from './TabPanel';
import { TABS, tabByKey } from './tabs';
import { WebsitesPanel } from './WebsitesPanel';

const GROUPS = ['Listing', 'Page top', 'Page sections', 'Page extras'] as const;
const LEAVE = 'This tab has changes that are not saved. Leave without saving?';

export function ServiceEditor({ id }: { id: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { sp, update } = useUrlState();
  const tab = tabByKey(sp.get('tab'));
  const categories = useCategories();
  const key = ['service', id];
  const service = useQuery({ queryKey: key, queryFn: () => api.get<Service>(`/services/${id}`) });
  // for the case study panel: every case study (a draft is marked, its panel stays hidden until it is live)
  const caseStudies = useQuery({
    queryKey: ['case-study-options'],
    queryFn: () => api.list<CaseStudyRow>('/case-studies?limit=100'),
    staleTime: 30_000,
  });

  // unsaved changes in the open tab: ask before switching tabs or leaving the page
  const dirty = useRef(false);
  const onDirty = useCallback((d: boolean) => {
    dirty.current = d;
  }, []);
  // also asks on reload, on any link (sidebar, "← All …") and on the browser's Back button
  useLeaveGuard(() => dirty.current, LEAVE);
  const openTab = (k: string) => {
    if (k === tab.key || (dirty.current && !window.confirm(LEAVE))) return;
    dirty.current = false;
    update({ tab: k === TABS[0]!.key ? undefined : k });
  };

  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: key }),
      qc.invalidateQueries({ queryKey: ['list', '/services'] }),
      qc.invalidateQueries({ queryKey: ['service-categories'] }),
    ]);

  const act = useMutation({
    mutationFn: (path: string) => api.post(`/services/${id}/${path}`),
    onSuccess: async (_d, path) => {
      await refresh();
      const done: Record<string, string> = {
        publish: 'The card is live on the websites that show this service',
        unpublish: 'The card was taken off the websites',
        'page/publish': 'The page is published',
        'page/unpublish': 'The page was hidden; the card stays',
      };
      toast({ tone: 'green', message: done[path] ?? 'Done' });
    },
    onError: (err) => showApiError(err),
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/services/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['list', '/services'] });
      qc.invalidateQueries({ queryKey: ['service-categories'] });
      qc.removeQueries({ queryKey: key });
      toast({ tone: 'green', message: `${service.data?.title ?? 'The service'} was deleted` });
      router.push('/services');
    },
    onError: (err) => showApiError(err),
  });

  if (service.isPending)
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  if (service.isError)
    return (
      <LoadError
        error={service.error}
        noun="service"
        backHref="/services"
        backLabel="All services"
        retrying={service.isFetching}
        onRetry={() => service.refetch()}
      />
    );

  const s = service.data;
  const live = s.status === 'published';
  const options = {
    categoryId: (categories.data ?? []).map((c) => ({ value: c.id, label: c.name })),
    proofCaseStudyId: [...(caseStudies.data?.data ?? [])]
      .sort((a, b) => a.client.localeCompare(b.client))
      .map((c) => ({
        value: c.id,
        label: `${c.client}: ${c.headline}${c.status === 'published' ? '' : ' (draft, not shown)'}`,
      })),
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          href="/services"
          className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
        >
          ← All services
        </Link>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 space-y-2">
            <h1 className="text-2xl font-bold tracking-tight break-words text-ink sm:text-3xl">{s.title}</h1>
            <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
              <Badge tone={live ? 'green' : 'gray'}>Card: {STATUS_LABEL[s.status]}</Badge>
              <Badge tone={live && s.pagePublished ? 'green' : s.pagePublished ? 'blue' : 'gray'}>
                Page: {s.pagePublished ? (live ? 'Live' : 'Ready, card is a draft') : 'Not published'}
              </Badge>
              <span className="font-mono text-xs break-all">/services/{s.slug}</span>
              <span>· Last changed {fmtDate(s.updatedAt)}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={live ? 'default' : 'primary'}
              loading={act.isPending && (act.variables === 'publish' || act.variables === 'unpublish')}
              onClick={() => act.mutate(live ? 'unpublish' : 'publish')}
            >
              {live ? 'Take card offline' : 'Put card live'}
            </Button>
            <Button
              loading={act.isPending && !!act.variables?.startsWith('page/')}
              onClick={() => act.mutate(s.pagePublished ? 'page/unpublish' : 'page/publish')}
            >
              {s.pagePublished ? 'Hide the page' : 'Publish the page'}
            </Button>
          </div>
        </div>
        <p className="text-sm text-ink-soft">
          The card shows when it is live. The page <span className="font-mono">/services/{s.slug}</span> shows
          when it is published too (it needs at least one section with a heading and items). Without it, the
          card’s button goes to the contact form.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        {/* phones: a dropdown, no sideways scrolling */}
        <label className="block lg:hidden">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Part of the service</span>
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
        <nav aria-label="Parts of the service" className="hidden lg:block">
          <div className="sticky top-4 space-y-4 rounded-3xl border border-line bg-surface p-3 shadow-sm">
            {GROUPS.map((g) => (
              // a group heading, not a tab: dark and bold with a line above, so it does not read as a disabled button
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
          {tab.key === 'websites' ? (
            <WebsitesPanel key={tab.key} serviceId={s.id} onSaved={refresh} onDirty={onDirty} />
          ) : (
            <TabPanel
              key={tab.key}
              tab={tab}
              service={s}
              options={options}
              onSaved={refresh}
              onDirty={onDirty}
            />
          )}
          {tab.key === TABS[0]!.key && (
            <DeleteCard
              title="Delete this service"
              text="Its page, its city pages and its place on every website are removed. This cannot be undone."
              label="Delete service"
              confirm={`Delete ${s.title}? Its page, its city pages and its place on every website are removed too. This cannot be undone.`}
              deleting={remove.isPending}
              onDelete={() => remove.mutate()}
            />
          )}
        </div>
      </div>
    </div>
  );
}
