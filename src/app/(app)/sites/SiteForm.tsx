'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { copyText, ShowOnceKeyModal } from '@/components/ShowOnceKeyModal';
import { TagsInput } from '@/components/TagsInput';
import { Badge, Button, ConfirmButton, Field, inputClass, Spinner, Switch } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { pickDirty, showApiError } from '@/lib/formErrors';
import { useLeaveGuard } from '@/lib/useLeaveGuard';
import { slugify } from '@/schemas/common';
import { siteForm, toSiteBody, type SiteForm as Values } from '@/schemas/site';
import type { Site, SiteWithKey } from './types';

const empty: Values = {
  name: '',
  slug: '',
  allowedOrigins: [],
  revalidationUrl: '',
  aiSystemPrompt: '',
  isActive: true,
};
const toForm = (s: Site): Values => ({
  name: s.name,
  slug: s.slug,
  allowedOrigins: s.allowedOrigins,
  revalidationUrl: s.revalidationUrl ?? '',
  aiSystemPrompt: s.aiSystemPrompt ?? '',
  isActive: s.isActive,
});

const card = 'space-y-6 rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-8';
// Two fields side by side on wider screens, one under the other on phones
const row = 'grid gap-6 md:grid-cols-2 md:items-start';

export function SiteForm({ id }: { id?: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  // the new key lives only in component state, never in the query cache
  const [newKey, setNewKey] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [showSecret, setShowSecret] = useState(false);

  const site = useQuery({
    queryKey: ['site', id],
    queryFn: () => api.get<Site>(`/sites/${id}`),
    enabled: !!id,
  });
  const form = useForm<Values>({
    resolver: zodResolver(siteForm),
    defaultValues: empty,
    values: site.data ? toForm(site.data) : undefined, // fills the form once loaded
  });
  const { errors, isDirty, dirtyFields } = form.formState;
  useLeaveGuard(() => isDirty); // reload, links, Back: ask before the edits are lost
  // Next keeps a page alive (hidden) after you leave it. Clear what was typed and
  // hide the secret again, or the next visit starts with the old values.
  useEffect(
    () => () => {
      form.reset();
      setShowSecret(false);
      setCreatedId(null);
    },
    [form],
  );

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['sites'] });
    if (id) qc.invalidateQueries({ queryKey: ['site', id] });
  };

  const save = useMutation({
    mutationFn: (v: Values) =>
      id
        ? api.patch<SiteWithKey>(`/sites/${id}`, toSiteBody(pickDirty(v, dirtyFields)))
        : api.post<SiteWithKey>('/sites', toSiteBody(v)),
    onSuccess: (data) => {
      refresh();
      if (id) {
        toast({ tone: 'green', message: `${data.name} was saved` });
      } else if (data.apiKey) {
        // go to the edit page only after the key modal closes, or the key is lost with this page
        setCreatedId(data.id);
        setNewKey(data.apiKey);
      }
    },
    onError: (e) => showApiError(e, form.setError, 'slug'),
  });
  const rotateKey = useMutation({
    mutationFn: () => api.post<SiteWithKey>(`/sites/${id}/rotate-key`),
    onSuccess: (d) => {
      refresh();
      if (d.apiKey) setNewKey(d.apiKey);
    },
    onError: (e) => showApiError(e),
  });
  const rotateSecret = useMutation({
    mutationFn: () => api.post<Site>(`/sites/${id}/rotate-revalidation-secret`),
    onSuccess: () => {
      refresh();
      setShowSecret(true);
      toast({ tone: 'green', message: 'New secret made. Put it in the website’s settings (env).' });
    },
    onError: (e) => showApiError(e),
  });

  if (id && site.isPending) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }
  if (site.isError) {
    const missing = site.error instanceof ApiError && [400, 404].includes(site.error.status);
    return (
      <div
        role="alert"
        className="mx-auto max-w-md space-y-3 rounded-3xl border border-line bg-surface p-8 text-center shadow-sm"
      >
        <p className="font-semibold text-ink">
          {missing ? 'Website not found' : 'Could not load this website'}
        </p>
        <p className="text-sm text-ink-soft">
          {missing ? 'It may have been removed, or the link is wrong.' : site.error.message}
        </p>
        <div className="flex justify-center gap-2">
          {!missing && (
            <Button loading={site.isFetching} onClick={() => site.refetch()}>
              Try again
            </Button>
          )}
          <Link
            href="/sites"
            className="inline-flex items-center px-4 text-sm font-semibold text-accent hover:underline"
          >
            ← All websites
          </Link>
        </div>
      </div>
    );
  }

  const name = form.register('name', {
    onChange: (e) => {
      // new site: suggest a slug from the name until the user edits the slug
      if (!id && !form.getFieldState('slug').isDirty)
        form.setValue('slug', slugify(e.target.value), { shouldValidate: form.formState.isSubmitted });
    },
  });

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/sites"
          className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
        >
          ← All websites
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {id ? site.data?.name : 'Add a new website'}
          </h1>
          {site.data &&
            (site.data.isActive ? <Badge tone="green">Live</Badge> : <Badge tone="red">Turned off</Badge>)}
        </div>
        {!id && (
          <p className="text-ink-soft">
            After saving you get a secret key once. The website uses it to read its content from here.
          </p>
        )}
      </div>

      <form noValidate onSubmit={form.handleSubmit((v) => save.mutate(v))} className={card}>
        <h2 className="text-lg font-bold text-ink">Details</h2>

        <div className={row}>
          <Field label="Website name" error={errors.name?.message}>
            {(fid, describedBy) => (
              <input
                id={fid}
                placeholder="e.g. Exprovia Cloud"
                autoComplete="off"
                className={inputClass}
                aria-invalid={!!errors.name}
                aria-describedby={describedBy}
                {...name}
              />
            )}
          </Field>

          <Field
            label="Short name (slug)"
            error={errors.slug?.message}
            hint="Used inside links and code. Lowercase letters, numbers and hyphens, e.g. exprovia-cloud."
          >
            {(fid, describedBy) => (
              <input
                id={fid}
                placeholder="exprovia-cloud"
                autoComplete="off"
                spellCheck={false}
                className={`${inputClass} font-mono`}
                aria-invalid={!!errors.slug}
                aria-describedby={describedBy}
                {...form.register('slug')}
              />
            )}
          </Field>
        </div>

        <div className={row}>
          <Field
            label="Website addresses"
            error={errors.allowedOrigins?.message ?? errors.allowedOrigins?.root?.message}
            hint="Only these addresses may use the key. Type https://example.com and press Enter. Add the www one too if you use it."
          >
            {(fid, describedBy) => (
              <Controller
                control={form.control}
                name="allowedOrigins"
                render={({ field }) => (
                  <TagsInput
                    id={fid}
                    describedBy={describedBy}
                    value={field.value}
                    onChange={field.onChange}
                    max={20}
                    placeholder="https://example.com"
                    invalid={!!(errors.allowedOrigins?.message ?? errors.allowedOrigins?.root)}
                    // a bad address has its error at allowedOrigins.N
                    errors={field.value.map((_, i) => errors.allowedOrigins?.[i]?.message)}
                  />
                )}
              />
            )}
          </Field>

          <Field
            label="Refresh link (optional)"
            error={errors.revalidationUrl?.message}
            hint="When content changes here, we call this link so the website shows it right away."
          >
            {(fid, describedBy) => (
              <input
                id={fid}
                type="url"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                placeholder="https://example.com/api/revalidate"
                className={inputClass}
                aria-invalid={!!errors.revalidationUrl}
                aria-describedby={describedBy}
                {...form.register('revalidationUrl')}
              />
            )}
          </Field>
        </div>

        <Field
          label="AI assistant instructions (optional)"
          error={errors.aiSystemPrompt?.message}
          hint="How the website’s AI helper should talk, e.g. its tone and what to focus on."
        >
          {(fid, describedBy) => (
            <textarea
              id={fid}
              rows={5}
              className={`${inputClass} resize-y`}
              aria-invalid={!!errors.aiSystemPrompt}
              aria-describedby={describedBy}
              {...form.register('aiSystemPrompt')}
            />
          )}
        </Field>

        <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-canvas/40 p-4">
          <div>
            <p className="text-sm font-semibold text-ink">Website is live</p>
            <p className="text-xs text-ink-soft">
              Turn off to stop this website reading content, without deleting it.
            </p>
          </div>
          <Switch label="" aria-label="Website is live" {...form.register('isActive')} />
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
          <Button onClick={() => router.push('/sites')}>Cancel</Button>
          <Button type="submit" variant="primary" loading={save.isPending} disabled={!!id && !isDirty}>
            {id ? 'Save changes' : 'Add website'}
          </Button>
        </div>
      </form>

      {site.data && (
        <section aria-labelledby="keys" className={card}>
          <div className="space-y-1">
            <h2 id="keys" className="text-lg font-bold text-ink">
              Keys
            </h2>
            <p className="text-sm text-ink-soft">
              Make a new one if a key leaked or a developer left. The old one stops working at once, so update
              the website’s settings (env) right after.
            </p>
          </div>

          <KeyRow
            title="Website key"
            help="Lets the website read its content. Only the start is kept here."
            value={<code className="font-mono text-sm text-ink">{site.data.apiKeyPrefix}…</code>}
            action={
              <ConfirmButton
                label="Make new key"
                message={`Make a new key for ${site.data.name}? The old key stops working right away and the website breaks until its settings have the new key.`}
                loading={rotateKey.isPending}
                onConfirm={() => rotateKey.mutate()}
              />
            }
          />

          <KeyRow
            title="Refresh secret"
            help="The website checks this when we call its refresh link."
            value={
              <span className="flex flex-wrap items-center gap-1">
                <code className="font-mono text-sm break-all text-ink">
                  {!site.data.revalidationSecret
                    ? 'None yet'
                    : showSecret
                      ? site.data.revalidationSecret
                      : '•'.repeat(16)}
                </code>
                {site.data.revalidationSecret && (
                  <>
                    <Button variant="subtle" className="px-2.5 py-1" onClick={() => setShowSecret((s) => !s)}>
                      {showSecret ? 'Hide' : 'Show'}
                    </Button>
                    <Button
                      variant="subtle"
                      className="px-2.5 py-1"
                      onClick={() => copyText(site.data.revalidationSecret!, 'Secret copied')}
                    >
                      Copy
                    </Button>
                  </>
                )}
              </span>
            }
            action={
              <ConfirmButton
                label="Make new secret"
                message={`Make a new refresh secret for ${site.data.name}? The old one stops working right away.`}
                loading={rotateSecret.isPending}
                onConfirm={() => rotateSecret.mutate()}
              />
            }
          />
        </section>
      )}

      {newKey && (
        <ShowOnceKeyModal
          apiKey={newKey}
          onClose={() => {
            setNewKey(null);
            if (createdId) router.replace(`/sites/edit?id=${createdId}`);
          }}
        />
      )}
    </div>
  );
}

function KeyRow({
  title,
  help,
  value,
  action,
}: {
  title: string;
  help: string;
  value: ReactNode;
  action: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <p className="text-sm font-semibold text-ink">{title}</p>
        <p className="text-xs text-ink-soft">{help}</p>
        <div>{value}</div>
      </div>
      <div className="shrink-0">{action}</div>
    </div>
  );
}
