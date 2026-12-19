'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { headerLinkClass } from '@/components/CategoriesLink';
import { DataTable } from '@/components/DataTable';
import { Badge, inputClass } from '@/components/ui';
import { api } from '@/lib/api';
import { fmtDate, fmtDay } from '@/lib/format';
import { isUuid } from '@/lib/listParams';
import { useUrlState } from '@/lib/useUrlState';
import { daysUntil } from '@/schemas/career';
import { DEPARTMENTS_KEY } from './departments/DepartmentDrawer';
import { JOB_STATUS_LABEL, type Department, type JobRow, type JobStatus } from './types';

const linkButton =
  'inline-flex w-full min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none sm:w-auto';

const STATUSES = Object.keys(JOB_STATUS_LABEL) as JobStatus[];
const isStatus = (v: string): v is JobStatus => (STATUSES as string[]).includes(v);
const TONE: Record<JobStatus, 'green' | 'gray' | 'blue' | 'red'> = {
  published: 'green',
  draft: 'gray',
  closed: 'red',
  archived: 'gray',
};

/** "Closes in 5 days" / "Closes today" / "Auto-closed" for the list */
function closingText(j: JobRow) {
  if (j.status === 'closed')
    return j.closedReason === 'expired' ? 'Closed after its closing date' : 'Closed by hand';
  if (!j.closesAt) return 'No closing date';
  const d = daysUntil(j.closesAt);
  if (d < 0) return `Closing date passed (${fmtDay(j.closesAt)})`;
  return d === 0 ? 'Closes today' : `Closes in ${d} day${d === 1 ? '' : 's'}`;
}

export default function CareersPage() {
  const router = useRouter();
  const { sp, update } = useUrlState();
  const departments = useQuery({
    queryKey: DEPARTMENTS_KEY,
    queryFn: () => api.get<Department[]>('/careers/departments'),
  });
  const departmentId = sp.get('departmentId') ?? '';
  const status = sp.get('status') ?? '';
  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Careers</h1>
          <p className="max-w-2xl text-ink-soft">
            Job posts for the careers page. A job shows on its websites while it is live and before its
            closing date. Click one to change it.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
          <Link href="/careers/applications" className={headerLinkClass}>
            Applications
          </Link>
          <Link href="/careers/content" className={headerLinkClass}>
            Careers page
          </Link>
          <Link href="/careers/form" className={headerLinkClass}>
            Application form
          </Link>
          <Link href="/careers/departments" className={headerLinkClass}>
            Departments
          </Link>
        </div>
      </header>
      <DataTable<JobRow>
        path="/careers/jobs"
        filters={['departmentId', 'status']}
        mapParams={(p) => ({
          ...p,
          departmentId: isUuid(String(p.departmentId)) ? p.departmentId : undefined,
          status: isStatus(String(p.status)) ? p.status : undefined,
        })}
        noun={['job', 'jobs']}
        searchPlaceholder="Search by title or slug"
        onRowClick={(j) => router.push(`/careers/edit?id=${j.id}`)}
        rowLabel={(j) => `Edit ${j.title}`}
        emptyText={departmentId || status ? 'No jobs match these filters.' : 'No jobs yet.'}
        toolbar={
          <>
            <select
              aria-label="Show jobs in department"
              value={isUuid(departmentId) ? departmentId : ''}
              onChange={(e) => update({ departmentId: e.target.value, page: undefined })}
              className={`${inputClass} w-full sm:w-52`}
            >
              <option value="">All departments</option>
              {departments.data?.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
            <select
              aria-label="Show jobs by status"
              value={isStatus(status) ? status : ''}
              onChange={(e) => update({ status: e.target.value, page: undefined })}
              className={`${inputClass} w-full sm:w-44`}
            >
              <option value="">All but archived</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {JOB_STATUS_LABEL[s]}
                </option>
              ))}
            </select>
            <Link
              href="/careers/new"
              className={`${linkButton} bg-primary text-on-primary shadow-md shadow-primary-strong/30 hover:bg-primary-hover`}
            >
              <span aria-hidden className="text-lg leading-none">
                +
              </span>
              Add job
            </Link>
          </>
        }
        columns={[
          {
            key: 'title',
            label: 'Job',
            render: (j) => (
              <span className="min-w-0">
                <strong className="block break-words">
                  {j.title}
                  {j.urgent && (
                    <span className="ml-2 align-middle">
                      <Badge tone="blue">Hiring fast</Badge>
                    </span>
                  )}
                </strong>
                <small className="font-mono break-all text-ink-faint">/careers/{j.slug}</small>
              </span>
            ),
          },
          {
            key: 'department',
            label: 'Department',
            className: 'hidden md:table-cell',
            render: (j) => j.department,
          },
          {
            key: 'status',
            label: 'Status',
            render: (j) => (
              <span className="flex flex-col items-start gap-1">
                <Badge tone={TONE[j.status]}>{JOB_STATUS_LABEL[j.status]}</Badge>
                <small className="text-ink-faint">{closingText(j)}</small>
              </span>
            ),
          },
          {
            key: 'sites',
            label: 'Websites',
            className: 'hidden lg:table-cell',
            render: (j) =>
              j.siteIds.length
                ? `${j.siteIds.length} website${j.siteIds.length === 1 ? '' : 's'}`
                : 'None yet',
          },
          {
            key: 'updatedAt',
            label: 'Updated',
            className: 'hidden lg:table-cell',
            render: (j) => fmtDate(j.updatedAt),
          },
        ]}
      />
    </div>
  );
}
