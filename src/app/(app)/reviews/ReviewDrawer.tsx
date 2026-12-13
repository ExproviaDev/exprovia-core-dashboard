'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { ColorField } from '@/components/ColorField';
import { Drawer } from '@/components/Drawer';
import { Button, ConfirmButton, Field, inputClass, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { AVATAR_RE, DEFAULT_REVIEW_COLOR, reviewForm, toReviewBody, type ReviewForm } from '@/schemas/review';
import { SiteChecks, SiteModeChoice, useSiteOptions } from '../services/websites';
import type { WorkRow } from '../work/types';
import type { Review } from './types';

export const REVIEWS_KEY = ['list', '/reviews'] as const;

const empty: ReviewForm = {
  name: '',
  workId: '',
  quote: '',
  rating: 5,
  avatarUrl: '',
  color: '',
  allSites: true,
  siteIds: [],
};

/** The round photo, as the website shows it; without one, the first letter on its colour */
export function ReviewAvatar({
  name,
  avatarUrl,
  color,
  size = 'md',
}: {
  name: string;
  avatarUrl: string | null;
  color: string | null;
  size?: 'sm' | 'md';
}) {
  const [broken, setBroken] = useState<string | null>(null);
  const box = size === 'sm' ? 'size-9 text-sm' : 'size-14 text-lg';
  const url = avatarUrl && AVATAR_RE.test(avatarUrl) && broken !== avatarUrl ? avatarUrl : null;
  return url ? (
    // any Cloudinary account or site path, so a plain img rather than next/image
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt=""
      onError={() => setBroken(url)}
      className={`${box} shrink-0 rounded-full border border-line object-cover`}
    />
  ) : (
    <span
      aria-hidden
      className={`${box} flex shrink-0 items-center justify-center rounded-full font-bold text-white`}
      style={{ backgroundColor: color && /^#[0-9a-fA-F]{6}$/.test(color) ? color : DEFAULT_REVIEW_COLOR }}
    >
      {(name.trim()[0] ?? '?').toUpperCase()}
    </span>
  );
}

/** 1 to 5 stars as a radio group: click a star, or use the arrow keys */
function StarRating({
  value,
  onChange,
  describedBy,
}: {
  value: number;
  onChange: (v: number) => void;
  describedBy?: string;
}) {
  return (
    <div role="radiogroup" aria-label="Rating" aria-describedby={describedBy} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n === 1 ? '' : 's'}`}
          tabIndex={value === n ? 0 : -1}
          onClick={() => onChange(n)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onChange(Math.min(5, value + 1));
            if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onChange(Math.max(1, value - 1));
          }}
          className={`size-10 rounded-lg text-2xl leading-none transition hover:scale-110 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
            n <= value ? 'text-amber-500' : 'text-ink/20'
          }`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

/** Add (id = null) or edit one review, in the shared drawer */
export function ReviewDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const qc = useQueryClient();
  const one = useQuery({
    queryKey: ['review', id],
    queryFn: () => api.get<Review>(`/reviews/${id}`),
    enabled: !!id,
  });
  const sites = useSiteOptions();
  const allIds = sites.data?.map((s) => s.id);
  const r = one.data;
  const form = useForm<ReviewForm>({
    resolver: zodResolver(reviewForm),
    defaultValues: empty,
    values:
      r && allIds
        ? {
            name: r.name,
            workId: r.workId ?? '',
            quote: r.quote,
            rating: r.rating,
            avatarUrl: r.avatarUrl ?? '',
            color: r.color ?? '',
            allSites: allIds.length > 0 && allIds.every((s) => r.siteIds.includes(s)),
            siteIds: r.siteIds,
          }
        : undefined,
  });
  const { errors, isDirty } = form.formState;
  const [name, avatarUrl, color, allSites] = useWatch({
    control: form.control,
    name: ['name', 'avatarUrl', 'color', 'allSites'],
  });
  // the projects to pick from: every Work item, live ones first (a draft's headline is not shown)
  const work = useQuery({
    queryKey: ['work-options'],
    queryFn: () => api.list<WorkRow>('/work?limit=100'),
    staleTime: 30_000,
  });
  const workOptions = [...(work.data?.data ?? [])].sort(
    (a, b) =>
      Number(b.status === 'published') - Number(a.status === 'published') || a.client.localeCompare(b.client),
  );

  const done = (msg: string) => {
    qc.invalidateQueries({ queryKey: REVIEWS_KEY });
    qc.invalidateQueries({ queryKey: ['mappings'] });
    qc.removeQueries({ queryKey: ['review', id] });
    toast({ tone: 'green', message: msg });
    onClose();
  };
  const save = useMutation({
    mutationFn: async (v: ReviewForm) => {
      const saved = id
        ? await api.patch<Review>(`/reviews/${id}`, toReviewBody(v))
        : await api.post<Review>('/reviews', toReviewBody(v));
      // the websites are saved apart, and only when they changed. Every website = all of today's websites.
      if (v.allSites && !allIds)
        throw new Error('The websites could not be loaded. Close this and try again.');
      const want = v.allSites ? allIds! : v.siteIds;
      const had = r?.siteIds ?? [];
      if (want.length !== had.length || want.some((s) => !had.includes(s)))
        await api.put(`/reviews/${saved.id}/sites`, { siteIds: want });
      return saved;
    },
    onSuccess: (s) => done(id ? `${s.name} was saved` : `${s.name} was added as a draft`),
    onError: (err) => showApiError(err, form.setError),
  });
  const status = useMutation({
    mutationFn: (to: 'publish' | 'unpublish') => api.post<Review>(`/reviews/${id}/${to}`),
    onSuccess: (s) => {
      qc.invalidateQueries({ queryKey: REVIEWS_KEY });
      qc.invalidateQueries({ queryKey: ['review', id] });
      toast({
        tone: 'green',
        message: s.status === 'published' ? `${s.name} is live` : `${s.name} was taken offline`,
      });
    },
    onError: (err) => showApiError(err),
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/reviews/${id}`),
    onSuccess: () => done(`${r?.name ?? 'The review'} was deleted`),
    onError: (err) => showApiError(err),
  });

  const live = r?.status === 'published';

  return (
    <Drawer
      title={id ? `Edit ${r?.name ?? 'review'}` : 'New review'}
      subtitle={r && (live ? 'Live on the websites it is on' : 'Draft: not on any website yet')}
      dirty={isDirty}
      onClose={onClose}
      onSubmit={(e) => {
        form.clearErrors();
        form.handleSubmit((v) => save.mutate(v))(e);
      }}
      submitLabel={id ? 'Save changes' : 'Add review'}
      saving={save.isPending}
      submitDisabled={!!id && !isDirty}
      footerStart={
        id &&
        r && (
          <ConfirmButton
            label="Delete review"
            message={`Delete the review by ${r.name}? It leaves every website. This cannot be undone.`}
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
          <p className="text-sm text-danger">This review could not be loaded.</p>
          <Button onClick={() => one.refetch()}>Try again</Button>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-canvas/60 p-3">
            <ReviewAvatar name={name} avatarUrl={avatarUrl || null} color={color || null} />
            <p className="text-xs text-ink-soft">
              As the website shows it: the photo, or the first letter of the name.
            </p>
          </div>
          <Field label="Name" error={errors.name?.message} hint="As published, with permission.">
            {(fid, d) => (
              <input
                id={fid}
                autoComplete="off"
                placeholder="Sarah Lee"
                className={inputClass}
                aria-invalid={!!errors.name}
                aria-describedby={d}
                {...form.register('name')}
              />
            )}
          </Field>
          <Field
            label="Project (optional)"
            error={errors.workId?.message ?? (work.isError ? 'The projects could not be loaded.' : undefined)}
            hint="A Work item. The website shows its headline under the name while that item is live."
          >
            {(fid, d) => (
              <select id={fid} className={inputClass} aria-describedby={d} {...form.register('workId')}>
                <option value="">None</option>
                {workOptions.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.client}: {w.headline}
                    {w.status === 'published' ? '' : ' (draft, not shown)'}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Review" error={errors.quote?.message} hint="Without quotation marks.">
            {(fid, d) => (
              <textarea
                id={fid}
                rows={4}
                className={`${inputClass} resize-y`}
                aria-invalid={!!errors.quote}
                aria-describedby={d}
                {...form.register('quote')}
              />
            )}
          </Field>
          <Field label="Rating" error={errors.rating?.message}>
            {(_fid, d) => (
              <Controller
                control={form.control}
                name="rating"
                render={({ field }) => (
                  <StarRating value={field.value} onChange={field.onChange} describedBy={d} />
                )}
              />
            )}
          </Field>
          <Field
            label="Photo or logo (optional)"
            error={errors.avatarUrl?.message}
            hint="A square picture, at least 96 × 96: an https:// Cloudinary link or a /path. Empty: the first letter."
          >
            {(fid, d) => (
              <input
                id={fid}
                autoComplete="off"
                spellCheck={false}
                placeholder="https://res.cloudinary.com/…/client.png"
                className={`${inputClass} font-mono`}
                aria-invalid={!!errors.avatarUrl}
                aria-describedby={d}
                {...form.register('avatarUrl')}
              />
            )}
          </Field>
          <Controller
            control={form.control}
            name="color"
            render={({ field }) => (
              <ColorField
                label="Colour behind the letter (optional)"
                hint="Used when there is no photo. Pick one, or type a code. Auto: by its place in the list."
                autoLabel="Auto"
                error={errors.color?.message}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
              />
            )}
          />

          <fieldset className="space-y-3 rounded-2xl border border-line p-4">
            <legend className="px-1 text-sm font-semibold text-ink">Websites</legend>
            <Controller
              control={form.control}
              name="allSites"
              render={({ field }) => (
                <SiteModeChoice
                  all={field.value}
                  onChange={field.onChange}
                  everyText="It shows on every website."
                  onlyText="Only the websites you tick show it, and count it in their summary."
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
                      legend="Websites that show this review"
                      error={errors.siteIds?.message}
                    />
                  )}
                />
              ))}
            <p className="text-xs text-ink-faint">
              The order on one website, and which reviews show on its home page (at most 6): Mappings →
              Reviews.
            </p>
          </fieldset>

          {r && (
            <div className="space-y-2 rounded-2xl border border-line p-4">
              <p className="text-sm font-semibold text-ink">On the websites</p>
              <p className="text-xs text-ink-soft">
                {live
                  ? 'Live: it shows, and counts in the average, on the websites it is on.'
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
