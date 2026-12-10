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
  name: z.string().trim().min(1, 'Enter a Work name').max(255),
  slug: z
    .string()
    .trim()
    .min(2, 'Needs at least 2 characters')
    .max(160)
    .regex(
      /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/,
      'Use lowercase letters, numbers and single hyphens, starting with a letter',
    ),
  categoryId: z.string().uuid('Choose a Work category'),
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
    defaultValues: { name: '', slug: '', categoryId: '', summary: '' },
  });
  useEffect(() => () => form.reset(), [form]);
  const { errors, isDirty } = form.formState;
  const slug = useWatch({ control: form.control, name: 'slug' });

  const save = useMutation({
    mutationFn: (v: NewWork) => api.post<{ id: string; client: string }>('/work', v),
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

  const name = form.register('name', {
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

      <FormCard title="Work details" text="Start with the name, URL, category and a short summary.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Work name" error={errors.name?.message}>
            {(id, describedBy) => (
              <input id={id} className={inputClass} aria-describedby={describedBy} {...name} />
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
          <div className="sm:col-span-2">
            <Field label="Work category" error={errors.categoryId?.message}>
              {(id, describedBy) => (
                <select
                  id={id}
                  className={inputClass}
                  aria-describedby={describedBy}
                  disabled={categories.isPending || categories.isError || !categories.data?.length}
                  {...form.register('categoryId')}
                >
                  <option value="">Choose a category</option>
                  {categories.data?.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            {categories.isPending && <p className="mt-2 text-xs text-ink-faint">Loading categories…</p>}
            {categories.isError && (
              <p role="alert" className="mt-2 text-sm text-danger">
                Could not load Work categories.{' '}
                <button
                  type="button"
                  className="font-semibold underline"
                  onClick={() => categories.refetch()}
                >
                  Try again
                </button>
              </p>
            )}
            {!categories.isPending && !categories.isError && !categories.data?.length && (
              <p className="mt-2 text-sm text-ink-faint">
                No categories yet.{' '}
                <Link className="font-semibold text-accent hover:underline" href="/work/categories">
                  Add a category
                </Link>
                .
              </p>
            )}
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
