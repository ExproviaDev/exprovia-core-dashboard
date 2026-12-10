'use client';

import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useMemo } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { FormCard } from '@/components/FormPage';
import { Button } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { fromApi, toApi } from '@/schemas/serviceFields';
import { FieldsEditor } from '../../services/editor/FieldsEditor';
import type { SolutionEditor } from '../types';
import { headFields, type SolutionTab } from './tabs';

type Values = {
  main: Record<string, unknown>;
  head: Record<string, unknown>;
  lists: Record<string, { items: unknown[] }>;
};

/** API → this tab's form values */
function toForm(tab: SolutionTab, s: SolutionEditor): Values {
  return {
    main: tab.main ? fromApi(tab.main, s) : {},
    head: tab.section ? fromApi(headFields, s.sections[tab.section]) : {},
    lists: Object.fromEntries(
      (tab.lists ?? []).map((l) => [
        l.name,
        fromApi([l.field], { items: l.read(s) }) as { items: unknown[] },
      ]),
    ),
  };
}

/** Which part failed, so its errors land under the right inputs (main.slug, head.heading, lists.faqs.items.2) */
class PartError extends Error {
  constructor(
    public prefix: string,
    public cause: unknown,
  ) {
    super('save failed');
  }
}
async function part<T>(prefix: string, run: () => Promise<T>) {
  try {
    return await run();
  } catch (e) {
    throw new PartError(prefix, e);
  }
}

/** Google preview for the SEO tab: empty title and description fall back to the name and summary */
function SeoPreview({ s }: { s: SolutionEditor }) {
  const title = (useWatch({ name: 'main.seoTitle' }) as string) || s.name;
  const desc = (useWatch({ name: 'main.seoDescription' }) as string) || String(s.summary ?? '');
  return (
    <div aria-hidden className="space-y-1 rounded-2xl border border-line bg-canvas/60 p-4">
      <p className="text-xs font-semibold tracking-wide text-ink-faint uppercase">Google preview</p>
      <p className="truncate text-xs text-ink-soft">exprovia.com/solutions/{s.slug}</p>
      <p className="truncate text-lg leading-snug text-accent">{title}</p>
      <p className="line-clamp-2 text-sm text-ink-soft">{desc}</p>
    </div>
  );
}

export function SolutionTabPanel({
  tab,
  solution,
  options,
  onSaved,
  onDirty,
}: {
  tab: SolutionTab;
  solution: SolutionEditor;
  options: Record<string, { value: string; label: string }[]>;
  onSaved: () => Promise<unknown>;
  onDirty: (dirty: boolean) => void;
}) {
  const values = useMemo(() => toForm(tab, solution), [tab, solution]);
  // values: the form follows the solution; after a save the fresh data resets it
  const form = useForm<Values>({ values });
  const { isDirty } = form.formState;
  useEffect(() => {
    onDirty(isDirty);
  }, [isDirty, onDirty]);
  const usesDefault = useWatch({ control: form.control, name: 'main.useDefaultProcess' }) as
    boolean | undefined;
  // the Process tab: its own heading and steps only matter when the default is off
  const ownPart = !tab.processSwitch || usesDefault === false;

  const save = useMutation({
    mutationFn: async (v: Values) => {
      const base = `/solutions/${solution.id}`;
      if (tab.main) await part('main', () => api.patch(base, toApi(tab.main!, v.main)));
      if (tab.section && ownPart)
        await part('head', () => api.put(`${base}/sections/${tab.section}`, toApi(headFields, v.head)));
      if (ownPart)
        for (const l of tab.lists ?? [])
          await part(`lists.${l.name}`, () =>
            api.put(`${base}/${l.path}`, toApi([l.field], v.lists[l.name] ?? { items: [] })),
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
      if (cause instanceof ApiError && cause.code === 'SLUG_TAKEN') {
        form.setError('main.slug' as never, { message: 'Another solution already uses this slug' });
        return;
      }
      if (cause instanceof ApiError && cause.code === 'BAD_REQUEST' && prefix.startsWith('lists.')) {
        form.setError(`${prefix}.items` as never, { message: cause.message });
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
          {tab.seoPreview && <SeoPreview s={solution} />}
          {tab.main && <FieldsEditor fields={tab.main} base="main" options={options} />}
          {tab.processSwitch && usesDefault && (
            <p className="rounded-2xl border border-line bg-canvas/60 p-3 text-sm text-ink-soft">
              This page shows the default process.{' '}
              <Link href="/solutions/default-process" className="font-medium text-accent hover:underline">
                Change the default process
              </Link>{' '}
              (every page that uses it changes).
            </p>
          )}
          {tab.section && ownPart && (
            <>
              <FieldsEditor fields={headFields} base="head" />
              <p className="text-xs text-ink-faint">
                Empty boxes show the website’s default text. A section without items is not shown.
              </p>
            </>
          )}
        </FormCard>
        {ownPart &&
          (tab.lists ?? []).map((l) => (
            <FormCard
              key={l.name}
              title={l.title}
              text="Saved as a whole: the order here is the order on the page."
            >
              <FieldsEditor fields={[l.field]} base={`lists.${l.name}`} options={options} />
            </FormCard>
          ))}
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
