'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Drawer, DrawerDelete } from '@/components/Drawer';
import { LucideIconField } from '@/components/LucideIconField';
import { TagsInput } from '@/components/TagsInput';
import { Field, inputClass, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { slugify } from '@/schemas/common';
import { categoryForm, DEFAULT_CATEGORY_COLOR, SERVICE_STATUSES, type CategoryForm } from '@/schemas/service';
import { CATEGORIES_KEY, STATUS_LABEL, type Category } from '../types';
import { SiteChecks, SiteModeChoice, useSiteOptions } from '../websites';

const empty: CategoryForm = {
  name: '',
  slug: '',
  tagline: '',
  description: '',
  cardDescription: '',
  tags: [],
  icon: '',
  color: DEFAULT_CATEGORY_COLOR,
  imageUrl: '',
  status: 'draft',
  allSites: true,
  siteIds: [],
};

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

/** Add (id = null) or edit one service category (a main service on the website), in the shared category drawer. */
export function CategoryDrawer({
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
          icon: one.data.icon,
          color: one.data.color,
          imageUrl: one.data.imageUrl ?? '',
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
    onSuccess: () => done(`${one.data?.name ?? 'The category'} was deleted`),
    onError: (err) => showApiError(err),
  });

  const name = form.register('name', {
    onChange: (e) => {
      if (!id && !form.getFieldState('slug').isDirty)
        form.setValue('slug', slugify(e.target.value, 100), { shouldValidate: form.formState.isSubmitted });
    },
  });
  const select = (field: 'status', label: string, options: { value: string; label: string }[]) => (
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
    <Drawer
      title={id ? `Edit ${one.data?.name ?? 'category'}` : 'New service category'}
      dirty={isDirty}
      onClose={onClose}
      onSubmit={(e) => form.handleSubmit((v) => save.mutate(v))(e)}
      submitLabel={id ? 'Save changes' : 'Add category'}
      saving={save.isPending}
      submitDisabled={!!id && !isDirty}
      footerStart={
        id &&
        one.data && (
          <DrawerDelete
            name={one.data.name}
            count={serviceCount}
            noun={['service', 'services']}
            loading={remove.isPending}
            onConfirm={() => remove.mutate()}
          />
        )
      }
    >
      {id && one.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      ) : (
        <>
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
          <Controller
            control={form.control}
            name="icon"
            render={({ field }) => (
              <LucideIconField
                label="Icon"
                error={errors.icon?.message}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
              />
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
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
                      legend="Websites that show this service category"
                      error={errors.siteIds?.message}
                    />
                  )}
                />
              ))}
            <p className="text-xs text-ink-faint">
              A website it is added to gets it at the end, not featured: turn on Featured in Mappings → Main
              services to show it on that home page. Each service also needs its own websites (its Websites
              tab); its services stay hidden on a website this service category is not on.
            </p>
          </fieldset>
        </>
      )}
    </Drawer>
  );
}
