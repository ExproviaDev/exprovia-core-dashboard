'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { FormCard } from '@/components/FormPage';
import { Button } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { fromApi, toApi, type FieldDef } from '@/schemas/serviceFields';
import { FieldsEditor } from '../services/editor/FieldsEditor';

/**
 * One tab of a careers editor (a job, the careers page, the application form). A tab saves up to two
 * things, in this order:
 *   main → PATCH <base> (only this tab's fields are sent)
 *   list → PUT <base>/<list.path> { items } (one list, whole, in this order)
 */
export type EditorTab<D> = {
  key: string;
  label: string;
  group: string;
  text: string;
  main?: FieldDef[];
  /** field: named "items", a list or tags field; read: its value from the editor's GET */
  list?: { path: string; field: FieldDef; read: (d: D) => unknown };
};

type Values = { main: Record<string, unknown>; items: unknown };

function toForm<D>(tab: EditorTab<D>, d: D): Values {
  return {
    main: tab.main ? fromApi(tab.main, d) : {},
    items: tab.list ? fromApi([tab.list.field], { items: tab.list.read(d) }).items : [],
  };
}

/** Which part failed, so its errors land under the right inputs (main.slug, items.2.options) */
class PartError extends Error {
  constructor(
    public prefix: 'main' | '',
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

/** One tab: its form, Undo and Save */
export function TabFormPanel<D>({
  tab,
  data,
  base,
  options,
  onSaved,
  onDirty,
}: {
  tab: EditorTab<D>;
  data: D;
  /** PATCH here, and PUT lists under it: /careers/jobs/<id> */
  base: string;
  options: Record<string, { value: string; label: string }[]>;
  onSaved: () => Promise<unknown>;
  onDirty: (dirty: boolean) => void;
}) {
  const values = useMemo(() => toForm(tab, data), [tab, data]);
  const form = useForm<Values>({ values });
  const { isDirty } = form.formState;
  useEffect(() => {
    onDirty(isDirty);
  }, [isDirty, onDirty]);

  const save = useMutation({
    mutationFn: async (v: Values) => {
      if (tab.main) await part('main', () => api.patch(base, toApi(tab.main!, v.main)));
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
      // VALIDATION_ERROR, SLUG_TAKEN …: the server names the box
      if (cause instanceof ApiError && cause.details.length && cause.status < 500) {
        for (const d of cause.details) form.setError(at(d.path), { message: d.message });
        toast({ tone: 'red', title: 'Not saved', message: 'Some boxes need a fix. They are marked in red.' });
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
          // a server error with no input under it would block every later submit
          form.clearErrors();
          form.handleSubmit((v) => save.mutate(v))(e);
        }}
        className="space-y-6"
      >
        <FormCard title={tab.label} text={tab.text}>
          {tab.main && <FieldsEditor fields={tab.main} base="main" options={options} />}
          {tab.list && <FieldsEditor fields={[tab.list.field]} options={options} />}
        </FormCard>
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
