'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { LoadError } from '@/components/FormPage';
import { Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { useUrlState } from '@/lib/useUrlState';
import { QUESTIONS_FIELD } from '../editor/tabs';
import { TabFormPanel, type EditorTab } from '../TabFormPanel';
import { TabNav } from '../TabNav';
import { CareerSiteSelect, useCareerSite } from '../useCareerSite';
import { useTabGuard } from '../useTabGuard';
import { ConsentPanel } from './ConsentPanel';
import { FormFieldsPanel } from './FormFieldsPanel';
import type { CareerFormData } from './types';

const GROUPS = ['The form', 'Consent', 'Settings'] as const;
const mb = (bytes: number) => `${Math.round(bytes / 1024 / 1024)} MB`;

const TEXTS: EditorTab<CareerFormData> = {
  key: 'texts',
  label: 'Texts',
  group: 'The form',
  text: 'The CV box and the thank-you message after sending.',
  main: [
    { kind: 'text', name: 'cvLabel', label: 'CV label', placeholder: 'Your CV' },
    { kind: 'text', name: 'cvHint', label: 'CV hint', placeholder: 'PDF or Word, up to 5 MB' },
    { kind: 'text', name: 'successTitle', label: 'Thank-you title', wide: true },
    { kind: 'textarea', name: 'successText', label: 'Thank-you text', wide: true, rows: 3 },
  ],
};
const QUESTIONS: EditorTab<CareerFormData> = {
  key: 'questions',
  label: 'Questions',
  group: 'The form',
  text: "Questions on every application of this website, before a job's own questions.",
  list: { path: 'questions', read: (d) => d.questions, field: QUESTIONS_FIELD },
};
const SETTINGS: EditorTab<CareerFormData> = {
  key: 'settings',
  label: 'Settings',
  group: 'Settings',
  text: 'Who hears about a new application, and if people may apply without a job.',
  main: [
    {
      kind: 'text',
      name: 'hiringEmail',
      label: 'Hiring email',
      wide: true,
      placeholder: 'jobs@example.com',
      hint: 'Hears about every new application, and gets the replies to our emails. The website never shows it.',
    },
    { kind: 'checkbox', name: 'openApplications', label: 'Take applications without a job' },
  ],
};
const TABS = [
  TEXTS,
  { key: 'fields', label: 'Fields', group: 'The form' },
  QUESTIONS,
  { key: 'consent', label: 'Consent', group: 'Consent' },
  SETTINGS,
] as const;

/** /careers/form?site=&tab= — the application form of one website */
export default function CareerFormEditor() {
  const qc = useQueryClient();
  const { sp, update } = useUrlState();
  const { sites, site, pick } = useCareerSite();
  const { onDirty, guard } = useTabGuard();
  const current = TABS.find((t) => t.key === sp.get('tab'))?.key ?? 'texts';
  const key = ['career-form', site?.id];
  const form = useQuery({
    queryKey: key,
    queryFn: () => api.get<CareerFormData>(`/careers/form/${site!.id}`),
    enabled: !!site,
  });
  const refresh = () => qc.invalidateQueries({ queryKey: key });

  const header = (
    <div className="space-y-3">
      <Link href="/careers" className="inline-flex text-sm font-medium text-ink-soft hover:text-accent">
        ← All jobs
      </Link>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Application form</h1>
          <p className="max-w-2xl text-ink-soft">
            The form under every job and the open application. Each tab saves on its own.
          </p>
        </div>
        {sites.data && site && (
          <CareerSiteSelect sites={sites.data} value={site.id} onChange={(id) => guard(() => pick(id))} />
        )}
      </div>
    </div>
  );

  const failed = sites.isError ? sites : form.isError ? form : null;
  if (failed)
    return (
      <div className="space-y-6">
        {header}
        <LoadError
          error={failed.error}
          noun="application form"
          backHref="/careers"
          backLabel="All jobs"
          retrying={failed.isFetching}
          onRetry={() => failed.refetch()}
        />
      </div>
    );
  if (!form.data || !site)
    return (
      <div className="space-y-6">
        {header}
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      </div>
    );

  const f = form.data;
  const base = `/careers/form/${site.id}`;
  const panelKey = `${site.id}:${current}`;
  return (
    <div className="space-y-6">
      {header}
      <p className="text-sm text-ink-soft">
        {!f.saved && `${site.name} has no application form yet: save a tab to make it. `}
        The CV is always required: one {f.cv.types.join(', ')} file, up to {mb(f.cv.maxBytes)}. This rule is
        fixed in code.
      </p>
      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <TabNav
          tabs={TABS}
          groups={GROUPS}
          current={current}
          onOpen={(k) => k !== current && guard(() => update({ tab: k === 'texts' ? undefined : k }))}
          label="Part of the form"
        />
        <div className="min-w-0">
          {current === 'fields' ? (
            <FormFieldsPanel
              key={panelKey}
              siteId={site.id}
              fields={f.fields}
              onSaved={refresh}
              onDirty={onDirty}
            />
          ) : current === 'consent' ? (
            <ConsentPanel
              key={`${panelKey}:${f.consent?.id ?? 'none'}`}
              siteId={site.id}
              current={f.consent}
              history={f.consentHistory}
              onSaved={refresh}
              onDirty={onDirty}
            />
          ) : (
            <TabFormPanel
              key={panelKey}
              tab={current === 'questions' ? QUESTIONS : current === 'settings' ? SETTINGS : TEXTS}
              data={f}
              base={base}
              options={{}}
              onSaved={refresh}
              onDirty={onDirty}
            />
          )}
        </div>
      </div>
    </div>
  );
}
