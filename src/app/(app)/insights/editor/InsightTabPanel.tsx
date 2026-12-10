'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { FormCard } from '@/components/FormPage';
import { Button } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { showApiError } from '@/lib/formErrors';
import { CLOUDINARY_IMAGE_RE, plainText } from '@/schemas/insight';
import { fromApi, toApi } from '@/schemas/serviceFields';
import { FieldsEditor } from '../../services/editor/FieldsEditor';
import type { ApiBlock, InsightEditor } from '../types';
import type { InsightTab } from './tabs';

type Values = { main: Record<string, unknown>; lists: Record<string, { items: unknown[] }> };

function toForm(tab: InsightTab, a: InsightEditor): Values {
  return {
    main: tab.main ? fromApi(tab.main, a) : {},
    lists: Object.fromEntries(
      (tab.lists ?? []).map((l) => [
        l.name,
        fromApi([l.field], { items: l.read(a) }) as { items: unknown[] },
      ]),
    ),
  };
}

/** Which part failed, so its errors land under the right inputs (main.slug, lists.faqs.items.2) */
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

/** The same count as the website: every word of the body, 200 a minute, at least 1 */
export function readMinutes(blocks: ApiBlock[]) {
  const words = (v: string | null | undefined) =>
    v ? plainText(v).trim().split(/\s+/).filter(Boolean).length : 0;
  let n = 0;
  for (const b of blocks) {
    n += words(b.title) + words(b.text) + words(b.cite) + words(b.caption) + words(b.code);
    for (const i of b.items) n += words(i);
    for (const r of b.rows) for (const c of r.cells) n += words(c);
  }
  return Math.max(1, Math.ceil(n / 200));
}

/** Google preview for the SEO tab, with character counts */
function SeoPreview({ a }: { a: InsightEditor }) {
  const seoTitle = (useWatch({ name: 'main.seoTitle' }) as string) ?? '';
  const seoDesc = (useWatch({ name: 'main.seoDescription' }) as string) ?? '';
  const title = seoTitle || a.title;
  const desc = seoDesc || a.excerpt;
  const count = (n: number, best: number) => (
    <span className={n > best ? 'font-semibold text-warning' : undefined}>
      {n} / {best}
    </span>
  );
  return (
    <div className="space-y-2">
      <div aria-hidden className="space-y-1 rounded-2xl border border-line bg-canvas/60 p-4">
        <p className="text-xs font-semibold tracking-wide text-ink-faint uppercase">Google preview</p>
        <p className="truncate text-xs text-ink-soft">exprovia.com/insights/{a.slug}</p>
        <p className="truncate text-lg leading-snug text-accent">{title}</p>
        <p className="line-clamp-2 text-sm text-ink-soft">{desc}</p>
      </div>
      <p className="text-xs text-ink-faint">
        Title {count(title.length, 60)} characters · Description {count(desc.length, 160)} characters
      </p>
    </div>
  );
}

/** Cover tab: the picture as big as on the page */
function CoverPreview() {
  const url = ((useWatch({ name: 'main.coverUrl' }) as string) ?? '').trim();
  const alt = (useWatch({ name: 'main.coverAlt' }) as string) ?? '';
  if (!url)
    return (
      <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-ink-soft">
        No cover yet. Paste a Cloudinary picture link below.
      </p>
    );
  if (!CLOUDINARY_IMAGE_RE.test(url))
    return (
      <p className="rounded-2xl border border-warning/40 bg-warning/5 p-4 text-sm text-ink-soft">
        This is not a Cloudinary picture link, so the website cannot show it.
      </p>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a preview of any Cloudinary link, no optimisation needed
    <img src={url} alt={alt} className="aspect-[16/9] w-full rounded-2xl border border-line object-cover" />
  );
}

export function InsightTabPanel({
  tab,
  article,
  options,
  onSaved,
  onDirty,
}: {
  tab: InsightTab;
  article: InsightEditor;
  options: Record<string, { value: string; label: string }[]>;
  onSaved: () => Promise<unknown>;
  onDirty: (dirty: boolean) => void;
}) {
  const values = useMemo(() => toForm(tab, article), [tab, article]);
  // values: the form follows the article; after a save the fresh data resets it
  const form = useForm<Values>({ values });
  const { isDirty } = form.formState;
  useEffect(() => {
    onDirty(isDirty);
  }, [isDirty, onDirty]);

  const save = useMutation({
    mutationFn: async (v: Values) => {
      const base = `/insights/${article.id}`;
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
        form.setError('main.slug' as never, { message: 'Another article already uses this slug' });
        return;
      }
      if (cause instanceof ApiError && cause.code === 'BAD_REQUEST') {
        const field = cause.details.find((d) => d.path)?.path;
        form.setError((field ? at(field) : prefix ? `${prefix}.items` : 'main.categoryId') as never, {
          message: cause.message,
        });
        return;
      }
      showApiError(cause);
    },
  });

  const marked = useMutation({
    mutationFn: () => api.post(`/insights/${article.id}/mark-updated`),
    onSuccess: async () => {
      await onSaved();
      toast({ tone: 'green', message: '“Updated on” is now today' });
    },
    onError: (err) => showApiError(err),
  });

  // a tab with only a list (FAQ) gets no empty card on top
  const hasTop = !!(tab.main || tab.seoPreview || tab.coverPreview || tab.basicExtras);
  // "Save FAQ", "Save SEO": short all-caps names stay as they are
  const saveLabel = tab.label === tab.label.toUpperCase() ? tab.label : tab.label.toLowerCase();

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
        {hasTop && (
          <FormCard title={tab.label} text={tab.text}>
            {tab.seoPreview && <SeoPreview a={article} />}
            {tab.coverPreview && <CoverPreview />}
            {tab.main && <FieldsEditor fields={tab.main} base="main" options={options} />}
            {tab.basicExtras && (
              <div className="space-y-3 rounded-2xl border border-line bg-canvas/60 p-4 text-sm text-ink-soft">
                <p>
                  Worked-out read time:{' '}
                  <strong className="text-ink">{readMinutes(article.blocks)} min</strong> (from the saved
                  body).
                </p>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <p>
                    Updated on:{' '}
                    <strong className="text-ink">
                      {article.contentUpdatedAt ? fmtDate(article.contentUpdatedAt) : 'never'}
                    </strong>
                    . Press the button after a real change to the text (not for a typo).
                  </p>
                  <Button loading={marked.isPending} onClick={() => marked.mutate()}>
                    The content changed today
                  </Button>
                </div>
              </div>
            )}
          </FormCard>
        )}
        {(tab.lists ?? []).map((l) => (
          <FormCard
            key={l.name}
            title={l.title}
            text={
              hasTop
                ? 'Saved as a whole: the order here is the order on the page.'
                : `${tab.text} The order here is the order on the page.`
            }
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
              Save {saveLabel}
            </Button>
          </div>
        </div>
      </form>
    </FormProvider>
  );
}
