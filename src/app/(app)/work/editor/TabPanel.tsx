'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { FormProvider, useForm, useFormContext } from 'react-hook-form';
import { FormCard } from '@/components/FormPage';
import { Button } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { fromApi, toApi } from '@/schemas/serviceFields';
import { FieldsEditor } from '../../services/editor/FieldsEditor';
import type { WorkCategory, WorkEditor, WorkRow } from '../types';
import { workSectionFields, type WorkTab } from './tabs';

type Values = {
  main: Record<string, unknown>;
  lists: Record<string, unknown>;
  section: Record<string, unknown>;
};

function toForm(tab: WorkTab, work: WorkEditor): Values {
  const section = work.sections.find((item) => item.sectionKey === tab.section);
  return {
    main: {
      ...fromApi(tab.main ?? [], work),
      categoryIds: work.categories.map((category) => category.id),
      relatedIds: work.related.map((item) => item.id),
    },
    lists: fromApi(tab.lists ?? [], work),
    section: tab.section ? fromApi(workSectionFields, section) : {},
  };
}

function CategoryPicker({ categories }: { categories: WorkCategory[] }) {
  const { watch, setValue } = useFormContext<Values>();
  const selected = (watch('main.categoryIds') as string[] | undefined) ?? [];
  return (
    <FormCard
      title="Work categories"
      text="Choose the categories used to filter this Work item. A Work item can use more than one."
    >
      {categories.length ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {categories.map((category) => (
            <li key={category.id}>
              <label
                className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3 ${selected.includes(category.id) ? 'border-accent bg-accent-soft/50' : 'border-line hover:bg-canvas'}`}
              >
                <input
                  type="checkbox"
                  className="size-4 accent-accent"
                  checked={selected.includes(category.id)}
                  onChange={(event) => {
                    const next = event.target.checked
                      ? [...selected, category.id]
                      : selected.filter((id) => id !== category.id);
                    setValue('main.categoryIds', next, { shouldDirty: true });
                  }}
                />
                <span className="font-medium text-ink">{category.name}</span>
              </label>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-faint">Add a category under Work → Categories first.</p>
      )}
    </FormCard>
  );
}

function RelatedPicker({ works, currentId }: { works: WorkRow[]; currentId: string }) {
  const { watch, setValue } = useFormContext<Values>();
  const selected = (watch('main.relatedIds') as string[] | undefined) ?? [];
  return (
    <FormCard
      title="Related Work"
      text="Choose other Work items to recommend at the bottom of this detail page."
    >
      <ul className="grid gap-2 sm:grid-cols-2">
        {works
          .filter((work) => work.id !== currentId)
          .map((work) => (
            <li key={work.id}>
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 ${selected.includes(work.id) ? 'border-accent bg-accent-soft/50' : 'border-line hover:bg-canvas'}`}
              >
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-accent"
                  checked={selected.includes(work.id)}
                  onChange={(event) => {
                    const next = event.target.checked
                      ? [...selected, work.id]
                      : selected.filter((id) => id !== work.id);
                    setValue('main.relatedIds', next, { shouldDirty: true });
                  }}
                />
                <span className="min-w-0">
                  <span className="block font-semibold text-ink">
                    {work.client}: {work.headline}
                  </span>
                  <span className="block font-mono text-xs text-ink-faint">/work/{work.slug}</span>
                </span>
              </label>
            </li>
          ))}
      </ul>
    </FormCard>
  );
}

export function WorkTabPanel({
  tab,
  work,
  categories,
  works,
  onSaved,
  onDirty,
}: {
  tab: WorkTab;
  work: WorkEditor;
  categories: WorkCategory[];
  works: WorkRow[];
  onSaved: () => Promise<unknown>;
  onDirty: (dirty: boolean) => void;
}) {
  const values = useMemo(() => toForm(tab, work), [tab, work]);
  const form = useForm<Values>({ values });
  const { isDirty } = form.formState;
  useEffect(() => onDirty(isDirty), [isDirty, onDirty]);

  const save = useMutation({
    mutationFn: async (v: Values) => {
      const body: Record<string, unknown> = {
        ...toApi(tab.main ?? [], v.main),
        ...toApi(tab.lists ?? [], v.lists),
      };
      if (tab.section) {
        const section = toApi(workSectionFields, v.section);
        body.sectionHeadings = [
          ...work.sections
            .filter((item) => item.sectionKey !== tab.section)
            .map(({ sectionKey, eyebrow, heading, intro }) => ({ key: sectionKey, eyebrow, heading, intro })),
          { key: tab.section, ...section },
        ];
      }
      if (tab.categories) body.categoryIds = v.main.categoryIds ?? [];
      if (tab.related) body.relatedIds = v.main.relatedIds ?? [];
      return api.patch(`/work/${work.id}`, body);
    },
    onSuccess: async () => {
      await onSaved();
      toast({ tone: 'green', message: `${tab.label} was saved` });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'VALIDATION_ERROR' && err.details.length) {
        for (const detail of err.details) {
          if (tab.section && detail.path.startsWith('sectionHeadings.')) {
            const sectionPath = detail.path.split('.').slice(2).join('.');
            form.setError(`section.${sectionPath}` as never, { message: detail.message });
            continue;
          }
          const root = tab.lists?.some((field) => detail.path.startsWith(`${field.name}.`))
            ? 'lists'
            : 'main';
          form.setError(`${root}.${detail.path}` as never, { message: detail.message });
        }
        toast({
          tone: 'red',
          title: 'Not saved',
          message: 'Some fields need attention. They are marked in red.',
        });
        return;
      }
      showApiError(err);
    },
  });

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-6">
        {tab.main && (
          <FormCard title={tab.label} text={tab.text}>
            <FieldsEditor fields={tab.main} base="main" />
          </FormCard>
        )}
        {tab.section && (
          <FormCard
            title={`${tab.label} section heading`}
            text="Set the label and heading shown above this section."
          >
            <FieldsEditor fields={workSectionFields} base="section" />
          </FormCard>
        )}
        {tab.lists?.map((field) => (
          <FormCard
            key={field.name}
            title={field.label}
            text="Add, remove and reorder items. This order is used on the website."
          >
            <FieldsEditor fields={[field]} base="lists" />
          </FormCard>
        ))}
        {tab.categories && <CategoryPicker categories={categories} />}
        {tab.related && <RelatedPicker works={works} currentId={work.id} />}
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
