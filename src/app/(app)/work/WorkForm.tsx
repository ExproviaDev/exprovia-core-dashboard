'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { FormActions, FormCard } from '@/components/FormPage';
import { Field, inputClass } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { slugify } from '@/schemas/common';
import type { WorkCategory } from './types';

const newWorkSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(160)
    .regex(/^[a-z][a-z0-9-]*$/),
  client: z.string().trim().min(1).max(255),
  sector: z.string().trim().min(1).max(255),
  categoryIds: z.array(z.string().uuid()).min(1, 'Select at least one Work category.').max(20),
  headline: z.string().trim().min(1).max(255),
  summary: z.string().trim().min(1).max(2000),
});
type NewWork = z.infer<typeof newWorkSchema>;

export function WorkForm() {
  const router = useRouter();
  const qc = useQueryClient();
  const categories = useQuery({
    queryKey: ['work-categories'],
    queryFn: () => api.get<WorkCategory[]>('/work-categories'),
  });
  const form = useForm<NewWork>({
    resolver: zodResolver(newWorkSchema),
    defaultValues: { slug: '', client: '', sector: '', categoryIds: [], headline: '', summary: '' },
  });
  useEffect(() => () => form.reset(), [form]);
  const { errors, isDirty } = form.formState;
  const slug = useWatch({ control: form.control, name: 'slug' });
  const categoryIds = useWatch({ control: form.control, name: 'categoryIds' }) ?? [];

  const save = useMutation({
    mutationFn: (v: NewWork) =>
      api.post<{ id: string; client: string }>('/work', {
        ...v,
        tone: 'p',
        visualKind: 'image',
        overlayTitle: v.client,
        overlayText: v.summary,
      }),
    onSuccess: async (item) => {
      await qc.invalidateQueries({ queryKey: ['list', '/work'] });
      toast({
        tone: 'green',
        message: `${item.client} was added as a draft. Now fill in its card and page.`,
      });
      router.replace(`/work/edit?id=${item.id}&tab=card`);
    },
    onError: (err) => showApiError(err, form.setError, 'slug'),
  });

  const client = form.register('client', {
    onChange: (e) => {
      if (!form.getFieldState('slug').isDirty)
        form.setValue('slug', slugify(e.target.value, 160), { shouldValidate: form.formState.isSubmitted });
    },
  });

  return (
    <form noValidate onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-6">
      <div className="space-y-2">
        <Link href="/work" className="inline-flex text-sm font-medium text-ink-soft hover:text-accent">
          ← All Work
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Add a new Work item</h1>
        <p className="text-ink-soft">
          Start with its listing card. It is saved as a draft and stays off every website.
        </p>
      </div>

      <FormCard title="Listing card" text="The client and headline shown on /work and the home page.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Client" error={errors.client?.message}>
            {(id, describedBy) => (
              <input id={id} className={inputClass} aria-describedby={describedBy} {...client} />
            )}
          </Field>
          <Field
            label="URL slug"
            error={errors.slug?.message}
            hint={`The page address: /work/${slug || '…'}`}
          >
            {(id, describedBy) => (
              <input
                id={id}
                className={`${inputClass} font-mono`}
                autoComplete="off"
                spellCheck={false}
                aria-invalid={!!errors.slug}
                aria-describedby={describedBy}
                {...form.register('slug')}
              />
            )}
          </Field>
          <Field
            label="Sector / product type"
            error={errors.sector?.message}
            hint="The descriptive badge on the card, e.g. HR platform · SaaS. Filters use Work categories below."
          >
            {(id, describedBy) => (
              <input
                id={id}
                className={inputClass}
                placeholder="HR platform · SaaS"
                aria-describedby={describedBy}
                {...form.register('sector')}
              />
            )}
          </Field>
          <Field label="Headline" error={errors.headline?.message}>
            {(id, describedBy) => (
              <input
                id={id}
                className={inputClass}
                aria-describedby={describedBy}
                {...form.register('headline')}
              />
            )}
          </Field>
          <div className="sm:col-span-2">
            <fieldset
              className="space-y-2"
              aria-describedby={errors.categoryIds?.message ? 'work-category-error' : undefined}
            >
              <legend className="mb-1.5 text-sm font-semibold text-ink">Work categories</legend>
              <p className="text-xs text-ink-faint">
                Choose the filters this project belongs to. You can select more than one.
              </p>
              {categories.isPending ? (
                <p className="text-sm text-ink-faint">Loading categories…</p>
              ) : categories.isError ? (
                <p role="alert" className="text-sm text-danger">
                  Could not load Work categories.{' '}
                  <button
                    type="button"
                    className="font-semibold underline"
                    onClick={() => categories.refetch()}
                  >
                    Try again
                  </button>
                </p>
              ) : categories.data.length ? (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {categories.data.map((category) => {
                    const checked = categoryIds.includes(category.id);
                    return (
                      <li key={category.id}>
                        <label
                          className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl border p-3 transition-colors ${
                            checked ? 'border-accent bg-accent-soft/50' : 'border-line hover:bg-canvas'
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="size-4 accent-accent"
                            checked={checked}
                            onChange={(event) => {
                              const next = event.target.checked
                                ? [...categoryIds, category.id]
                                : categoryIds.filter((id) => id !== category.id);
                              form.setValue('categoryIds', next, {
                                shouldDirty: true,
                                shouldValidate: form.formState.isSubmitted,
                              });
                            }}
                          />
                          <span className="font-medium text-ink">{category.name}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-ink-faint">
                  No categories yet.{' '}
                  <Link className="font-semibold text-accent hover:underline" href="/work/categories">
                    Add a category
                  </Link>{' '}
                  or run the Work category seed.
                </p>
              )}
              {errors.categoryIds?.message && (
                <p id="work-category-error" role="alert" className="text-xs font-medium text-danger">
                  {errors.categoryIds.message}
                </p>
              )}
            </fieldset>
          </div>
          <div className="sm:col-span-2">
            <Field
              label="Summary"
              error={errors.summary?.message}
              hint="A short introduction for the listing card."
            >
              {(id, describedBy) => (
                <textarea
                  id={id}
                  rows={3}
                  className={`${inputClass} resize-y`}
                  aria-describedby={describedBy}
                  {...form.register('summary')}
                />
              )}
            </Field>
          </div>
        </div>
      </FormCard>

      <FormActions
        editing={false}
        dirty={isDirty}
        saving={save.isPending}
        saveLabel="Add Work"
        onCancel={() => router.push('/work')}
      />
    </form>
  );
}
