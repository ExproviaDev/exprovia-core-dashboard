'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { FormCard } from '@/components/FormPage';
import { Button } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { fromApi, toApi } from '@/schemas/serviceFields';
import type { ServiceEditor } from '../types';
import { CaseStudyAutofill } from './CaseStudyAutofill';
import { FieldsEditor } from './FieldsEditor';
import { headFields, type EditorTab } from './tabs';

type Values = { main: Record<string, unknown>; head: Record<string, unknown>; items: unknown[] };

/** API → this tab's form values */
function toForm(tab: EditorTab, s: ServiceEditor): Values {
  return {
    main: tab.main ? fromApi(tab.main, s) : {},
    head: tab.section ? fromApi(headFields(tab), s.sections[tab.section.key]) : {},
    items: tab.list ? (fromApi([tab.list.field], { items: tab.list.read(s) }).items as unknown[]) : [],
  };
}

/** Which part failed, so its errors land under the right inputs (main.slug, head.heading, items.2.title) */
class PartError extends Error {
  constructor(
    public prefix: 'main' | 'head' | '',
    public cause: unknown,
  ) {
    super('save failed');
  }
}
async function part<T>(prefix: PartError['prefix'], run: () => Promise<T>) {
  try {
    return await run();
  } catch (e) {
    throw new PartError(prefix, e);
  }
}

export function TabPanel({
  tab,
  service,
  options,
  onSaved,
  onDirty,
}: {
  tab: EditorTab;
  service: ServiceEditor;
  options: Record<string, { value: string; label: string }[]>;
  onSaved: () => Promise<unknown>;
  onDirty: (dirty: boolean) => void;
}) {
  const values = useMemo(() => toForm(tab, service), [tab, service]);
  // values: the form follows the service; after a save the fresh data resets it
  const form = useForm<Values>({ values });
  const { isDirty } = form.formState;
  useEffect(() => {
    onDirty(isDirty);
  }, [isDirty, onDirty]);

  const save = useMutation({
    mutationFn: async (v: Values) => {
      const base = `/services/${service.id}`;
      if (tab.main) await part('main', () => api.patch(base, toApi(tab.main!, v.main)));
      if (tab.section)
        await part('head', () =>
          api.put(`${base}/sections/${tab.section!.key}`, toApi(headFields(tab), v.head)),
        );
      if (tab.list)
        await part('', () =>
          api.put(`${base}/${tab.list!.path}`, toApi([tab.list!.field], { items: v.items })),
        );
    },
    onSuccess: async () => {
      await onSaved();
      toast({ tone: 'green', message: `${tab.label} was saved` });
    },
    onError: (err) => {
      const { prefix, cause } = err instanceof PartError ? err : new PartError('', err);
      const at = (p: string) => (prefix ? `${prefix}.${p}` : p) as never;
      if (cause instanceof ApiError && cause.code === 'VALIDATION_ERROR' && cause.details.length) {
        for (const d of cause.details) form.setError(at(d.path), { message: d.message });
        toast({ tone: 'red', title: 'Not saved', message: 'Some boxes need a fix. They are marked in red.' });
        return;
      }
      if (cause instanceof ApiError && cause.code === 'CONFLICT') {
        const field = prefix === 'main' ? 'main.slug' : 'items';
        form.setError(field as never, {
          message:
            prefix === 'main' ? 'Already used. Please pick another one.' : 'Two items use the same id.',
        });
        return;
      }
      showApiError(cause);
    },
  });

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={(e) => {
          // a server error with no input under it (e.g. on "items") would block every later submit
          form.clearErrors();
          form.handleSubmit((v) => save.mutate(v))(e);
        }}
        className="space-y-6"
      >
        <FormCard title={tab.label} text={tab.text}>
          {tab.main && <FieldsEditor fields={tab.main} base="main" options={options} />}
          {tab.key === 'proof' && <CaseStudyAutofill />}
          {tab.section && (
            <>
              <FieldsEditor fields={headFields(tab)} base="head" />
              {!tab.section.headingOptional && (
                <p className="text-xs text-ink-faint">
                  A section without a heading or without items is not shown.
                </p>
              )}
            </>
          )}
        </FormCard>
        {tab.list && (
          <FormCard
            title={tab.list.field.label}
            text="Saved as a whole: the order here is the order on the page."
          >
            <FieldsEditor fields={[tab.list.field]} options={options} />
          </FormCard>
        )}
        <div className="sticky bottom-0 z-10 -mx-1 flex flex-col-reverse gap-2 rounded-2xl border border-line bg-surface/90 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          <p className="hidden text-sm text-ink-soft sm:block">
            {isDirty ? 'You have unsaved changes in this tab.' : 'No changes in this tab.'}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button disabled={!isDirty || save.isPending} onClick={() => form.reset(values)}>
              Undo changes
            </Button>
            <Button type="submit" variant="primary" loading={save.isPending} disabled={!isDirty}>
              Save {tab.label.toLowerCase()}
            </Button>
          </div>
        </div>
      </form>
    </FormProvider>
  );
}
