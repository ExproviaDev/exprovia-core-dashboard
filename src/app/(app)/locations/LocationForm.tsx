'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { DeleteCard, FormActions, FormCard, LoadError } from '@/components/FormPage';
import { HtmlField } from '@/components/HtmlField';
import { CustomSeo } from '@/components/SeoFields';
import { Field, inputClass, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { pickDirty, showApiError } from '@/lib/formErrors';
import { useLeaveGuard } from '@/lib/useLeaveGuard';
import { emptySeo, seoToForm, slugify } from '@/schemas/common';
import { locationForm, toLocationBody, type LocationForm as Values } from '@/schemas/location';
import { useServiceOptions, type Location } from './types';

const empty: Values = {
  serviceId: '',
  citySlug: '',
  cityName: '',
  countryCode: '',
  localizedTitle: '',
  localizedContentHtml: '',
  schemaJson: '{}',
  customSeo: false,
  seoMetadata: emptySeo,
};
// API → form: JSON as pretty text, null SEO = switch off
const toForm = (l: Location): Values => ({
  serviceId: l.serviceId,
  citySlug: l.citySlug,
  cityName: l.cityName,
  countryCode: l.countryCode,
  localizedTitle: l.localizedTitle,
  localizedContentHtml: l.localizedContentHtml,
  schemaJson: JSON.stringify(l.schemaJson ?? {}, null, 2),
  customSeo: !!l.seoMetadata,
  seoMetadata: seoToForm(l.seoMetadata),
});

export function LocationForm({ id, serviceId }: { id?: string; serviceId?: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const services = useServiceOptions();
  const location = useQuery({
    queryKey: ['location', id],
    queryFn: () => api.get<Location>(`/locations/${id}`),
    enabled: !!id,
  });
  const form = useForm<Values>({
    resolver: zodResolver(locationForm),
    defaultValues: { ...empty, serviceId: serviceId ?? '' },
    values: location.data ? toForm(location.data) : undefined,
  });
  const { errors, isDirty, dirtyFields } = form.formState;
  useLeaveGuard(() => isDirty); // reload, links, Back: ask before the edits are lost
  // Next keeps a page alive (hidden) after you leave it: clear what was typed
  useEffect(() => () => form.reset(), [form]);

  const html = useWatch({ control: form.control, name: 'localizedContentHtml' });
  const pickedService = useWatch({ control: form.control, name: 'serviceId' });
  const citySlug = useWatch({ control: form.control, name: 'citySlug' });
  const serviceSlug = services.data?.find((s) => s.id === pickedService)?.slug;
  // The server builds the address from both slugs; show what it will be
  const fullSlug = serviceSlug && citySlug ? `${serviceSlug}-${citySlug}` : undefined;

  const done = (msg: string) => {
    qc.invalidateQueries({ queryKey: ['list', '/locations'] });
    qc.removeQueries({ queryKey: ['location', id] });
    toast({ tone: 'green', message: msg });
    router.push('/locations');
  };
  const save = useMutation({
    mutationFn: (v: Values) =>
      id
        ? api.patch<Location>(
            `/locations/${id}`,
            // customSeo is not an API field: it travels as seoMetadata (the SEO or null)
            pickDirty(toLocationBody(v), {
              ...dirtyFields,
              seoMetadata: dirtyFields.seoMetadata || dirtyFields.customSeo,
            }),
          )
        : api.post<Location>('/locations', toLocationBody(v)),
    onSuccess: (l) => done(id ? `${l.localizedTitle} was saved` : `${l.localizedTitle} was added`),
    // the same service + city twice → 409 on the address
    onError: (err) => showApiError(err, form.setError, 'citySlug'),
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/locations/${id}`),
    onSuccess: () => done(`${location.data?.localizedTitle ?? 'The city page'} was deleted`),
    onError: (err) => showApiError(err),
  });

  // wait for the services too: a <select> cannot show a value before its options exist
  if ((id && location.isPending) || services.isPending) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }
  if (location.isError || services.isError) {
    const failed = location.isError ? location : services;
    return (
      <LoadError
        error={failed.error!}
        noun="city page"
        backHref="/locations"
        backLabel="All city pages"
        retrying={failed.isFetching}
        onRetry={() => failed.refetch()}
      />
    );
  }

  const cityName = form.register('cityName', {
    onChange: (e) => {
      // new page: suggest the city slug from the name until the user edits the slug
      if (!id && !form.getFieldState('citySlug').isDirty)
        form.setValue('citySlug', slugify(e.target.value), { shouldValidate: form.formState.isSubmitted });
    },
  });

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-6">
        <div className="space-y-2">
          <Link
            href="/locations"
            className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
          >
            ← All city pages
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {id ? location.data?.localizedTitle : 'Add a city page'}
          </h1>
          {location.data && (
            <p className="text-sm text-ink-soft">Last changed {fmtDate(location.data.updatedAt)}</p>
          )}
        </div>

        <FormCard title="Service and city" text="Which service this page is about, and for which city.">
          <Field label="Service" error={errors.serviceId?.message}>
            {(fid, describedBy) => (
              <select
                id={fid}
                className={inputClass}
                aria-invalid={!!errors.serviceId}
                aria-describedby={describedBy}
                {...form.register('serviceId')}
              >
                <option value="">Pick a service</option>
                {services.data?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <div className="grid gap-5 sm:grid-cols-[1fr_9rem]">
            <Field label="City name" error={errors.cityName?.message}>
              {(fid, describedBy) => (
                <input
                  id={fid}
                  placeholder="e.g. Dhaka"
                  autoComplete="off"
                  className={inputClass}
                  aria-invalid={!!errors.cityName}
                  aria-describedby={describedBy}
                  {...cityName}
                />
              )}
            </Field>
            <Field label="Country code" error={errors.countryCode?.message} hint="e.g. BD, US">
              {(fid, describedBy) => (
                <input
                  id={fid}
                  placeholder="BD"
                  autoComplete="off"
                  spellCheck={false}
                  className={`${inputClass} uppercase`}
                  aria-invalid={!!errors.countryCode}
                  aria-describedby={describedBy}
                  {...form.register('countryCode')}
                />
              )}
            </Field>
          </div>
          <Field
            label="City short name (slug)"
            error={errors.citySlug?.message}
            hint={`The page address becomes ${fullSlug ?? '{service}-{city}'}. Lowercase letters, numbers and hyphens.`}
          >
            {(fid, describedBy) => (
              <input
                id={fid}
                placeholder="dhaka"
                autoComplete="off"
                spellCheck={false}
                className={`${inputClass} font-mono`}
                aria-invalid={!!errors.citySlug}
                aria-describedby={describedBy}
                {...form.register('citySlug')}
              />
            )}
          </Field>
        </FormCard>

        <FormCard
          title="Page content"
          text="The heading and the full page for this city. Unsafe parts (like scripts) are removed when you save."
        >
          <Field label="Page title" error={errors.localizedTitle?.message}>
            {(fid, describedBy) => (
              <input
                id={fid}
                placeholder="e.g. Cloud Architecture in Dhaka"
                autoComplete="off"
                className={inputClass}
                aria-invalid={!!errors.localizedTitle}
                aria-describedby={describedBy}
                {...form.register('localizedTitle')}
              />
            )}
          </Field>
          <Field label="Content (HTML)" error={errors.localizedContentHtml?.message}>
            {(fid, describedBy) => (
              <HtmlField
                id={fid}
                value={html}
                placeholder="<h2>Cloud experts in Dhaka</h2>&#10;<p>…</p>"
                aria-invalid={!!errors.localizedContentHtml}
                aria-describedby={describedBy}
                {...form.register('localizedContentHtml')}
              />
            )}
          </Field>
        </FormCard>

        <FormCard
          title="Search engine data"
          text="Extra details for Google in schema.org JSON. Leave it as {} if you are not sure."
        >
          <Field label="Schema JSON" error={errors.schemaJson?.message}>
            {(fid, describedBy) => (
              <textarea
                id={fid}
                rows={6}
                spellCheck={false}
                className={`${inputClass} resize-y font-mono text-xs leading-relaxed`}
                aria-invalid={!!errors.schemaJson}
                aria-describedby={describedBy}
                {...form.register('schemaJson')}
              />
            )}
          </Field>
        </FormCard>

        <FormCard title="Google and sharing" text="How this page looks in search results and when shared.">
          <CustomSeo
            offText="Off: this page uses its service’s Google text. Turn it on to write its own."
            slugPath={fullSlug ? `/${fullSlug}` : undefined}
          />
        </FormCard>

        <FormActions
          editing={!!id}
          dirty={isDirty}
          saving={save.isPending}
          saveLabel="Add city page"
          onCancel={() => router.push('/locations')}
        />

        {id && location.data && (
          <DeleteCard
            title="Delete this city page"
            text="It is removed from every website. This cannot be undone."
            label="Delete city page"
            confirm={`Delete ${location.data.localizedTitle}? It is removed from every website. This cannot be undone.`}
            deleting={remove.isPending}
            onDelete={() => remove.mutate()}
          />
        )}
      </form>
    </FormProvider>
  );
}
