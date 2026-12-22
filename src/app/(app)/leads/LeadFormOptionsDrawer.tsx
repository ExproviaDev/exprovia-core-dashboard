'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { TagsInput } from '@/components/TagsInput';
import { Button, Field, inputClass, Spinner, Switch } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import type { LeadSite } from './types';

type LeadFormSettings = {
  siteId: string;
  budgetOptions: string[];
  projectTypes: string[];
  emailRequired: boolean;
  serviceCategoryIds: string[];
  availableServices: { id: string; name: string }[];
};
type SiteDraft = Pick<
  LeadFormSettings,
  'budgetOptions' | 'projectTypes' | 'emailRequired' | 'serviceCategoryIds'
>;

const hasDuplicate = (list: string[]) => new Set(list.map((x) => x.toLowerCase())).size !== list.length;

export function LeadFormOptionsDrawer({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const hiding = useRef(false);
  const qc = useQueryClient();
  const sites = useQuery({ queryKey: ['lead-sites'], queryFn: () => api.get<LeadSite[]>('/leads/sites') });
  const [selectedSiteId, setSelectedSiteId] = useState('');
  const [drafts, setDrafts] = useState<Record<string, SiteDraft>>({});
  const siteId = selectedSiteId || sites.data?.[0]?.id || '';

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    hiding.current = false;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (!dialog.open) return;
      hiding.current = true;
      dialog.close();
    };
  }, []);

  const settings = useQuery({
    queryKey: ['lead-form-settings', siteId],
    queryFn: () => api.get<LeadFormSettings>(`/leads/form-options/${siteId}`),
    enabled: !!siteId,
  });
  const siteDraft = drafts[siteId];
  const budgetOptions = siteDraft?.budgetOptions ?? settings.data?.budgetOptions ?? [];
  const serviceCategoryIds = siteDraft?.serviceCategoryIds ?? settings.data?.serviceCategoryIds ?? [];
  const projectTypes = siteDraft?.projectTypes ?? settings.data?.projectTypes ?? [];
  const emailRequired = siteDraft?.emailRequired ?? settings.data?.emailRequired ?? true;
  const availableServices = settings.data?.availableServices ?? [];
  const updateDraft = (value: Partial<SiteDraft>) =>
    setDrafts((current) => ({
      ...current,
      [siteId]: { budgetOptions, projectTypes, emailRequired, serviceCategoryIds, ...value },
    }));

  const duplicateAt = budgetOptions.findIndex(
    (option, index) =>
      budgetOptions.findIndex((item) => item.toLowerCase() === option.toLowerCase()) !== index,
  );
  const hasReservedOption = budgetOptions.some((option) => option.toLowerCase() === 'not sure yet');
  const projectTypesError =
    projectTypes.length > 20
      ? 'Add no more than 20 project types.'
      : hasDuplicate(projectTypes)
        ? 'Project types must be unique.'
        : projectTypes.some((x) => x.length > 100)
          ? 'Keep each project type under 100 characters.'
          : undefined;
  const invalidOptions = duplicateAt >= 0 || hasReservedOption;
  const dirty =
    JSON.stringify(budgetOptions) !== JSON.stringify(settings.data?.budgetOptions ?? []) ||
    JSON.stringify(projectTypes) !== JSON.stringify(settings.data?.projectTypes ?? []) ||
    emailRequired !== (settings.data?.emailRequired ?? true) ||
    JSON.stringify(serviceCategoryIds) !== JSON.stringify(settings.data?.serviceCategoryIds ?? []);

  const save = useMutation({
    mutationFn: () =>
      api.put<LeadFormSettings>(`/leads/form-options/${siteId}`, {
        budgetOptions,
        projectTypes,
        emailRequired,
        serviceCategoryIds,
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['lead-form-settings', siteId] });
      toast({ tone: 'green', message: 'Lead form options saved.' });
      onClose();
    },
    onError: (error) => showApiError(error),
  });

  return (
    <dialog
      ref={ref}
      aria-labelledby="lead-form-options-title"
      onCancel={(event) => {
        if (event.target !== ref.current) return;
        event.preventDefault();
        onClose();
      }}
      onClose={(event) => {
        if (event.target !== ref.current || hiding.current || ref.current?.open) return;
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className="my-0 mr-0 ml-auto h-full max-h-none w-full max-w-xl border-l border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (budgetOptions.length <= 20 && !invalidOptions && !projectTypesError) save.mutate();
        }}
        className="flex h-full flex-col"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line p-5">
          <div className="min-w-0">
            <h2 id="lead-form-options-title" className="text-lg font-semibold">
              Lead form options
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              Set what each website’s lead form asks: services, project types, budgets and the email.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-faint transition hover:bg-canvas hover:text-ink focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              className="size-5"
              aria-hidden
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {sites.isPending ? (
            <div className="flex justify-center py-8">
              <Spinner />
            </div>
          ) : sites.isError ? (
            <div role="alert" className="space-y-3 rounded-2xl border border-line p-4 text-sm text-danger">
              <p>Could not load websites. {sites.error.message}</p>
              <Button onClick={() => sites.refetch()} loading={sites.isFetching}>
                Try again
              </Button>
            </div>
          ) : sites.data.length === 0 ? (
            <p className="rounded-2xl border border-line p-4 text-sm text-ink-soft">
              Add a website before configuring its lead form.
            </p>
          ) : (
            <>
              <Field label="Website">
                {(id) => (
                  <select
                    id={id}
                    className={inputClass}
                    value={siteId}
                    onChange={(event) => setSelectedSiteId(event.target.value)}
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
                <div
                  role="alert"
                  className="space-y-3 rounded-2xl border border-line p-4 text-sm text-danger"
                >
                  <p>Could not load this website’s lead form options. {settings.error.message}</p>
                  <Button onClick={() => settings.refetch()} loading={settings.isFetching}>
                    Try again
                  </Button>
                </div>
              ) : (
                <>
                  <fieldset className="space-y-3 rounded-2xl border border-line p-4">
                    <legend className="px-1 text-sm font-semibold text-ink">Service categories</legend>
                    <p className="text-xs text-ink-faint">
                      Choose the published service categories mapped to this website. “Not sure yet” is always
                      included.
                    </p>
                    {availableServices.length ? (
                      <div className="space-y-2">
                        {availableServices.map((service) => (
                          <label
                            key={service.id}
                            className="flex items-center gap-3 rounded-xl border border-line p-3"
                          >
                            <input
                              type="checkbox"
                              className="size-4 accent-accent"
                              checked={serviceCategoryIds.includes(service.id)}
                              onChange={(event) =>
                                updateDraft({
                                  serviceCategoryIds: event.target.checked
                                    ? [...serviceCategoryIds, service.id]
                                    : serviceCategoryIds.filter((id) => id !== service.id),
                                })
                              }
                            />
                            <span className="text-sm font-medium text-ink">{service.name}</span>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <p className="rounded-xl bg-canvas p-3 text-sm text-ink-soft">
                        No published service categories are mapped to this website yet.
                      </p>
                    )}
                  </fieldset>

                  <Field
                    label="Project types (optional)"
                    hint="For example WordPress, Shopify, Other. Type one and press Enter to add it, up to 20. Leave it empty and the form shows no project type."
                    error={projectTypesError}
                  >
                    {(id, describedBy) => (
                      <TagsInput
                        id={id}
                        value={projectTypes}
                        onChange={(list) => updateDraft({ projectTypes: list })}
                        max={20}
                        placeholder="Type and press Enter"
                        describedBy={describedBy}
                        invalid={!!projectTypesError}
                      />
                    )}
                  </Field>

                  <Field
                    label="Budget options"
                    hint="Type a budget and press Enter to add it. Up to 20 options. “Not sure yet” is always included automatically."
                    error={
                      budgetOptions.length > 20
                        ? 'Add no more than 20 budget options.'
                        : hasReservedOption
                          ? '“Not sure yet” is added automatically.'
                          : duplicateAt >= 0
                            ? 'Budget options must be unique.'
                            : undefined
                    }
                  >
                    {(id, describedBy) => (
                      <TagsInput
                        id={id}
                        value={budgetOptions}
                        onChange={(options) => updateDraft({ budgetOptions: options })}
                        max={20}
                        placeholder="Type and press Enter"
                        describedBy={describedBy}
                        invalid={invalidOptions || budgetOptions.length > 20}
                      />
                    )}
                  </Field>

                  <div className="space-y-1 rounded-2xl border border-line p-4">
                    <Switch
                      label="Email is required"
                      checked={emailRequired}
                      onChange={(event) => updateDraft({ emailRequired: event.target.checked })}
                    />
                    <p className="text-xs text-ink-faint">
                      Turn off for a portfolio you share on Fiverr or Upwork: visitors can then send the form
                      without an email.
                    </p>
                  </div>
                </>
              )}
            </>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line p-4">
          <p className="text-sm text-ink-soft" aria-live="polite">
            {dirty ? 'You have unsaved changes.' : 'No changes yet.'}
          </p>
          <div className="flex gap-2">
            <Button onClick={onClose}>Cancel</Button>
            <Button
              type="submit"
              variant="primary"
              loading={save.isPending}
              disabled={
                !dirty ||
                invalidOptions ||
                !!projectTypesError ||
                budgetOptions.length > 20 ||
                settings.isPending ||
                sites.isPending ||
                sites.isError ||
                !sites.data?.length
              }
            >
              Save changes
            </Button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
