'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { HtmlField } from '@/components/HtmlField';
import { SeoFields } from '@/components/SeoFields';
import { Button, ConfirmButton, Field, inputClass, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { pickDirty, showApiError } from '@/lib/formErrors';
import { emptySeo, slugify } from '@/schemas/common';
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
  seoMetadata: { ...emptySeo, ...s.seoMetadata, ogImage: s.seoMetadata?.ogImage ?? '' },
});

const card = 'space-y-5 rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6';

function Card({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <section className={card}>
      <div className="space-y-1">
        <h2 className="font-semibold text-ink">{title}</h2>
        {text && <p className="text-sm text-ink-soft">{text}</p>}
      </div>
      {children}
    </section>
  );
}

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
    const missing = service.error instanceof ApiError && [400, 404].includes(service.error.status);
    return (
      <div
        role="alert"
        className="mx-auto max-w-md space-y-3 rounded-3xl border border-line bg-surface p-8 text-center shadow-sm"
      >
        <p className="font-semibold text-ink">
          {missing ? 'Service not found' : 'Could not load this service'}
        </p>
        <p className="text-sm text-ink-soft">
          {missing ? 'It may have been deleted, or the link is wrong.' : service.error.message}
        </p>
        <div className="flex justify-center gap-2">
          {!missing && (
            <Button loading={service.isFetching} onClick={() => service.refetch()}>
              Try again
            </Button>
          )}
          <Link
            href="/services"
            className="inline-flex items-center px-4 text-sm font-semibold text-accent hover:underline"
          >
            ← All services
          </Link>
        </div>
      </div>
    );
  }

  const title = form.register('title', {
    onChange: (e) => {
      // new service: suggest a slug from the title until the user edits the slug
      if (!id && !form.getFieldState('slug').isDirty) form.setValue('slug', slugify(e.target.value, 255));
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

        <Card title="Basics" text="The name and the short text shown in lists and cards.">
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
        </Card>

        <Card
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
        </Card>

        <Card title="Google and sharing" text="How this page looks in search results and when shared.">
          <SeoFields slugPath={`/services/${slug || ''}`} />
        </Card>

        <div className="sticky bottom-0 z-10 -mx-1 flex flex-col-reverse gap-2 rounded-2xl border border-line bg-surface/90 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          <p className="hidden text-sm text-ink-soft sm:block">
            {id
              ? isDirty
                ? 'You have unsaved changes.'
                : 'No changes yet.'
              : 'Fill in the form, then save.'}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button onClick={() => router.push('/services')}>Cancel</Button>
            <Button type="submit" variant="primary" loading={save.isPending} disabled={!!id && !isDirty}>
              {id ? 'Save changes' : 'Add service'}
            </Button>
          </div>
        </div>

        {id && service.data && (
          <section className="flex flex-col gap-3 rounded-3xl border border-danger/30 bg-danger-soft/40 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="space-y-1">
              <h2 className="font-semibold text-ink">Delete this service</h2>
              <p className="text-sm text-ink-soft">Its city pages are deleted too. This cannot be undone.</p>
            </div>
            <ConfirmButton
              label="Delete service"
              message={`Delete ${service.data.title}? Its city pages and its place on every website are removed too. This cannot be undone.`}
              loading={remove.isPending}
              onConfirm={() => remove.mutate()}
            />
          </section>
        )}
      </form>
    </FormProvider>
  );
}
