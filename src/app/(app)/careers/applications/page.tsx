'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { headerLinkClass } from '@/components/CategoriesLink';
import { DataTable } from '@/components/DataTable';
import { inputClass } from '@/components/ui';
import { api } from '@/lib/api';
import { downloadApplications } from '@/lib/download';
import { fmtDate } from '@/lib/format';
import { showApiError } from '@/lib/formErrors';
import { isUuid } from '@/lib/listParams';
import { useUrlState } from '@/lib/useUrlState';
import {
  APPLICATION_FILTERS,
  APPLICATION_STATUS,
  applicationFilters,
  toApplicationQuery,
} from '@/schemas/careerApplication';
import { ExportMenu, type ExportType } from '../../leads/ExportMenu';
import { ApplicationDrawer } from './ApplicationDrawer';
import {
  OPEN_LABEL,
  STATUS_LABEL,
  StatusBadge,
  type ApplicationJob,
  type ApplicationRow,
  type Reviewer,
} from './types';

const label = 'block text-xs font-medium text-ink-soft';

/** /careers/applications — everyone who applied; ?id= opens one */
export default function ApplicationsPage() {
  const { sp, update } = useUrlState();
  const [exporting, setExporting] = useState(false);
  const jobs = useQuery({
    queryKey: ['application-jobs'],
    queryFn: () => api.get<ApplicationJob[]>('/careers/applications/jobs'),
  });
  const reviewers = useQuery({
    queryKey: ['career-reviewers'],
    queryFn: () => api.get<Reviewer[]>('/careers/reviewers'),
  });
  const f = applicationFilters.safeParse(Object.fromEntries(sp));
  const raw = (k: string) => sp.get(k) ?? '';
  const set = (k: string, v: string) => update({ [k]: v || undefined, page: undefined });
  const openId = raw('id');
  const filtered = APPLICATION_FILTERS.some((k) => sp.get(k)) || !!sp.get('q');

  async function exportAs(type: ExportType) {
    setExporting(true);
    try {
      await downloadApplications(
        toApplicationQuery({
          ...Object.fromEntries(APPLICATION_FILTERS.map((k) => [k, sp.get(k) ?? undefined])),
          q: sp.get('q') ?? undefined,
        }),
        type,
      );
    } catch (err) {
      showApiError(err);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <Link href="/careers" className="text-sm font-semibold text-accent hover:underline">
            ← All jobs
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Applications</h1>
          <p className="text-ink-soft">Everyone who applied on the website, newest first.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link href="/careers/applications/templates" className={headerLinkClass}>
            Email templates
          </Link>
          <ExportMenu onPick={exportAs} loading={exporting} disabled={!f.success} />
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3 rounded-3xl border border-line bg-surface p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <label className="space-y-1">
          <span className={label}>Job</span>
          <select
            className={inputClass}
            // the options load later than the page: until then show "All", or the URL value is lost
            value={!jobs.data ? '' : raw('kind') === 'open' ? 'open' : raw('jobId')}
            disabled={!jobs.data}
            onChange={(e) => {
              const open = e.target.value === 'open';
              update({
                kind: open ? 'open' : undefined,
                jobId: open ? undefined : e.target.value,
                page: undefined,
              });
            }}
          >
            <option value="">{jobs.isPending ? 'Loading…' : 'All jobs'}</option>
            {jobs.data?.map((j) => (
              <option key={j.jobId ?? 'open'} value={j.jobId ?? 'open'}>
                {j.title ?? OPEN_LABEL} ({j.count})
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className={label}>Status</span>
          <select
            className={inputClass}
            value={raw('status')}
            onChange={(e) => set('status', e.target.value)}
          >
            <option value="">All</option>
            {APPLICATION_STATUS.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className={label}>Reviewer</span>
          <select
            className={inputClass}
            value={reviewers.data ? raw('assignedTo') : ''}
            disabled={!reviewers.data}
            onChange={(e) => set('assignedTo', e.target.value)}
          >
            <option value="">{reviewers.isPending ? 'Loading…' : 'Everyone'}</option>
            <option value="none">Nobody yet</option>
            {reviewers.data?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className={label}>From</span>
          <input
            type="date"
            className={inputClass}
            value={raw('from')}
            max={raw('to') || undefined}
            onChange={(e) => set('from', e.target.value)}
          />
        </label>
        <label className="space-y-1">
          <span className={label}>To</span>
          <input
            type="date"
            className={inputClass}
            value={raw('to')}
            min={raw('from') || undefined}
            aria-invalid={!f.success || undefined}
            aria-describedby={f.success ? undefined : 'to-error'}
            onChange={(e) => set('to', e.target.value)}
          />
          {!f.success && (
            <span id="to-error" role="alert" className="block text-sm text-danger">
              {f.error.issues[0]?.message}
            </span>
          )}
        </label>
      </div>

      <DataTable<ApplicationRow>
        path="/careers/applications"
        filters={APPLICATION_FILTERS}
        mapParams={toApplicationQuery}
        enabled={f.success}
        searchPlaceholder="Search name, email or reference"
        noun={['application', 'applications']}
        emptyText={filtered ? 'No applications match these filters.' : 'No applications yet.'}
        onRowClick={(a) => update({ id: a.id })}
        rowLabel={(a) => `Open the application of ${a.fullName}`}
        columns={[
          {
            key: 'fullName',
            label: 'Applicant',
            render: (a) => (
              <span className="block min-w-0">
                <span className="block font-medium break-words text-ink">{a.fullName}</span>
                <span className="block font-mono text-xs text-ink-faint">{a.reference}</span>
              </span>
            ),
          },
          {
            key: 'jobTitle',
            label: 'Job',
            className: 'hidden sm:table-cell',
            render: (a) => a.jobTitle ?? <span className="text-ink-soft">{OPEN_LABEL}</span>,
          },
          { key: 'status', label: 'Status', render: (a) => <StatusBadge s={a.status} /> },
          {
            key: 'rating',
            label: 'Rating',
            className: 'hidden md:table-cell',
            render: (a) => (a.rating ? `${a.rating} / 5` : '—'),
          },
          {
            key: 'assignedName',
            label: 'Reviewer',
            className: 'hidden lg:table-cell',
            render: (a) => a.assignedName ?? '—',
          },
          {
            key: 'createdAt',
            label: 'Applied',
            className: 'hidden md:table-cell',
            render: (a) => <span className="whitespace-nowrap text-ink-soft">{fmtDate(a.createdAt)}</span>,
          },
        ]}
      />

      {isUuid(openId) && (
        <ApplicationDrawer
          key={openId}
          id={openId}
          reviewers={reviewers.data ?? []}
          onClose={() => update({ id: undefined })}
        />
      )}
    </div>
  );
}
