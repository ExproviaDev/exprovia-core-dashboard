'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { FormProvider, useForm, useFormContext, useWatch } from 'react-hook-form';
import { FormCard } from '@/components/FormPage';
import { Button } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { categoryOverview, overviewFields, overviewFormPath } from '@/schemas/categoryOverview';
import { categoryFields } from '@/schemas/service';
import { fromApi, toApi } from '@/schemas/serviceFields';
import { FieldsEditor } from '../../editor/FieldsEditor';
import type { Category } from '../../types';
import { PicturePreview } from '../CategoryDrawer';
import type { CategoryTab } from './tabs';

type Values = Record<string, unknown>;
type Issue = { path: string; message: string };

/** API → this tab's form values: the category's own fields, or a part of its Overview */
const toForm = (tab: CategoryTab, c: Category) => fromApi(tab.fields, tab.save === 'main' ? c : c.overview);

/** The body this tab sends; an Overview tab sends the whole Overview, its other parts as they are saved */
function toBody(tab: CategoryTab, c: Category, v: Values) {
  const mine = toApi(tab.fields, v);
  return tab.save === 'main'
    ? mine
    : { ...toApi(overviewFields, fromApi(overviewFields, c.overview)), ...mine };
}

/** The same rules the server has, so most mistakes show before saving */
function check(tab: CategoryTab, body: Values): Issue[] {
  const r =
    tab.save === 'main'
      ? // partial: the body holds only this tab's fields, and each one sent is checked
        categoryFields.partial().safeParse(body)
      : categoryOverview.safeParse(body);
  return r.success ? [] : r.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
}

/** The picture from the link field, so a wrong link shows before saving */
function LivePicture() {
  const url = useWatch({ control: useFormContext().control, name: 'imageUrl' }) as string | undefined;
  return <PicturePreview url={url ?? ''} />;
}

/** One tab of the service category editor: its fields, saved on their own */
export function CategoryTabPanel({
  tab,
  category,
  onSaved,
  onDirty,
}: {
  tab: CategoryTab;
  category: Category;
  onSaved: (c: Category) => Promise<unknown>;
  onDirty: (dirty: boolean) => void;
}) {
  const values = useMemo(() => toForm(tab, category), [tab, category]);
  // values: the form follows the category; after a save the fresh data resets it
  const form = useForm<Values>({ values });
  const { isDirty } = form.formState;
  useEffect(() => {
    onDirty(isDirty);
  }, [isDirty, onDirty]);

  const mine = new Set(tab.fields.map((f) => f.name));
  const mark = (issues: Issue[]) => {
    const elsewhere: string[] = [];
    for (const i of issues) {
      const top = i.path.split('.')[0]!;
      if (!mine.has(top)) elsewhere.push(top);
      else if (tab.save === 'main')
        form.setError((top === 'tags' ? 'tags' : i.path) as never, { message: i.message });
      else form.setError(overviewFormPath(i.path) as never, { message: i.message });
    }
    toast({
      tone: 'red',
      title: 'Not saved',
      message: elsewhere.length
        ? // e.g. benefits without an Overview title: the title is on the Overview tab
          elsewhere[0] === 'title'
          ? 'Give the Overview a title first, on the Overview tab. The page shows these only under it.'
          : `Fix ${elsewhere[0]} on its own tab first.`
        : 'Some boxes need a fix. They are marked in red.',
    });
  };

  const save = useMutation({
    mutationFn: async (body: Values) => {
      const base = `/service-categories/${category.id}`;
      if (tab.save === 'main') return api.patch<Category>(base, body);
      const overview = await api.put<Category['overview']>(`${base}/overview`, body);
      return { ...category, overview };
    },
    onSuccess: async (c) => {
      await onSaved(c);
      toast({ tone: 'green', message: `Saved: ${tab.label}` });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'VALIDATION_ERROR' && err.details.length)
        return mark(err.details);
      if (err instanceof ApiError && err.code === 'CONFLICT' && mine.has('slug'))
        return form.setError('slug', { message: 'Already used. Please pick another one.' });
      showApiError(err);
    },
  });

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={(e) => {
          // a server error with no input under it would block every later submit
          form.clearErrors();
          form.handleSubmit((v) => {
            const body = toBody(tab, category, v);
            const issues = check(tab, body);
            if (issues.length) return mark(issues);
            save.mutate(body);
          })(e);
        }}
        className="space-y-6"
      >
        <FormCard title={tab.label} text={tab.text}>
          <FieldsEditor fields={tab.fields} />
          {mine.has('imageUrl') && <LivePicture />}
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
