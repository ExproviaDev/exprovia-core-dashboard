'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useRef } from 'react';
import { DeleteCard, LoadError } from '@/components/FormPage';
import { Badge, Button, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { fmtDate, fmtDay } from '@/lib/format';
import { showApiError } from '@/lib/formErrors';
import { useLeaveGuard } from '@/lib/useLeaveGuard';
import { useUrlState } from '@/lib/useUrlState';
import { daysUntil } from '@/schemas/career';
import { DEPARTMENTS_KEY } from '../departments/DepartmentDrawer';
import { JOB_STATUS_LABEL, type Department, type JobEditorData } from '../types';
import { TabFormPanel } from '../TabFormPanel';
import { TabNav } from '../TabNav';
import { JobWebsitesPanel } from './JobWebsitesPanel';
import { TABS, WEBSITES_TAB, tabByKey } from './tabs';

const GROUPS = ['The job', 'The page', 'Form & websites'] as const;
const ALL_TABS = [...TABS, WEBSITES_TAB];
/** main field name → its label and tab, to say what a publish refusal is about */
const FIELD_AT = new Map(
  TABS.flatMap((t) => (t.main ?? []).map((f) => [f.name, { label: f.label, tab: t }] as const)),
);

const LEAVE = 'This tab has changes that are not saved. Leave without saving?';

/** What the website does with this job now, in one line */
function liveLine(j: JobEditorData) {
  if (j.status === 'draft') return 'A draft: no website shows it.';
  if (j.status === 'archived') return 'Archived: no website shows it.';
  if (j.status === 'closed')
    return j.closedReason === 'expired'
      ? `Closed on its own after its closing date (${fmtDay(j.closesAt)}). It takes no applications.`
      : 'Closed: it takes no applications and no website shows it.';
  if (!j.siteIds.length) return 'Live, but on no website yet: tick one under Websites.';
  if (!j.closesAt) return 'Live and taking applications, with no closing date.';
  const d = daysUntil(j.closesAt);
  if (d < 0) return 'Its closing date has passed: it takes no applications and is closed on its own shortly.';
  return d === 0
    ? 'Live: today is the last day to apply (UTC).'
    : `Live: applications close in ${d} day${d === 1 ? '' : 's'} (after ${fmtDay(j.closesAt)}).`;
}

export function JobEditor({ id }: { id: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { sp, update } = useUrlState();
  const tabKey = sp.get('tab');
  const tab = tabByKey(tabKey);
  const isWebsites = tabKey === WEBSITES_TAB.key;
  const current = isWebsites ? WEBSITES_TAB.key : (tab ?? TABS[0]!).key;
  const key = ['career-job', id];
  const job = useQuery({ queryKey: key, queryFn: () => api.get<JobEditorData>(`/careers/jobs/${id}`) });
  const departments = useQuery({
    queryKey: DEPARTMENTS_KEY,
    queryFn: () => api.get<Department[]>('/careers/departments'),
  });

  // unsaved changes in the open tab: ask before switching tabs or leaving the page
  const dirty = useRef(false);
  const onDirty = useCallback((d: boolean) => {
    dirty.current = d;
  }, []);
  useLeaveGuard(() => dirty.current, LEAVE);
  const openTab = (k: string) => {
    if (k === current || (dirty.current && !window.confirm(LEAVE))) return;
    dirty.current = false;
    update({ tab: k === TABS[0]!.key ? undefined : k });
  };

  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: key }),
      qc.invalidateQueries({ queryKey: ['list', '/careers/jobs'] }),
      qc.invalidateQueries({ queryKey: DEPARTMENTS_KEY }),
    ]);

  const act = useMutation({
    mutationFn: (path: 'publish' | 'close' | 'unpublish' | 'archive' | 'duplicate') =>
      api.post<{ id: string; title: string }>(
        `/careers/jobs/${id}/${path}`,
        path === 'duplicate' ? {} : undefined,
      ),
    onSuccess: async (data, path) => {
      await refresh();
      if (path === 'duplicate') {
        toast({ tone: 'green', message: `${data.title} was made as a draft` });
        router.push(`/careers/edit?id=${data.id}`);
        return;
      }
      const done = {
        publish: 'The job is live on its websites',
        close: 'The job was closed: it takes no more applications',
        unpublish: 'The job is a draft again',
        archive: 'The job was archived',
      };
      toast({ tone: 'green', message: done[path] });
    },
    onError: (err) => {
      // publish: name each box to fill in, and open the tab of the first
      const at =
        err instanceof ApiError && err.status === 400 ? err.details.map((d) => FIELD_AT.get(d.path)) : [];
      if (!at.length || at.some((x) => !x)) return showApiError(err);
      const list = at.map((x) => `${x!.label} (${x!.tab.label})`).join(', ');
      toast({ tone: 'red', title: 'Not published', message: `Fill these in first: ${list}.` });
      // unsaved changes in the open tab stay: no jump then
      if (!dirty.current) update({ tab: at[0]!.tab.key === TABS[0]!.key ? undefined : at[0]!.tab.key });
    },
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/careers/jobs/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['list', '/careers/jobs'] });
      qc.removeQueries({ queryKey: key });
      toast({ tone: 'green', message: `${job.data?.title ?? 'The job'} was deleted` });
      router.push('/careers');
    },
    onError: (err) => showApiError(err),
  });

  if (job.isPending)
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  if (job.isError)
    return (
      <LoadError
        error={job.error}
        noun="job"
        backHref="/careers"
        backLabel="All jobs"
        retrying={job.isFetching}
        onRetry={() => job.refetch()}
      />
    );

  const j = job.data;
  const live = j.status === 'published';
  const options = { departmentId: (departments.data ?? []).map((d) => ({ value: d.id, label: d.label })) };
  const busy = (p: string) => act.isPending && act.variables === p;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          href="/careers"
          className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
        >
          ← All jobs
        </Link>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 space-y-2">
            <h1 className="text-2xl font-bold tracking-tight break-words text-ink sm:text-3xl">{j.title}</h1>
            <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
              <Badge tone={live ? 'green' : j.status === 'closed' ? 'red' : 'gray'}>
                {JOB_STATUS_LABEL[j.status]}
              </Badge>
              {j.urgent && <Badge tone="blue">Hiring fast</Badge>}
              <span className="font-mono text-xs break-all">/careers/{j.slug}</span>
              <span>· Last changed {fmtDate(j.updatedAt)}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {live ? (
              <Button variant="primary" loading={busy('close')} onClick={() => act.mutate('close')}>
                Close applications
              </Button>
            ) : (
              <Button variant="primary" loading={busy('publish')} onClick={() => act.mutate('publish')}>
                {j.status === 'draft' ? 'Publish' : 'Publish again'}
              </Button>
            )}
            {live && (
              <Button loading={busy('unpublish')} onClick={() => act.mutate('unpublish')}>
                Back to draft
              </Button>
            )}
            {j.status !== 'archived' && (
              <Button loading={busy('archive')} onClick={() => act.mutate('archive')}>
                Archive
              </Button>
            )}
            <Button loading={busy('duplicate')} onClick={() => act.mutate('duplicate')}>
              Duplicate
            </Button>
          </div>
        </div>
        <p className="text-sm text-ink-soft">{liveLine(j)}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <TabNav tabs={ALL_TABS} groups={GROUPS} current={current} onOpen={openTab} label="Part of the job" />

        <div className="min-w-0 space-y-6">
          {/* key: a new tab gets a fresh form */}
          {isWebsites ? (
            <JobWebsitesPanel
              key="websites"
              jobId={j.id}
              saved={j.siteIds}
              onSaved={refresh}
              onDirty={onDirty}
            />
          ) : (
            <TabFormPanel
              key={current}
              tab={tab ?? TABS[0]!}
              data={j}
              base={`/careers/jobs/${j.id}`}
              options={options}
              onSaved={refresh}
              onDirty={onDirty}
            />
          )}
          {current === TABS[0]!.key && j.status === 'draft' && !j.publishedAt && (
            <DeleteCard
              title="Delete this draft"
              text="It was never published, so it can be deleted. A job that was live can only be archived."
              label="Delete draft"
              confirm={`Delete ${j.title}? This cannot be undone.`}
              deleting={remove.isPending}
              onDelete={() => remove.mutate()}
            />
          )}
        </div>
      </div>
    </div>
  );
}
