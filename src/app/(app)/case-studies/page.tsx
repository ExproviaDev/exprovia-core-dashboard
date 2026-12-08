'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { DataTable } from '@/components/DataTable';
import { Badge, Button, inputClass } from '@/components/ui';
import { fmtDate } from '@/lib/format';
import { useUrlState } from '@/lib/useUrlState';
import { SERVICE_STATUSES } from '@/schemas/service';
import { STATUS_LABEL } from '../services/types';
import { useSiteOptions } from '../services/websites';
import { SitesLine } from '../solutions/SitesLine';
import { NewCaseStudyModal } from './NewCaseStudyModal';
import type { CaseStudyRow } from './types';

/** /case-studies — the case studies of every website */
export default function CaseStudiesPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { sp, update } = useUrlState();
  const sites = useSiteOptions();
  const [creating, setCreating] = useState(false);
  const status = sp.get('status') ?? '';

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Case studies</h1>
        <p className="max-w-2xl text-ink-soft">
          Each case study is a page at /case-studies/&lt;slug&gt;: the story of one project, phase by phase.
          Click one to change it.
        </p>
      </header>

      <DataTable<CaseStudyRow>
        path="/case-studies"
        filters={['status']}
        // a broken link (?status=x) shows everything instead of a 400
        mapParams={(p) => ({
          ...p,
          status: (SERVICE_STATUSES as readonly string[]).includes(String(p.status)) ? p.status : undefined,
        })}
        noun={['case study', 'case studies']}
        searchPlaceholder="Search by client, headline or slug"
        onRowClick={(c) => router.push(`/case-studies/edit?id=${c.id}`)}
        rowLabel={(c) => `Edit ${c.client}: ${c.headline}`}
        emptyText={
          status
            ? 'No case studies match this filter.'
            : 'No case studies yet. Press “New case study” to add the first one.'
        }
        toolbar={
          <>
            <select
              aria-label="Show case studies that are"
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
              onClick={() => setCreating(true)}
            >
              <span aria-hidden className="text-lg leading-none">
                +
              </span>
              New case study
            </Button>
          </>
        }
        columns={[
          {
            key: 'client',
            label: 'Client',
            render: (c) => (
              <span className="block max-w-xs min-w-0">
                <span className="block font-medium break-words text-ink">{c.client}</span>
                <span className="block font-mono text-xs break-all text-ink-faint">
                  /case-studies/{c.slug}
                </span>
              </span>
            ),
          },
          {
            key: 'headline',
            label: 'Headline',
            className: 'hidden md:table-cell',
            render: (c) => (
              <span className="block max-w-md min-w-0 break-words text-ink-soft">
                {c.headline}
                {c.demo && (
                  <>
                    {' '}
                    <Badge tone="gray">Demo</Badge>
                  </>
                )}
              </span>
            ),
          },
          {
            key: 'status',
            label: 'On the websites',
            render: (c) => (
              <span className="flex flex-col gap-1">
                <span>
                  <Badge tone={c.status === 'published' ? 'green' : 'gray'}>{STATUS_LABEL[c.status]}</Badge>
                </span>
                <SitesLine sites={sites.data} ids={c.siteIds} />
              </span>
            ),
          },
          {
            key: 'updatedAt',
            label: 'Last changed',
            className: 'hidden lg:table-cell',
            render: (c) => <span className="whitespace-nowrap text-ink-soft">{fmtDate(c.updatedAt)}</span>,
          },
        ]}
      />

      {creating && (
        <NewCaseStudyModal
          onClose={() => setCreating(false)}
          onCreated={(id) => {
            qc.invalidateQueries({ queryKey: ['list', '/case-studies'] });
            router.push(`/case-studies/edit?id=${id}`);
          }}
        />
      )}
    </div>
  );
}
