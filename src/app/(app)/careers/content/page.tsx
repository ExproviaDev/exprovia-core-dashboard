'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { LoadError } from '@/components/FormPage';
import { Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { useUrlState } from '@/lib/useUrlState';
import { TabFormPanel } from '../TabFormPanel';
import { TabNav } from '../TabNav';
import { CareerSiteSelect, useCareerSite } from '../useCareerSite';
import { useTabGuard } from '../useTabGuard';
import { PAGE_GROUPS, PAGE_TABS, pageTabByKey, type CareerPageData } from './tabs';

/** /careers/content?site=&tab= — the careers page of one website: /careers and the job pages' texts */
export default function CareerPageEditor() {
  const qc = useQueryClient();
  const { sp, update } = useUrlState();
  const { sites, site, pick } = useCareerSite();
  const { onDirty, guard } = useTabGuard();
  const tab = pageTabByKey(sp.get('tab')) ?? PAGE_TABS[0]!;
  const key = ['career-page', site?.id];
  const page = useQuery({
    queryKey: key,
    queryFn: () => api.get<CareerPageData>(`/careers/page/${site!.id}`),
    enabled: !!site,
  });

  const header = (
    <div className="space-y-3">
      <Link href="/careers" className="inline-flex text-sm font-medium text-ink-soft hover:text-accent">
        ← All jobs
      </Link>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Careers page</h1>
          <p className="max-w-2xl text-ink-soft">
            The texts and lists of /careers, and the headings of every job page. Each tab saves on its own.
          </p>
        </div>
        {sites.data && site && (
          <CareerSiteSelect sites={sites.data} value={site.id} onChange={(id) => guard(() => pick(id))} />
        )}
      </div>
    </div>
  );

  const failed = sites.isError ? sites : page.isError ? page : null;
  if (failed)
    return (
      <div className="space-y-6">
        {header}
        <LoadError
          error={failed.error}
          noun="careers page"
          backHref="/careers"
          backLabel="All jobs"
          retrying={failed.isFetching}
          onRetry={() => failed.refetch()}
        />
      </div>
    );
  if (!page.data)
    return (
      <div className="space-y-6">
        {header}
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      </div>
    );

  const p = page.data;
  return (
    <div className="space-y-6">
      {header}
      <p className="text-sm text-ink-soft">
        {p.saved
          ? `Last changed ${fmtDate(p.updatedAt)}.`
          : `${site?.name} has no careers page yet: the website shows none until you save a tab.`}
      </p>
      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <TabNav
          tabs={PAGE_TABS}
          groups={PAGE_GROUPS}
          current={tab.key}
          onOpen={(k) =>
            k !== tab.key && guard(() => update({ tab: k === PAGE_TABS[0]!.key ? undefined : k }))
          }
          label="Part of the careers page"
        />
        <div className="min-w-0">
          <TabFormPanel
            key={`${site?.id}:${tab.key}`}
            tab={tab}
            data={p}
            base={`/careers/page/${site!.id}`}
            options={{}}
            onSaved={() => qc.invalidateQueries({ queryKey: key })}
            onDirty={onDirty}
          />
        </div>
      </div>
    </div>
  );
}
