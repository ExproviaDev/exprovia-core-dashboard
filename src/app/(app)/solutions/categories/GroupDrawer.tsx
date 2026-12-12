'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm, useWatch, type FieldPath } from 'react-hook-form';
import { LucideIconField } from '@/components/LucideIconField';
import { Drawer, DrawerDelete } from '@/components/Drawer';
import { Button, Field, inputClass, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { slugify } from '@/schemas/common';
import { ColorField } from '@/components/ColorField';
import { groupForm, toGroupBody, type GroupForm } from '@/schemas/solution';
import { SiteChecks, SiteModeChoice, useSiteOptions } from '../../services/websites';
import { GROUPS_KEY, type Group } from '../types';

const empty: GroupForm = {
  label: '',
  slug: '',
  anchor: '',
  title: '',
  intro: '',
  icon: '',
  color: '',
  statLabel: '',
  badge: '',
  allSites: true,
  siteIds: [],
};

/**
 * Add (id = null) or edit one solution category (group), in the shared category drawer.
 */
export function GroupDrawer({
  id,
  solutionCount,
  onClose,
}: {
  id: string | null;
  solutionCount: number;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const one = useQuery({
    queryKey: ['solution-group', id],
    queryFn: () => api.get<Group>(`/solution-groups/${id}`),
    enabled: !!id,
  });
  const sites = useSiteOptions();
  const allIds = sites.data?.map((s) => s.id);
  const g = one.data;
  const form = useForm<GroupForm>({
    resolver: zodResolver(groupForm),
    defaultValues: empty,
    values:
      g && allIds
        ? {
            label: g.label,
            slug: g.slug,
            anchor: g.anchor ?? '',
            title: g.title,
            intro: g.intro,
            icon: g.icon ?? '',
            color: g.color ?? '',
            statLabel: g.statLabel ?? '',
            badge: g.badge ?? '',
            allSites: allIds.length > 0 && allIds.every((s) => g.siteIds.includes(s)),
            siteIds: g.siteIds,
          }
        : undefined,
  });
  const { errors, isDirty } = form.formState;
  const slug = useWatch({ control: form.control, name: 'slug' });
  const anchor = useWatch({ control: form.control, name: 'anchor' });
  const allSites = useWatch({ control: form.control, name: 'allSites' });

  const done = (msg: string) => {
    qc.invalidateQueries({ queryKey: GROUPS_KEY });
    qc.invalidateQueries({ queryKey: ['mappings'] });
    // the solutions table shows the group name
    qc.invalidateQueries({ queryKey: ['list', '/solutions'] });
    qc.removeQueries({ queryKey: ['solution-group', id] });
    toast({ tone: 'green', message: msg });
    onClose();
  };
  const save = useMutation({
    mutationFn: async (v: GroupForm) => {
      const saved = id
        ? await api.patch<Group>(`/solution-groups/${id}`, toGroupBody(v))
        : await api.post<Group>('/solution-groups', toGroupBody(v));
      // the websites are saved apart, and only when they changed. Every website = all of today's websites.
      if (v.allSites && !allIds)
        throw new Error('The websites could not be loaded. Close this and try again.');
      const want = v.allSites ? allIds! : v.siteIds;
      const had = g?.siteIds ?? [];
      if (want.length !== had.length || want.some((s) => !had.includes(s)))
        await api.put(`/solution-groups/${saved.id}/sites`, { siteIds: want });
      return saved;
    },
    onSuccess: (s) => done(id ? `${s.label} was saved` : `${s.label} was added at the end, as a draft`),
    onError: (err) => {
      // the id or the anchor is taken: say so under both, the message names both
      if (err instanceof ApiError && err.code === 'SLUG_TAKEN') {
        for (const f of ['slug', 'anchor'] as FieldPath<GroupForm>[])
          form.setError(f, { message: 'This id or anchor is already used by another category' });
        return;
      }
      showApiError(err, form.setError);
    },
  });
  const status = useMutation({
    mutationFn: (to: 'publish' | 'unpublish') => api.post<Group>(`/solution-groups/${id}/${to}`),
    onSuccess: (s) => {
      qc.invalidateQueries({ queryKey: GROUPS_KEY });
      qc.invalidateQueries({ queryKey: ['solution-group', id] });
      toast({
        tone: 'green',
        message: s.status === 'published' ? `${s.label} is live` : `${s.label} was taken offline`,
      });
    },
    onError: (err) => showApiError(err),
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/solution-groups/${id}`),
    onSuccess: () => done(`${g?.label ?? 'The category'} was deleted`),
    onError: (err) => showApiError(err),
  });

  const label = form.register('label', {
    onChange: (e) => {
      if (!id && !form.getFieldState('slug').isDirty)
        form.setValue('slug', slugify(e.target.value, 100), { shouldValidate: form.formState.isSubmitted });
    },
  });
  const input = (
    name: 'title' | 'statLabel' | 'badge',
    labelText: string,
    hint?: string,
    placeholder?: string,
  ) => (
    <Field label={labelText} error={errors[name]?.message} hint={hint}>
      {(fid, d) => (
        <input
          id={fid}
          autoComplete="off"
          placeholder={placeholder}
          className={inputClass}
          aria-invalid={!!errors[name]}
          aria-describedby={d}
          {...form.register(name)}
        />
      )}
    </Field>
  );
  const live = g?.status === 'published';

  return (
    <Drawer
      title={id ? `Edit ${g?.label ?? 'category'}` : 'New solution category'}
      subtitle={g && (live ? 'Live on the websites it is on' : 'Draft: not on any website yet')}
      dirty={isDirty}
      onClose={onClose}
      onSubmit={(e) => form.handleSubmit((v) => save.mutate(v))(e)}
      submitLabel={id ? 'Save changes' : 'Add category'}
      saving={save.isPending}
      submitDisabled={!!id && !isDirty}
      footerStart={
        id &&
        g && (
          <DrawerDelete
            name={g.label}
            count={solutionCount}
            noun={['solution', 'solutions']}
            loading={remove.isPending}
            onConfirm={() => remove.mutate()}
          />
        )
      }
    >
      {id && (one.isPending || !allIds) ? (
        <div className="flex flex-1 justify-center py-10">
          <Spinner />
        </div>
      ) : id && one.isError ? (
        <div role="alert" className="space-y-3">
          <p className="text-sm text-danger">This category could not be loaded.</p>
          <Button onClick={() => one.refetch()}>Try again</Button>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Label"
              error={errors.label?.message}
              hint="Menu column title and small label on /solutions."
            >
              {(fid, d) => (
                <input
                  id={fid}
                  autoComplete="off"
                  placeholder="By industry"
                  className={inputClass}
                  aria-invalid={!!errors.label}
                  aria-describedby={d}
                  {...label}
                />
              )}
            </Field>
            <Field label="Id (slug)" error={errors.slug?.message} hint="Pages point to their category by it.">
              {(fid, d) => (
                <input
                  id={fid}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="industry"
                  className={`${inputClass} font-mono`}
                  aria-invalid={!!errors.slug}
                  aria-describedby={d}
                  {...form.register('slug')}
                />
              )}
            </Field>
          </div>
          <Field
            label="Anchor (optional)"
            error={errors.anchor?.message}
            hint={`“View all” opens /solutions#${anchor || slug || '…'}. Empty: the id.`}
          >
            {(fid, d) => (
              <input
                id={fid}
                autoComplete="off"
                spellCheck={false}
                placeholder="industries"
                className={`${inputClass} font-mono`}
                aria-invalid={!!errors.anchor}
                aria-describedby={d}
                {...form.register('anchor')}
              />
            )}
          </Field>
          {input('title', 'Section heading', 'The heading of its section on /solutions.')}
          <Field label="Intro" error={errors.intro?.message} hint="One or two sentences under the heading.">
            {(fid, d) => (
              <textarea
                id={fid}
                rows={3}
                className={`${inputClass} resize-y`}
                aria-invalid={!!errors.intro}
                aria-describedby={d}
                {...form.register('intro')}
              />
            )}
          </Field>
          <Controller
            control={form.control}
            name="icon"
            render={({ field }) => (
              <LucideIconField
                label="Icon (optional)"
                optional
                error={errors.icon?.message}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
              />
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              control={form.control}
              name="color"
              render={({ field }) => (
                <ColorField
                  label="Color"
                  hint="Pick one, or type a code. Empty: purple, orange, green by its place."
                  autoLabel="Auto"
                  error={errors.color?.message}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  ref={field.ref}
                />
              )}
            />
            {input(
              'statLabel',
              'Counter label (optional)',
              'The /solutions hero counter: “7 industries”.',
              'industries',
            )}
          </div>
          {input(
            'badge',
            'Badge (optional)',
            'Label on its pages and their related cards. Empty: the label.',
            'Industry solution',
          )}

          <fieldset className="space-y-3 rounded-2xl border border-line p-4">
            <legend className="px-1 text-sm font-semibold text-ink">Websites</legend>
            <Controller
              control={form.control}
              name="allSites"
              render={({ field }) => (
                <SiteModeChoice
                  all={field.value}
                  onChange={field.onChange}
                  everyText="Its menu column and /solutions section show on all websites."
                  onlyText="Other websites leave it out of the menu and /solutions. Its pages still open by link."
                />
              )}
            />
            {!allSites &&
              (sites.isError ? (
                <p role="alert" className="text-sm text-danger">
                  The websites could not be loaded. Close this and try again.
                </p>
              ) : (
                <Controller
                  control={form.control}
                  name="siteIds"
                  render={({ field }) => (
                    <SiteChecks
                      sites={sites.data ?? []}
                      value={field.value}
                      onChange={field.onChange}
                      legend="Websites that show this category"
                      error={errors.siteIds?.message}
                    />
                  )}
                />
              ))}
            <p className="text-xs text-ink-faint">
              Each solution page has its own websites too (its Websites tab). The order on one website is set
              under Mappings → Solution categories.
            </p>
          </fieldset>

          {g && (
            <div className="space-y-2 rounded-2xl border border-line p-4">
              <p className="text-sm font-semibold text-ink">On the websites</p>
              <p className="text-xs text-ink-soft">
                {live
                  ? 'Live: its column and section show on the websites it is on.'
                  : 'Draft: hidden everywhere until you put it live.'}
              </p>
              <Button
                variant={live ? 'default' : 'primary'}
                loading={status.isPending}
                onClick={() => status.mutate(live ? 'unpublish' : 'publish')}
              >
                {live ? 'Take offline' : 'Put live'}
              </Button>
            </div>
          )}
        </>
      )}
    </Drawer>
  );
}
