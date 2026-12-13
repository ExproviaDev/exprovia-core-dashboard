'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { FormCard } from '@/components/FormPage';
import { Button } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { fromApi, toApi } from '@/schemas/serviceFields';
import { FieldsEditor } from '../../services/editor/FieldsEditor';
import type { WorkRow } from '../../work/types';
import type { CaseStudyEditor } from '../types';
import { MediaPreview } from './MediaPreview';
import type { CaseStudyTab } from './tabs';

type Values = { main: Record<string, unknown>; lists: Record<string, { items: unknown[] }> };

function toForm(tab: CaseStudyTab, cs: CaseStudyEditor): Values {
  return {
    main: tab.main ? fromApi(tab.main, cs) : {},
    lists: Object.fromEntries(
      (tab.lists ?? []).map((l) => [
        l.name,
        fromApi([l.field], { items: l.read(cs) }) as { items: unknown[] },
      ]),
    ),
  };
}

/** Which part failed, so its errors land under the right inputs (main.slug, lists.metrics.items.2) */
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

/** Basic tab: the cover as on the page */
function CoverPreview() {
  const url = ((useWatch({ name: 'main.coverUrl' }) as string) ?? '').trim();
  const alt = (useWatch({ name: 'main.coverAlt' }) as string) ?? '';
  return <MediaPreview url={url} alt={alt} empty="No cover yet. Paste a Cloudinary picture link below." />;
}

/** Showcase tab: every slide, small, in order */
function SlidesPreview() {
  const slides =
    (useWatch({ name: 'lists.slides.items' }) as { src: string; alt: string; title: string }[]) ?? [];
  if (!slides.length) return null;
  return (
    <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {slides.map((s, i) => (
        <li key={i} className="min-w-0 space-y-1">
          <MediaPreview url={(s.src ?? '').trim()} alt={s.alt} small />
          <p className="truncate text-xs text-ink-soft">
            {i + 1}. {s.title || 'No name yet'}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function CaseStudyTabPanel({
  tab,
  caseStudy,
  onSaved,
  onDirty,
}: {
  tab: CaseStudyTab;
  caseStudy: CaseStudyEditor;
  onSaved: () => Promise<unknown>;
  onDirty: (dirty: boolean) => void;
}) {
  const values = useMemo(() => toForm(tab, caseStudy), [tab, caseStudy]);
  // the Project select: every Work item, live ones first (a draft's page is not linked)
  const needsWork = !!tab.main?.some((f) => f.name === 'workId');
  const work = useQuery({
    queryKey: ['work-options'],
    queryFn: () => api.list<WorkRow>('/work?limit=100'),
    enabled: needsWork,
    staleTime: 30_000,
  });
  const options = {
    workId: [...(work.data?.data ?? [])]
      .sort(
        (a, b) =>
          Number(b.status === 'published') - Number(a.status === 'published') ||
          a.client.localeCompare(b.client),
      )
      .map((w) => ({
        value: w.id,
        label: `${w.client}: ${w.headline}${w.status === 'published' && w.hasPage ? '' : ' (no live page, not linked)'}`,
      })),
  };
  // values: the form follows the case study; after a save the fresh data resets it
  const form = useForm<Values>({ values });
  const { isDirty } = form.formState;
  useEffect(() => {
    onDirty(isDirty);
  }, [isDirty, onDirty]);

  const save = useMutation({
    mutationFn: async (v: Values) => {
      const base = `/case-studies/${caseStudy.id}`;
      if (tab.main) await part('main', () => api.patch(base, toApi(tab.main!, v.main)));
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
        form.setError('main.slug' as never, { message: 'Another case study already uses this slug' });
        return;
      }
      showApiError(cause);
    },
  });

  // a tab with only a list (Results) gets no empty card on top
  const hasTop = !!(tab.main || tab.coverPreview);

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={(e) => {
          // a list error ("At most 12") is not on an input, so react-hook-form would keep it and never send again
          form.clearErrors();
          form.handleSubmit((v) => save.mutate(v))(e);
        }}
        className="space-y-6"
      >
        {hasTop && (
          <FormCard title={tab.label} text={tab.text}>
            {tab.coverPreview && <CoverPreview />}
            {tab.main && <FieldsEditor fields={tab.main} base="main" options={options} />}
          </FormCard>
        )}
        {(tab.lists ?? []).map((l) => (
          <FormCard
            key={l.name}
            title={l.title}
            text={hasTop ? l.text : `${tab.text} ${l.text ?? ''}`.trim()}
          >
            {tab.slidesPreview && l.name === 'slides' && <SlidesPreview />}
            <FieldsEditor fields={[l.field]} base={`lists.${l.name}`} />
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
