'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { LoadError } from '@/components/FormPage';
import { TagsInput } from '@/components/TagsInput';
import { Badge, Button, ConfirmButton, Field, inputClass, Modal, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { slugify } from '@/schemas/common';
import {
  categoryForm,
  DEFAULT_CATEGORY_COLOR,
  SERVICE_ICONS,
  SERVICE_STATUSES,
  type CategoryForm,
} from '@/schemas/service';
import { CATEGORIES_KEY, STATUS_LABEL, useCategories, type Category, type CategoryRow } from '../types';
import { SiteChecks, SiteModeChoice, siteNames, useSiteOptions } from '../websites';

const box = 'rounded-3xl border border-line bg-surface shadow-sm';
const empty: CategoryForm = {
  name: '',
  slug: '',
  tagline: '',
  description: '',
  cardDescription: '',
  tags: [],
  icon: '' as CategoryForm['icon'],
  color: DEFAULT_CATEGORY_COLOR,
  imageUrl: '',
  leadFormEnabled: false,
  status: 'draft',
  allSites: true,
  siteIds: [],
};

export default function CategoriesPage() {
  const qc = useQueryClient();
  const list = useCategories();
  const sites = useSiteOptions();
  // undefined = closed, null = new, id = edit
  const [editing, setEditing] = useState<string | null | undefined>(undefined);

  const reorder = useMutation({
    mutationFn: (ids: string[]) => api.put('/service-categories/reorder', { ids }),
    onMutate: async (ids) => {
      // move the rows at once; the server answer confirms it
      await qc.cancelQueries({ queryKey: CATEGORIES_KEY });
      const before = qc.getQueryData<CategoryRow[]>(CATEGORIES_KEY);
      if (before)
        qc.setQueryData(
          CATEGORIES_KEY,
          ids.map((id) => before.find((c) => c.id === id)!),
        );
      return { before };
    },
    onError: (err, _ids, ctx) => {
      if (ctx?.before) qc.setQueryData(CATEGORIES_KEY, ctx.before);
      showApiError(err);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  });
  const move = (i: number, to: number) => {
    const ids = (list.data ?? []).map((c) => c.id);
    const [id] = ids.splice(i, 1);
    ids.splice(to, 0, id!);
    reorder.mutate(ids);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <Link
            href="/services"
            className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
          >
            ← All services
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Main services</h1>
          <p className="max-w-3xl text-ink-soft">
            The big blocks on /services and in the mega menu (01/06 …). Each holds its service cards. A
            website shows the ones it is on; the featured ones (Mappings → Main services) are its home page
            cards. Moving one here sets this order on every website.
          </p>
        </div>
        <Button variant="primary" className="shrink-0 whitespace-nowrap" onClick={() => setEditing(null)}>
          <span aria-hidden className="text-lg leading-none">
            +
          </span>
          New main service
        </Button>
      </header>

      {list.isPending ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : list.isError ? (
        <LoadError
          error={list.error}
          noun="main services"
          backHref="/services"
          backLabel="All services"
          retrying={list.isFetching}
          onRetry={() => list.refetch()}
        />
      ) : (
        <ol className="space-y-3">
          {list.data.map((c, i) => (
            <li key={c.id} className={`${box} flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5`}>
              <span className="w-12 shrink-0 font-mono text-sm text-ink-faint tabular-nums">
                {String(i + 1).padStart(2, '0')}/{String(list.data.length).padStart(2, '0')}
              </span>
              {c.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={c.imageUrl}
                  alt=""
                  className="size-14 shrink-0 rounded-xl border border-line object-cover"
                />
              ) : (
                <span
                  title="No picture yet: open Edit to add the link"
                  className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-dashed border-warning/50 text-xs text-warning"
                >
                  No picture
                </span>
              )}
              <div className="min-w-0 flex-1 space-y-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span
                    aria-hidden
                    title={c.color}
                    className="size-3 shrink-0 rounded-full ring-1 ring-ink/10"
                    style={{ backgroundColor: c.color }}
                  />
                  <span className="font-bold text-ink">{c.name}</span>
                  <Badge tone={c.status === 'published' ? 'green' : 'gray'}>{STATUS_LABEL[c.status]}</Badge>
                  {c.leadFormEnabled && <Badge tone="blue">Lead form</Badge>}
                </p>
                <p className="text-sm text-ink-soft">{c.tagline}</p>
                <p className="text-xs text-ink-faint">
                  <span className="font-mono">/services#{c.slug}</span> ·{' '}
                  <Link
                    href={`/services?categoryId=${c.id}`}
                    className="font-medium text-accent hover:underline"
                  >
                    {c.serviceCount} {c.serviceCount === 1 ? 'service' : 'services'}
                  </Link>
                </p>
                <p className="text-xs text-ink-soft">
                  {!!sites.data?.length && sites.data.every((s) => c.siteIds.includes(s.id)) ? (
                    'On every website'
                  ) : c.siteIds.length === 0 ? (
                    <span className="font-semibold text-warning">On no website</span>
                  ) : (
                    <>
                      <span className="font-semibold text-warning">Only on:</span>{' '}
                      {siteNames(sites.data, c.siteIds).join(', ') || `${c.siteIds.length} websites`}
                    </>
                  )}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  variant="subtle"
                  className="size-10 px-0"
                  aria-label={`Move ${c.name} up`}
                  title="Move up"
                  disabled={i === 0 || reorder.isPending}
                  onClick={() => move(i, i - 1)}
                >
                  ↑
                </Button>
                <Button
                  variant="subtle"
                  className="size-10 px-0"
                  aria-label={`Move ${c.name} down`}
                  title="Move down"
                  disabled={i === list.data.length - 1 || reorder.isPending}
                  onClick={() => move(i, i + 1)}
                >
                  ↓
                </Button>
                <Button onClick={() => setEditing(c.id)}>Edit</Button>
              </div>
            </li>
          ))}
        </ol>
      )}

      {editing !== undefined && (
        <CategoryModal
          id={editing}
          serviceCount={list.data?.find((c) => c.id === editing)?.serviceCount ?? 0}
          onClose={() => setEditing(undefined)}
        />
      )}
    </div>
  );
}

/** The picture from the link, so a wrong link shows before saving */
function PicturePreview({ url }: { url: string }) {
  const link = url.trim();
  if (!/^https:\/\/\S+$/.test(link)) return null;
  // key: a new link starts fresh, without the last one's error
  return <PictureBox key={link} src={link} />;
}

function PictureBox({ src }: { src: string }) {
  const [broken, setBroken] = useState(false);
  return broken ? (
    <p role="alert" className="rounded-2xl border border-dashed border-danger/40 p-4 text-sm text-danger">
      This link does not open as a picture. Check that it is the picture file itself (.png, .jpg, .webp,
      .svg).
    </p>
  ) : (
    <div className="rounded-2xl border border-line bg-canvas p-2">
      {/* any https host, so a plain img rather than next/image (which needs each host listed) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt="Picture preview"
        className="max-h-48 w-full rounded-xl object-contain"
        onError={() => setBroken(true)}
      />
    </div>
  );
}

/** Add or edit one main service. Mounted only while open, so it starts clean each time. */
function CategoryModal({
  id,
  serviceCount,
  onClose,
}: {
  id: string | null;
  serviceCount: number;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const one = useQuery({
    queryKey: ['service-category', id],
    queryFn: () => api.get<Category>(`/service-categories/${id}`),
    enabled: !!id,
  });
  const sites = useSiteOptions();
  const allIds = sites.data?.map((s) => s.id);
  const form = useForm<CategoryForm>({
    resolver: zodResolver(categoryForm),
    defaultValues: empty,
    values: one.data
      ? {
          name: one.data.name,
          slug: one.data.slug,
          tagline: one.data.tagline,
          description: one.data.description,
          cardDescription: one.data.cardDescription,
          tags: one.data.tags,
          icon: one.data.icon as CategoryForm['icon'],
          color: one.data.color,
          imageUrl: one.data.imageUrl ?? '',
          leadFormEnabled: one.data.leadFormEnabled,
          status: one.data.status,
          allSites: !!allIds?.length && allIds.every((s) => one.data.siteIds.includes(s)),
          siteIds: one.data.siteIds,
        }
      : undefined,
  });
  const { errors, isDirty } = form.formState;
  const slug = useWatch({ control: form.control, name: 'slug' });
  const imageUrl = useWatch({ control: form.control, name: 'imageUrl' });
  const allSites = useWatch({ control: form.control, name: 'allSites' });

  const done = (msg: string) => {
    qc.invalidateQueries({ queryKey: CATEGORIES_KEY });
    qc.invalidateQueries({ queryKey: ['list', '/services'] });
    qc.removeQueries({ queryKey: ['service-category', id] });
    toast({ tone: 'green', message: msg });
    onClose();
  };
  const save = useMutation({
    mutationFn: async ({ allSites, siteIds, ...v }: CategoryForm) => {
      const c = id
        ? await api.patch<Category>(`/service-categories/${id}`, v)
        : await api.post<Category>('/service-categories', v);
      // the websites are saved apart, and only when they changed. Every website = all of today's websites.
      if (allSites && !allIds) throw new Error('The websites could not be loaded. Close this and try again.');
      const want = allSites ? allIds! : siteIds;
      const had = one.data?.siteIds ?? [];
      if (want.length !== had.length || want.some((s) => !had.includes(s)))
        await api.put(`/service-categories/${c.id}/sites`, { siteIds: want });
      return c;
    },
    onSuccess: (c) => done(id ? `${c.name} was saved` : `${c.name} was added at the end`),
    onError: (err) => showApiError(err, form.setError, 'slug'),
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/service-categories/${id}`),
    onSuccess: () => done(`${one.data?.name ?? 'The main service'} was deleted`),
    onError: (err) => showApiError(err),
  });

  const name = form.register('name', {
    onChange: (e) => {
      if (!id && !form.getFieldState('slug').isDirty)
        form.setValue('slug', slugify(e.target.value, 100), { shouldValidate: form.formState.isSubmitted });
    },
  });
  const select = (field: 'icon' | 'status', label: string, options: { value: string; label: string }[]) => (
    <Field label={label} error={errors[field]?.message}>
      {(fid, d) => (
        <select
          id={fid}
          className={inputClass}
          aria-invalid={!!errors[field]}
          aria-describedby={d}
          {...form.register(field)}
        >
          {field !== 'status' && (
            <option value="" disabled>
              Pick one
            </option>
          )}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
  const text = (
    field: 'tagline' | 'description' | 'cardDescription',
    label: string,
    hint: string,
    rows?: number,
  ) => (
    <Field label={label} error={errors[field]?.message} hint={hint}>
      {(fid, d) =>
        rows ? (
          <textarea
            id={fid}
            rows={rows}
            className={`${inputClass} resize-y`}
            aria-invalid={!!errors[field]}
            aria-describedby={d}
            {...form.register(field)}
          />
        ) : (
          <input
            id={fid}
            autoComplete="off"
            className={inputClass}
            aria-invalid={!!errors[field]}
            aria-describedby={d}
            {...form.register(field)}
          />
        )
      }
    </Field>
  );

  return (
    <Modal
      open
      onClose={onClose}
      title={id ? `Edit ${one.data?.name ?? 'main service'}` : 'New main service'}
      wide
    >
      {id && one.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      ) : (
        <form noValidate onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" error={errors.name?.message}>
              {(fid, d) => (
                <input
                  id={fid}
                  autoComplete="off"
                  placeholder="AI Agents & Automation"
                  className={inputClass}
                  aria-invalid={!!errors.name}
                  aria-describedby={d}
                  {...name}
                />
              )}
            </Field>
            <Field
              label="Short name (slug)"
              error={errors.slug?.message}
              hint={`Anchor: /services#${slug || '…'}`}
            >
              {(fid, d) => (
                <input
                  id={fid}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="ai-agents"
                  className={`${inputClass} font-mono`}
                  aria-invalid={!!errors.slug}
                  aria-describedby={d}
                  {...form.register('slug')}
                />
              )}
            </Field>
          </div>
          {text('tagline', 'Tagline', 'The colored line in its block on /services.')}
          {text('description', 'Text on /services', 'Beside its service cards.', 3)}
          {text('cardDescription', 'Text on the home card', 'Usually a bit longer.', 3)}
          <Field
            label="Chips on the home card (optional)"
            error={errors.tags?.message ?? errors.tags?.[0]?.message}
            hint="Type, then press Enter. At most 8."
          >
            {(fid, d) => (
              <Controller
                control={form.control}
                name="tags"
                render={({ field }) => (
                  <TagsInput id={fid} value={field.value} onChange={field.onChange} max={8} describedBy={d} />
                )}
              />
            )}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            {select(
              'icon',
              'Icon',
              SERVICE_ICONS.map((v) => ({ value: v, label: v })),
            )}
            {select(
              'status',
              'On the websites',
              SERVICE_STATUSES.map((v) => ({ value: v, label: STATUS_LABEL[v] })),
            )}
            <Field
              label="Color"
              error={errors.color?.message}
              hint="For the card and its chips. Pick one, or type a code."
            >
              {(fid, d) => (
                <Controller
                  control={form.control}
                  name="color"
                  render={({ field }) => (
                    <div className="flex gap-2">
                      <input
                        type="color"
                        aria-label="Pick a color"
                        // the picker only takes #rrggbb, so keep the last good one while typing
                        value={/^#[0-9a-fA-F]{6}$/.test(field.value) ? field.value : DEFAULT_CATEGORY_COLOR}
                        onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                        className="h-11 w-14 shrink-0 cursor-pointer rounded-xl border border-line bg-surface p-1"
                      />
                      <input
                        id={fid}
                        autoComplete="off"
                        spellCheck={false}
                        maxLength={7}
                        placeholder="#5B3DF5"
                        className={`${inputClass} font-mono uppercase`}
                        aria-invalid={!!errors.color}
                        aria-describedby={d}
                        value={field.value}
                        onChange={(e) => field.onChange(e.target.value)}
                        onBlur={field.onBlur}
                      />
                    </div>
                  )}
                />
              )}
            </Field>
            <Field
              label="Picture link"
              error={errors.imageUrl?.message}
              hint="For the home card and /services. A full https:// link."
            >
              {(fid, d) => (
                <input
                  id={fid}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="https://cdn.example.com/ai-agents.png"
                  className={`${inputClass} font-mono`}
                  aria-invalid={!!errors.imageUrl}
                  aria-describedby={d}
                  {...form.register('imageUrl')}
                />
              )}
            </Field>
          </div>
          <label className="flex items-start gap-3 rounded-2xl border border-line p-4">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-accent"
              {...form.register('leadFormEnabled')}
            />
            <span>
              <span className="block text-sm font-semibold text-ink">
                Offer this main service in the lead form
              </span>
              <span className="mt-1 block text-xs text-ink-faint">
                Published and website-mapped services appear in the contact form. “Not sure yet” is always
                available.
              </span>
            </span>
          </label>
          <PicturePreview url={imageUrl} />
          <fieldset className="space-y-3 rounded-2xl border border-line p-4">
            <legend className="px-1 text-sm font-semibold text-ink">Websites</legend>
            <Controller
              control={form.control}
              name="allSites"
              render={({ field }) => (
                <SiteModeChoice
                  all={field.value}
                  onChange={field.onChange}
                  everyText="Shows on all websites. A website added later must be added here too."
                  onlyText="Other websites hide it and its services, and get 403 for them."
                />
              )}
            />
            {!allSites &&
              (sites.isPending ? (
                <Spinner />
              ) : sites.isError ? (
                <p role="alert" className="text-sm text-danger">
                  The websites could not be loaded. Close this and try again.
                </p>
              ) : (
                <Controller
                  control={form.control}
                  name="siteIds"
                  render={({ field }) => (
                    <SiteChecks
                      sites={sites.data}
                      value={field.value}
                      onChange={field.onChange}
                      legend="Websites that show this main service"
                      error={errors.siteIds?.message}
                    />
                  )}
                />
              ))}
            <p className="text-xs text-ink-faint">
              A website it is added to gets it at the end, not featured: turn on Featured in Mappings → Main
              services to show it on that home page. Each service also needs its own websites (its Websites
              tab); its services stay hidden on a website this main service is not on.
            </p>
          </fieldset>
          <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            {id && one.data ? (
              serviceCount > 0 ? (
                <p className="text-xs text-ink-faint">
                  To delete it, first move or delete its {serviceCount} services.
                </p>
              ) : (
                <ConfirmButton
                  label="Delete"
                  message={`Delete ${one.data.name}? This cannot be undone.`}
                  loading={remove.isPending}
                  onConfirm={() => remove.mutate()}
                />
              )
            ) : (
              <span />
            )}
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button onClick={onClose}>Cancel</Button>
              <Button type="submit" variant="primary" loading={save.isPending} disabled={!!id && !isDirty}>
                {id ? 'Save changes' : 'Add main service'}
              </Button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
}
