'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useRef } from 'react';
import { DeleteCard, FormCard, LoadError } from '@/components/FormPage';
import { Badge, Button, inputClass, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { showApiError } from '@/lib/formErrors';
import { useUrlState } from '@/lib/useUrlState';
import { useLeaveGuard } from '@/lib/useLeaveGuard';
import type { WorkEditor as WorkItem } from '../types';
import { WorkTabPanel } from './TabPanel';
import { WORK_GROUPS as GROUPS, WORK_TABS, workTabByKey } from './tabs';
import { WorkWebsitesPanel } from './WebsitesPanel';

const LEAVE = 'This tab has changes that are not saved. Leave without saving?';

export function WorkEditor({ id }: { id: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { sp, update } = useUrlState();
  const tab = workTabByKey(sp.get('tab'));
  const key = ['work', id];
  const work = useQuery({ queryKey: key, queryFn: () => api.get<WorkItem>(`/work/${id}`) });

  const dirty = useRef(false);
  const onDirty = useCallback((value: boolean) => {
    dirty.current = value;
  }, []);
  // also asks on reload, on any link (sidebar, "← All …") and on the browser's Back button
  useLeaveGuard(() => dirty.current, LEAVE);

  const openTab = (next: string) => {
    if (next === tab.key || (dirty.current && !window.confirm(LEAVE))) return;
    dirty.current = false;
    update({ tab: next === WORK_TABS[0]!.key ? undefined : next });
  };
  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: key }),
      qc.invalidateQueries({ queryKey: ['list', '/work'] }),
      qc.invalidateQueries({ queryKey: ['work-categories'] }),
      qc.invalidateQueries({ queryKey: ['work-catalog'] }),
      qc.invalidateQueries({ queryKey: ['work-options'] }),
      qc.invalidateQueries({ queryKey: ['mappings'] }),
    ]);

  const action = useMutation({
    mutationFn: (path: string) => api.post(`/work/${id}/${path}`),
    onSuccess: async (_data, path) => {
      await refresh();
      const messages: Record<string, string> = {
        publish: 'The card is live on the websites that show this project',
        unpublish: 'The card was taken off the websites, and its page with it',
        'page/publish': 'The page is published',
        'page/unpublish': 'The page was hidden; the card stays',
      };
      toast({ tone: 'green', message: messages[path] ?? 'Done' });
    },
    onError: (error, path) => {
      // what is still missing before it can go live: say it plainly
      if (
        (path === 'publish' || path === 'page/publish') &&
        error instanceof ApiError &&
        error.status === 400
      )
        return toast({
          tone: 'red',
          title: 'Not published',
          message: error.details[0]?.message ?? error.message,
        });
      showApiError(error);
    },
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/work/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['list', '/work'] });
      qc.removeQueries({ queryKey: key });
      toast({ tone: 'green', message: `${work.data?.title ?? 'The project'} was deleted` });
      router.push('/work');
    },
    onError: (error) => showApiError(error),
  });

  if (work.isPending)
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  if (work.isError)
    return (
      <LoadError
        error={work.error}
        noun="project"
        backHref="/work"
        backLabel="All Work"
        retrying={work.isFetching}
        onRetry={() => work.refetch()}
      />
    );

  const item = work.data;
  const live = item.status === 'published';
  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <Link href="/work" className="inline-flex text-sm font-medium text-ink-soft hover:text-accent">
          ← All Work
        </Link>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 space-y-2">
            <h1 className="break-words text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {item.title}
            </h1>
            {item.tagline && <p className="break-words text-ink-soft">{item.tagline}</p>}
            <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
              <Badge tone={live ? 'green' : 'gray'}>Card: {live ? 'Live' : 'Draft'}</Badge>
              <Badge tone={live && item.pagePublished ? 'green' : item.pagePublished ? 'blue' : 'gray'}>
                Page: {item.pagePublished ? (live ? 'Live' : 'Ready, card is a draft') : 'Not published'}
              </Badge>
              <span className="font-mono text-xs break-all">/work/{item.slug}</span>
              <span>· Last changed {fmtDate(item.updatedAt)}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={live ? 'default' : 'primary'}
              loading={action.isPending && ['publish', 'unpublish'].includes(action.variables ?? '')}
              onClick={() => action.mutate(live ? 'unpublish' : 'publish')}
            >
              {live ? 'Take card offline' : 'Put card live'}
            </Button>
            <Button
              loading={action.isPending && !!action.variables?.startsWith('page/')}
              onClick={() => action.mutate(item.pagePublished ? 'page/unpublish' : 'page/publish')}
            >
              {item.pagePublished ? 'Hide the page' : 'Publish the page'}
            </Button>
          </div>
        </div>
        <p className="text-sm text-ink-soft">
          The card shows on /work of the websites picked in Websites when it is live. The page{' '}
          <span className="font-mono">/work/{item.slug}</span> shows when it is published too; without it, the
          card does not link to a page. Both need the featured image and an industry.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <label className="block lg:hidden">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Part of the project</span>
          <select className={inputClass} value={tab.key} onChange={(event) => openTab(event.target.value)}>
            {GROUPS.map((group) => (
              <optgroup key={group} label={group}>
                {WORK_TABS.filter((entry) => entry.group === group).map((entry) => (
                  <option key={entry.key} value={entry.key}>
                    {entry.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <nav aria-label="Parts of the project" className="hidden lg:block">
          <div className="sticky top-4 space-y-4 rounded-3xl border border-line bg-surface p-3 shadow-sm">
            {GROUPS.map((group) => (
              <div key={group} className="space-y-1 border-t border-line pt-3 first:border-t-0 first:pt-0">
                <p className="flex items-center gap-2 px-3 pb-1 text-xs font-bold tracking-wider text-ink uppercase">
                  <span aria-hidden className="h-3.5 w-1 rounded-full bg-accent" />
                  {group}
                </p>
                {WORK_TABS.filter((entry) => entry.group === group).map((entry) => (
                  <button
                    key={entry.key}
                    type="button"
                    aria-current={entry.key === tab.key ? 'page' : undefined}
                    onClick={() => openTab(entry.key)}
                    className={`block w-full rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${entry.key === tab.key ? 'bg-accent-soft text-accent' : 'text-ink-soft hover:bg-canvas hover:text-ink'}`}
                  >
                    {entry.label}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </nav>

        <div className="min-w-0 space-y-6">
          {tab.key === 'websites' ? (
            <WorkWebsitesPanel workId={item.id} onSaved={refresh} onDirty={onDirty} />
          ) : (
            <WorkTabPanel key={tab.key} tab={tab} work={item} onSaved={refresh} onDirty={onDirty} />
          )}
          {tab.key === 'basics' && (
            <FormCard
              title="Case studies about this project"
              text="Its Work page lists them, and each one links back here. Pick the project in a case study's Basic tab."
            >
              {item.caseStudies?.length ? (
                <ul className="divide-y divide-line rounded-2xl border border-line">
                  {item.caseStudies.map((cs) => (
                    <li key={cs.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                      <span className="min-w-0">
                        <span className="block font-medium break-words text-ink">
                          {cs.client}: {cs.headline}
                        </span>
                        <span className="block font-mono text-xs break-all text-ink-faint">
                          /case-studies/{cs.slug}
                        </span>
                      </span>
                      <span className="flex items-center gap-2">
                        <Badge tone={cs.status === 'published' ? 'green' : 'gray'}>
                          {cs.status === 'published' ? 'Live' : 'Draft'}
                        </Badge>
                        <Link
                          href={`/case-studies/edit?id=${cs.id}`}
                          className="text-sm font-medium text-accent hover:underline"
                        >
                          Open
                        </Link>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-soft">
                  None yet. Open a case study, and in its Basic tab pick this project under Project (Work
                  item).
                </p>
              )}
            </FormCard>
          )}
          {tab.key === 'basics' && (
            <DeleteCard
              title="Delete this project"
              text="Its page, its lists and its website mappings will be removed. The catalog entries it picks stay. This cannot be undone."
              label="Delete project"
              confirm={`Delete ${item.title}? Its page and website mappings will be removed too. This cannot be undone.`}
              deleting={remove.isPending}
              onDelete={() => remove.mutate()}
            />
          )}
        </div>
      </div>
    </div>
  );
}
