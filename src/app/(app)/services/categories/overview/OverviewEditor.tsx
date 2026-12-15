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
import { categoryOverview, overviewFields, overviewFormPath } from '@/schemas/categoryOverview';
import { fromApi, toApi } from '@/schemas/serviceFields';
import { FieldsEditor } from '../../editor/FieldsEditor';
import { CATEGORIES_KEY, type Category, type CategoryOverview } from '../../types';

type Values = Record<string, unknown>;
const [head, ...lists] = [overviewFields.slice(0, 2), ...overviewFields.slice(2).map((f) => [f])];

const LIST_TEXT: Record<string, string> = {
  intro: 'The first paragraph is shown larger.',
  fit: 'Short points: who this category is for.',
  benefits: 'What the customer gets: a short title and a sentence each.',
  steps: 'The steps of a project, in order.',
};

/** The Overview section of one service category's page on the website: its title, accent and four lists */
export function OverviewEditor({ id }: { id: string }) {
  const qc = useQueryClient();
  const key = ['service-category', id];
  const category = useQuery({ queryKey: key, queryFn: () => api.get<Category>(`/service-categories/${id}`) });
  const values = useMemo(
    () => (category.data ? fromApi(overviewFields, category.data.overview) : undefined),
    [category.data],
  );
  const form = useForm<Values>({ values });
  const { isDirty } = form.formState;
  useLeaveGuard(() => isDirty);

  const mark = (issues: { path: string; message: string }[]) => {
    for (const i of issues) form.setError(overviewFormPath(i.path) as never, { message: i.message });
    toast({ tone: 'red', title: 'Not saved', message: 'Some boxes need a fix. They are marked in red.' });
  };

  const save = useMutation({
    mutationFn: (body: unknown) => api.put<CategoryOverview>(`/service-categories/${id}/overview`, body),
    onSuccess: (overview) => {
      qc.setQueryData<Category>(key, (c) => (c ? { ...c, overview } : c));
      qc.invalidateQueries({ queryKey: CATEGORIES_KEY });
      toast({
        tone: 'green',
        message: overview.title ? 'The Overview was saved' : 'Saved: the page shows no Overview now',
      });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'VALIDATION_ERROR' && err.details.length)
        return mark(err.details);
      showApiError(err);
    },
  });

  if (category.isPending)
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  if (category.isError)
    return (
      <LoadError
        error={category.error}
        noun="service category"
        backHref="/services/categories"
        backLabel="Service categories"
        retrying={category.isFetching}
        onRetry={() => category.refetch()}
      />
    );

  const c = category.data;
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          href="/services/categories"
          className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
        >
          ← Service categories
        </Link>
        <div className="min-w-0 space-y-2">
          <h1 className="text-2xl font-bold tracking-tight break-words text-ink sm:text-3xl">
            {c.name}: page Overview
          </h1>
          <p className="text-sm text-ink-soft">
            The Overview section of{' '}
            <span className="font-mono text-xs break-all">/services/category/{c.slug}</span>, under the top of
            the page. Leave the title empty to show no Overview.
          </p>
        </div>
      </div>

      <FormProvider {...form}>
        <form
          noValidate
          onSubmit={(e) => {
            // a server error with no input under it would block every later submit
            form.clearErrors();
            form.handleSubmit((v) => {
              const body = toApi(overviewFields, v);
              const checked = categoryOverview.safeParse(body);
              if (!checked.success)
                return mark(
                  checked.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
                );
              save.mutate(body);
            })(e);
          }}
          className="space-y-6"
        >
          <FormCard title="Heading" text="Shown as the title of the section, the accent words in color.">
            <FieldsEditor fields={head} />
          </FormCard>
          {lists.map((fields) => (
            <FormCard key={fields[0]!.name} title={fields[0]!.label} text={LIST_TEXT[fields[0]!.name]}>
              <FieldsEditor fields={fields} />
            </FormCard>
          ))}
          <div className="sticky bottom-0 z-10 -mx-1 flex flex-col-reverse gap-2 rounded-2xl border border-line bg-surface/90 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
            <p className="hidden text-sm text-ink-soft sm:block">
              {isDirty ? 'You have unsaved changes.' : 'No changes.'}
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button disabled={!isDirty || save.isPending} onClick={() => form.reset(values)}>
                Undo changes
              </Button>
              <Button type="submit" variant="primary" loading={save.isPending} disabled={!isDirty}>
                Save Overview
              </Button>
            </div>
          </div>
        </form>
      </FormProvider>
    </div>
  );
}
