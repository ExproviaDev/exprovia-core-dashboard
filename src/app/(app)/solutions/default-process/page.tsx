'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useMemo } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { FormCard, LoadError } from '@/components/FormPage';
import { Button, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { useLeaveGuard } from '@/lib/useLeaveGuard';
import { fromApi, toApi, type FieldDef } from '@/schemas/serviceFields';
import { FieldsEditor } from '../../services/editor/FieldsEditor';
import { headFields } from '../editor/tabs';

/** GET/PUT /admin/solution-default-process */
type DefaultProcess = {
  eyebrow: string | null;
  heading: string | null;
  intro: string | null;
  steps: { title: string; description: string; duration: string | null }[];
};

const fields: FieldDef[] = [
  ...headFields,
  {
    kind: 'list',
    name: 'steps',
    label: 'Steps',
    item: 'step',
    max: 8,
    fields: [
      { kind: 'text', name: 'title', label: 'Title' },
      { kind: 'text', name: 'duration', label: 'Timing (optional)', placeholder: 'Week 1' },
      { kind: 'textarea', name: 'description', label: 'Text', wide: true, rows: 2 },
    ],
  },
];
const KEY = ['solution-default-process'];

/** /solutions/default-process — the process every page with “Use the default process” shows */
export default function DefaultProcessPage() {
  const qc = useQueryClient();
  const current = useQuery({
    queryKey: KEY,
    queryFn: () => api.get<DefaultProcess>('/solution-default-process'),
  });
  const values = useMemo(() => (current.data ? fromApi(fields, current.data) : undefined), [current.data]);
  const form = useForm({ values });
  const { isDirty } = form.formState;
  useLeaveGuard(() => isDirty); // reload, links, Back: ask before the edits are lost

  const save = useMutation({
    mutationFn: (v: Record<string, unknown>) =>
      api.put<DefaultProcess>('/solution-default-process', toApi(fields, v)),
    onSuccess: (d) => {
      qc.setQueryData(KEY, d);
      toast({
        tone: 'green',
        message: 'The default process was saved. The pages that use it are refreshing.',
      });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'VALIDATION_ERROR' && err.details.length) {
        for (const d of err.details) form.setError(d.path as never, { message: d.message });
        return;
      }
      showApiError(err);
    },
  });

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <Link
          href="/solutions"
          className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
        >
          ← All solutions
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Default process</h1>
        <p className="max-w-3xl text-ink-soft">
          The “How we deliver” section of every solution page that has “Use the default process” on (its
          Process tab). A change here changes all of them.
        </p>
      </header>
      {current.isPending ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : current.isError ? (
        <LoadError
          error={current.error}
          noun="default process"
          backHref="/solutions"
          backLabel="All solutions"
          retrying={current.isFetching}
          onRetry={() => current.refetch()}
        />
      ) : (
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
            <FormCard title="Heading and steps" text="Empty heading boxes show the website’s default text.">
              <FieldsEditor fields={fields} />
            </FormCard>
            <div className="sticky bottom-0 z-10 -mx-1 flex flex-col-reverse gap-2 rounded-2xl border border-line bg-surface/90 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
              <p className="hidden text-sm text-ink-soft sm:block">
                {isDirty ? 'You have unsaved changes.' : 'No changes.'}
              </p>
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <Button disabled={!isDirty || save.isPending} onClick={() => form.reset(values)}>
                  Undo changes
                </Button>
                <Button type="submit" variant="primary" loading={save.isPending} disabled={!isDirty}>
                  Save default process
                </Button>
              </div>
            </div>
          </form>
        </FormProvider>
      )}
    </div>
  );
}
