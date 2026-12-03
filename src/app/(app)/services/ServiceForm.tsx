'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { HtmlField } from '@/components/HtmlField';
import { SeoFields } from '@/components/SeoFields';
import { DeleteCard, FormActions, FormCard, LoadError } from '@/components/FormPage';
import { Field, inputClass, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { pickDirty, showApiError } from '@/lib/formErrors';
import { emptySeo, seoToForm, slugify } from '@/schemas/common';
import { serviceForm, toServiceBody, type ServiceForm as Values } from '@/schemas/service';
import type { Service } from './types';

const empty: Values = {
  slug: '',
  title: '',
  shortDescription: '',
  fullContentHtml: '',
  iconName: '',
  seoMetadata: emptySeo,
};
// API → form: null becomes '' (inputs cannot hold null)
const toForm = (s: Service): Values => ({
  slug: s.slug,
  title: s.title,
  shortDescription: s.shortDescription,
  fullContentHtml: s.fullContentHtml,
  iconName: s.iconName ?? '',
  seoMetadata: seoToForm(s.seoMetadata),
});

// The pattern every content form follows (locations, case studies)
export function ServiceForm({ id }: { id?: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const service = useQuery({
    queryKey: ['service', id],
    queryFn: () => api.get<Service>(`/services/${id}`),
    enabled: !!id,
  });
  const form = useForm<Values>({
    resolver: zodResolver(serviceForm),
    defaultValues: empty, // defaults live here, not in zod
    values: service.data ? toForm(service.data) : undefined, // fills the form once loaded
  });
  const { errors, isDirty, dirtyFields } = form.formState;
  // Next keeps a page alive (hidden) after you leave it. Clear what was typed,
  // or "New service" opens with the last service still filled in.
  useEffect(() => () => form.reset(), [form]);
  const html = useWatch({ control: form.control, name: 'fullContentHtml' });
  const slug = useWatch({ control: form.control, name: 'slug' });
  const shortLen = (useWatch({ control: form.control, name: 'shortDescription' }) ?? '').length;

  const done = (msg: string) => {
    qc.invalidateQueries({ queryKey: ['list', '/services'] });
    qc.removeQueries({ queryKey: ['service', id] });
    toast({ tone: 'green', message: msg });
    router.push('/services');
  };
  const save = useMutation({
    mutationFn: (v: Values) =>
      id
        ? api.patch<Service>(`/services/${id}`, toServiceBody(pickDirty(v, dirtyFields)))
        : api.post<Service>('/services', toServiceBody(v)),
    onSuccess: (s) => done(id ? `${s.title} was saved` : `${s.title} was added`),
    onError: (err) => showApiError(err, form.setError, 'slug'),
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/services/${id}`),
    onSuccess: () => done(`${service.data?.title ?? 'The service'} was deleted`),
    onError: (err) => showApiError(err),
  });

  if (id && service.isPending) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }
  if (service.isError) {
    return (
      <LoadError
        error={service.error}
        noun="service"
        backHref="/services"
        backLabel="All services"
        retrying={service.isFetching}
        onRetry={() => service.refetch()}
      />
    );
  }

  const title = form.register('title', {
    onChange: (e) => {
      // new service: suggest a slug from the title until the user edits the slug
      if (!id && !form.getFieldState('slug').isDirty)
        form.setValue('slug', slugify(e.target.value, 255), { shouldValidate: form.formState.isSubmitted });
    },
  });

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit((v) => save.mutate(v))}
        className="mx-auto max-w-3xl space-y-6"
      >
        <div className="space-y-2">
          <Link
            href="/services"
            className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
          >
            ← All services
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {id ? service.data?.title : 'Add a new service'}
          </h1>
          {service.data && (
            <p className="text-sm text-ink-soft">Last changed {fmtDate(service.data.updatedAt)}</p>
          )}
        </div>

        <FormCard title="Basics" text="The name and the short text shown in lists and cards.">
          <Field label="Title" error={errors.title?.message}>
            {(fid, describedBy) => (
              <input
                id={fid}
                placeholder="e.g. Cloud Architecture"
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
            hint={`The page address: /services/${slug || '…'}. Lowercase letters, numbers and hyphens.`}
          >
            {(fid, describedBy) => (
              <input
                id={fid}
                placeholder="cloud-architecture"
                autoComplete="off"
                spellCheck={false}
                className={`${inputClass} font-mono`}
                aria-invalid={!!errors.slug}
                aria-describedby={describedBy}
                {...form.register('slug')}
              />
            )}
          </Field>
          <Field
            label="Short description"
            error={errors.shortDescription?.message}
            hint={
              <span className="flex justify-between gap-2">
                One or two sentences, 10 to 500 characters.
                <span className={`tabular-nums ${shortLen > 500 ? 'text-danger' : ''}`}>
                  {shortLen} / 500
                </span>
              </span>
            }
          >
            {(fid, describedBy) => (
              <textarea
                id={fid}
                rows={3}
                className={`${inputClass} resize-y`}
                aria-invalid={!!errors.shortDescription}
                aria-describedby={describedBy}
                {...form.register('shortDescription')}
              />
            )}
          </Field>
          <Field
            label="Icon name (optional)"
            error={errors.iconName?.message}
            hint="The icon the website shows next to this service, e.g. cloud, code or server."
          >
            {(fid, describedBy) => (
              <input
                id={fid}
                placeholder="cloud"
                autoComplete="off"
                spellCheck={false}
                className={inputClass}
                aria-invalid={!!errors.iconName}
                aria-describedby={describedBy}
                {...form.register('iconName')}
              />
            )}
          </Field>
        </FormCard>

        <FormCard
          title="Page content"
          text="The full page, written in HTML. Press Preview to see it. Unsafe parts (like scripts) are removed when you save."
        >
          <Field label="Content (HTML)" error={errors.fullContentHtml?.message}>
            {(fid, describedBy) => (
              <HtmlField
                id={fid}
                value={html}
                placeholder="<h2>What we do</h2>&#10;<p>…</p>"
                aria-invalid={!!errors.fullContentHtml}
                aria-describedby={describedBy}
                {...form.register('fullContentHtml')}
              />
            )}
          </Field>
        </FormCard>

        <FormCard title="Google and sharing" text="How this page looks in search results and when shared.">
          <SeoFields slugPath={`/services/${slug || ''}`} />
        </FormCard>

        <FormActions
          editing={!!id}
          dirty={isDirty}
          saving={save.isPending}
          saveLabel="Add service"
          onCancel={() => router.push('/services')}
        />

        {id && service.data && (
          <DeleteCard
            title="Delete this service"
            text="Its city pages are deleted too. This cannot be undone."
            label="Delete service"
            confirm={`Delete ${service.data.title}? Its city pages and its place on every website are removed too. This cannot be undone.`}
            deleting={remove.isPending}
            onDelete={() => remove.mutate()}
          />
        )}
      </form>
    </FormProvider>
  );
}
