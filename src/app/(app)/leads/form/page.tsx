'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { FormActions, FormCard, LoadError } from '@/components/FormPage';
import { Field, inputClass, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import type { LeadSite } from '../types';

type LeadFormSettings = { siteId: string; budgetOptions: string[] };

export default function LeadFormSettingsPage() {
  const qc = useQueryClient();
  const sites = useQuery({ queryKey: ['lead-sites'], queryFn: () => api.get<LeadSite[]>('/leads/sites') });
  const [selectedSiteId, setSelectedSiteId] = useState('');
  const [budgetDraft, setBudgetDraft] = useState<{ siteId: string; lines: string } | null>(null);
  const siteId = selectedSiteId || sites.data?.[0]?.id || '';

  const settings = useQuery({
    queryKey: ['lead-form-settings', siteId],
    queryFn: () => api.get<LeadFormSettings>(`/leads/form-options/${siteId}`),
    enabled: !!siteId,
  });
  const budgetLines =
    budgetDraft?.siteId === siteId
      ? budgetDraft.lines
      : settings.data?.siteId === siteId
        ? settings.data.budgetOptions.join('\n')
        : '';

  const budgetOptions = budgetLines
    .split('\n')
    .map((option) => option.trim())
    .filter(Boolean);
  const dirty = JSON.stringify(budgetOptions) !== JSON.stringify(settings.data?.budgetOptions ?? []);
  const save = useMutation({
    mutationFn: () => api.put<LeadFormSettings>(`/leads/form-options/${siteId}`, { budgetOptions }),
    onSuccess: async (row) => {
      await qc.invalidateQueries({ queryKey: ['lead-form-settings', siteId] });
      setBudgetDraft({ siteId: row.siteId, lines: row.budgetOptions.join('\n') });
      toast({ tone: 'green', message: 'Lead form budget options saved.' });
    },
    onError: (err) => showApiError(err),
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (budgetOptions.length <= 20) save.mutate();
      }}
      className="space-y-6"
    >
      <header className="space-y-2">
        <Link href="/leads" className="inline-flex text-sm font-medium text-ink-soft hover:text-accent">
          ← All leads
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Lead form options</h1>
        <p className="text-ink-soft">
          Set the budget choices for each website. Main service choices are managed from Services → Main
          services.
        </p>
      </header>

      <FormCard
        title="Website and budget choices"
        text="Add one budget option per line, in the order visitors should see them."
      >
        {sites.isPending ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : sites.isError ? (
          <LoadError
            error={sites.error}
            noun="websites"
            backHref="/leads"
            backLabel="All leads"
            retrying={sites.isFetching}
            onRetry={() => sites.refetch()}
          />
        ) : sites.data.length ? (
          <div className="space-y-5">
            <Field label="Website">
              {(id) => (
                <select
                  id={id}
                  className={inputClass}
                  value={siteId}
                  onChange={(event) => {
                    setSelectedSiteId(event.target.value);
                  }}
                >
                  {sites.data.map((site) => (
                    <option key={site.id} value={site.id}>
                      {site.name}
                      {site.isActive ? '' : ' (turned off)'}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            {settings.isPending ? (
              <div className="flex justify-center py-6">
                <Spinner />
              </div>
            ) : settings.isError ? (
              <p role="alert" className="text-sm text-danger">
                Could not load this website’s settings.{' '}
                <button className="font-semibold underline" onClick={() => settings.refetch()}>
                  Try again
                </button>
              </p>
            ) : (
              <Field
                label="Budget options"
                hint="One option per line, up to 20. “Not sure yet” is always added to the public form."
                error={budgetOptions.length > 20 ? 'Add no more than 20 budget options.' : undefined}
              >
                {(id, describedBy) => (
                  <textarea
                    id={id}
                    rows={8}
                    className={`${inputClass} resize-y`}
                    value={budgetLines}
                    onChange={(event) => setBudgetDraft({ siteId, lines: event.target.value })}
                    aria-describedby={describedBy}
                  />
                )}
              </Field>
            )}
          </div>
        ) : (
          <p className="text-sm text-ink-faint">Add a website before configuring its lead form.</p>
        )}
      </FormCard>

      <FormActions
        editing
        dirty={dirty}
        saving={save.isPending}
        saveLabel="Save budget options"
        onCancel={() => setBudgetDraft({ siteId, lines: settings.data?.budgetOptions.join('\n') ?? '' })}
      />
    </form>
  );
}
