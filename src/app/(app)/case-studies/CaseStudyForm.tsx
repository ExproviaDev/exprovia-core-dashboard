'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { FormProvider, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { DeleteCard, FormActions, FormCard, LoadError } from '@/components/FormPage';
import { HtmlField } from '@/components/HtmlField';
import { CustomSeo } from '@/components/SeoFields';
import { Button, Field, inputClass, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { pickDirty, showApiError } from '@/lib/formErrors';
import {
  caseStudyForm,
  MAX_METRICS,
  toCaseStudyBody,
  type CaseStudyForm as Values,
} from '@/schemas/caseStudy';
import { emptySeo, seoToForm, slugify } from '@/schemas/common';
import type { CaseStudy } from './types';

const empty: Values = {
  slug: '',
  clientName: '',
  title: '',
  summary: '',
  fullContentHtml: '',
  coverImage: '',
  metrics: [],
  customSeo: false,
  seoMetadata: emptySeo,
};
const toForm = (c: CaseStudy): Values => ({
  slug: c.slug,
  clientName: c.clientName,
  title: c.title,
  summary: c.summary,
  fullContentHtml: c.fullContentHtml,
  coverImage: c.coverImage ?? '',
  metrics: c.metrics ?? [],
  customSeo: !!c.seoMetadata,
  seoMetadata: seoToForm(c.seoMetadata),
});

const isImageLink = (v: string) => /^https?:\/\//i.test(v) && URL.canParse(v);

export function CaseStudyForm({ id }: { id?: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const caseStudy = useQuery({
    queryKey: ['case-study', id],
    queryFn: () => api.get<CaseStudy>(`/case-studies/${id}`),
    enabled: !!id,
  });
  const form = useForm<Values>({
    resolver: zodResolver(caseStudyForm),
    defaultValues: empty,
    values: caseStudy.data ? toForm(caseStudy.data) : undefined,
  });
  const { errors, isDirty, dirtyFields } = form.formState;
  // Next keeps a page alive (hidden) after you leave it: clear what was typed
  useEffect(() => () => form.reset(), [form]);
  const metrics = useFieldArray({ control: form.control, name: 'metrics' });

  const html = useWatch({ control: form.control, name: 'fullContentHtml' });
  const slug = useWatch({ control: form.control, name: 'slug' });
  const cover = (useWatch({ control: form.control, name: 'coverImage' }) ?? '').trim();
  const summaryLen = (useWatch({ control: form.control, name: 'summary' }) ?? '').length;

  const done = (msg: string) => {
    qc.invalidateQueries({ queryKey: ['list', '/case-studies'] });
    qc.removeQueries({ queryKey: ['case-study', id] });
    toast({ tone: 'green', message: msg });
    router.push('/case-studies');
  };
  const save = useMutation({
    mutationFn: (v: Values) =>
      id
        ? api.patch<CaseStudy>(
            `/case-studies/${id}`,
            // customSeo is not an API field: it travels as seoMetadata (the SEO or null)
            pickDirty(toCaseStudyBody(v), {
              ...dirtyFields,
              seoMetadata: dirtyFields.seoMetadata || dirtyFields.customSeo,
            }),
          )
        : api.post<CaseStudy>('/case-studies', toCaseStudyBody(v)),
    onSuccess: (c) => done(id ? `${c.title} was saved` : `${c.title} was added`),
    onError: (err) => showApiError(err, form.setError, 'slug'),
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/case-studies/${id}`),
    onSuccess: () => done(`${caseStudy.data?.title ?? 'The case study'} was deleted`),
    onError: (err) => showApiError(err),
  });

  if (id && caseStudy.isPending) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }
  if (caseStudy.isError) {
    return (
      <LoadError
        error={caseStudy.error}
        noun="case study"
        backHref="/case-studies"
        backLabel="All case studies"
        retrying={caseStudy.isFetching}
        onRetry={() => caseStudy.refetch()}
      />
    );
  }

  const title = form.register('title', {
    onChange: (e) => {
      // new case study: suggest a slug from the title until the user edits the slug
      if (!id && !form.getFieldState('slug').isDirty)
        form.setValue('slug', slugify(e.target.value, 255), { shouldValidate: form.formState.isSubmitted });
    },
  });
  const metricsError = errors.metrics?.message ?? errors.metrics?.root?.message;

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit((v) => save.mutate(v))}
        className="mx-auto max-w-3xl space-y-6"
      >
        <div className="space-y-2">
          <Link
            href="/case-studies"
            className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
          >
            ← All case studies
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {id ? caseStudy.data?.title : 'Add a case study'}
          </h1>
          {caseStudy.data && (
            <p className="text-sm text-ink-soft">Last changed {fmtDate(caseStudy.data.updatedAt)}</p>
          )}
        </div>

        <FormCard title="Basics" text="Who the work was for, and the story in a few sentences.">
          <Field label="Title" error={errors.title?.message}>
            {(fid, describedBy) => (
              <input
                id={fid}
                placeholder="e.g. Moving Acme to the cloud"
                autoComplete="off"
                className={inputClass}
                aria-invalid={!!errors.title}
                aria-describedby={describedBy}
                {...title}
              />
            )}
          </Field>
          <Field
            label="Short name (slug)"
            error={errors.slug?.message}
            hint={`The page address: /case-studies/${slug || '…'}. Lowercase letters, numbers and hyphens.`}
          >
            {(fid, describedBy) => (
              <input
                id={fid}
                placeholder="acme-cloud-move"
                autoComplete="off"
                spellCheck={false}
                className={`${inputClass} font-mono`}
                aria-invalid={!!errors.slug}
                aria-describedby={describedBy}
                {...form.register('slug')}
              />
            )}
          </Field>
          <Field label="Client" error={errors.clientName?.message}>
            {(fid, describedBy) => (
              <input
                id={fid}
                placeholder="e.g. Acme Ltd"
                autoComplete="off"
                className={inputClass}
                aria-invalid={!!errors.clientName}
                aria-describedby={describedBy}
                {...form.register('clientName')}
              />
            )}
          </Field>
          <Field
            label="Summary"
            error={errors.summary?.message}
            hint={
              <span className="flex justify-between gap-2">
                Shown on cards and lists, 10 to 1000 characters.
                <span className={`tabular-nums ${summaryLen > 1000 ? 'text-danger' : ''}`}>
                  {summaryLen} / 1000
                </span>
              </span>
            }
          >
            {(fid, describedBy) => (
              <textarea
                id={fid}
                rows={3}
                className={`${inputClass} resize-y`}
                aria-invalid={!!errors.summary}
                aria-describedby={describedBy}
                {...form.register('summary')}
              />
            )}
          </Field>
          <Field
            label="Cover image link (optional)"
            error={errors.coverImage?.message}
            hint="The big picture at the top of the page."
          >
            {(fid, describedBy) => (
              <input
                id={fid}
                type="url"
                inputMode="url"
                spellCheck={false}
                placeholder="https://…/cover.jpg"
                className={inputClass}
                aria-invalid={!!errors.coverImage}
                aria-describedby={describedBy}
                {...form.register('coverImage')}
              />
            )}
          </Field>
          {isImageLink(cover) && (
            // any domain, so a plain <img> instead of next/image
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cover}
              alt="Cover preview"
              className="h-24 rounded-xl border border-line object-cover"
            />
          )}
        </FormCard>

        <FormCard
          title="Results"
          text={`Numbers that show the result, e.g. “Faster pages: 3x”. Up to ${MAX_METRICS}.`}
        >
          {metrics.fields.length > 0 && (
            <ul className="space-y-3">
              {metrics.fields.map((m, i) => {
                const e = errors.metrics?.[i];
                return (
                  <li key={m.id} className="flex items-start gap-2">
                    <div className="grid flex-1 gap-2 sm:grid-cols-[1fr_10rem]">
                      <div className="space-y-1">
                        <input
                          aria-label={`Result ${i + 1} label`}
                          placeholder="Label, e.g. Faster pages"
                          autoComplete="off"
                          className={inputClass}
                          aria-invalid={!!e?.label}
                          {...form.register(`metrics.${i}.label`)}
                        />
                        {e?.label && <p className="text-xs font-medium text-danger">{e.label.message}</p>}
                      </div>
                      <div className="space-y-1">
                        <input
                          aria-label={`Result ${i + 1} value`}
                          placeholder="Value, e.g. 3x"
                          autoComplete="off"
                          className={inputClass}
                          aria-invalid={!!e?.value}
                          {...form.register(`metrics.${i}.value`)}
                        />
                        {e?.value && <p className="text-xs font-medium text-danger">{e.value.message}</p>}
                      </div>
                    </div>
                    <Button
                      variant="subtle"
                      className="mt-0.5 px-3"
                      aria-label={`Remove result ${i + 1}`}
                      onClick={() => metrics.remove(i)}
                    >
                      ✕
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
          {metricsError && (
            <p role="alert" className="text-xs font-medium text-danger">
              {metricsError}
            </p>
          )}
          <Button
            disabled={metrics.fields.length >= MAX_METRICS}
            onClick={() => metrics.append({ label: '', value: '' })}
          >
            + Add result
          </Button>
        </FormCard>

        <FormCard
          title="Page content (optional)"
          text="The full story, written in HTML. Unsafe parts (like scripts) are removed when you save."
        >
          <Field label="Content (HTML)" error={errors.fullContentHtml?.message}>
            {(fid, describedBy) => (
              <HtmlField
                id={fid}
                value={html}
                placeholder="<h2>The challenge</h2>&#10;<p>…</p>"
                aria-invalid={!!errors.fullContentHtml}
                aria-describedby={describedBy}
                {...form.register('fullContentHtml')}
              />
            )}
          </Field>
        </FormCard>

        <FormCard title="Google and sharing" text="How this page looks in search results and when shared.">
          <CustomSeo
            offText="Off: the website uses its default Google text. Turn it on to write your own."
            slugPath={`/case-studies/${slug || ''}`}
          />
        </FormCard>

        <FormActions
          editing={!!id}
          dirty={isDirty}
          saving={save.isPending}
          saveLabel="Add case study"
          onCancel={() => router.push('/case-studies')}
        />

        {id && caseStudy.data && (
          <DeleteCard
            title="Delete this case study"
            text="It is removed from every website. This cannot be undone."
            label="Delete case study"
            confirm={`Delete ${caseStudy.data.title}? It is removed from every website. This cannot be undone.`}
            deleting={remove.isPending}
            onDelete={() => remove.mutate()}
          />
        )}
      </form>
    </FormProvider>
  );
}
