'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Drawer, DrawerDelete } from '@/components/Drawer';
import { Field, inputClass } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { slugify } from '@/schemas/common';
import type { WorkCategory } from '../types';
import { z } from 'zod';

const categoryForm = z.object({
  name: z.string().trim().min(1, 'Fill this in').max(150),
  slug: z
    .string()
    .trim()
    .min(2, 'Needs at least 2 characters')
    .max(100)
    .regex(
      /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/,
      'Use lowercase letters, numbers and single hyphens, starting with a letter',
    ),
});
type CategoryForm = z.infer<typeof categoryForm>;

/** Add (category = null) or edit one industry, in the shared category drawer. */
export function WorkCategoryDrawer({
  category,
  onClose,
}: {
  category: WorkCategory | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const form = useForm<CategoryForm>({
    resolver: zodResolver(categoryForm),
    defaultValues: category ? { name: category.name, slug: category.slug } : { name: '', slug: '' },
  });
  const { errors, isDirty } = form.formState;
  const done = (message: string) => {
    void qc.invalidateQueries({ queryKey: ['work-categories'] });
    void qc.invalidateQueries({ queryKey: ['/work'] });
    toast({ tone: 'green', message });
    onClose();
  };
  const save = useMutation({
    mutationFn: (value: CategoryForm) =>
      category
        ? api.patch<WorkCategory>(`/work-categories/${category.id}`, value)
        : api.post<WorkCategory>('/work-categories', { ...value, status: 'published' }),
    onSuccess: (row) => done(category ? `${row.name} was saved` : `${row.name} was added`),
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409)
        return form.setError('slug', { message: 'Another industry already uses this slug' });
      showApiError(error, form.setError);
    },
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/work-categories/${category!.id}`),
    onSuccess: () => done(`${category?.name ?? 'The category'} was deleted`),
    onError: (error) => showApiError(error),
  });
  const name = form.register('name', {
    onChange: (event) => {
      if (!category && !form.getFieldState('slug').isDirty)
        form.setValue('slug', slugify(event.target.value, 100), {
          shouldValidate: form.formState.isSubmitted,
        });
    },
  });
  return (
    <Drawer
      title={category ? `Edit ${category.name}` : 'New industry'}
      dirty={isDirty}
      onClose={onClose}
      onSubmit={(e) => form.handleSubmit((value) => save.mutate(value))(e)}
      submitLabel={category ? 'Save changes' : 'Add industry'}
      saving={save.isPending}
      submitDisabled={!!category && !isDirty}
      footerStart={
        category && (
          <DrawerDelete
            name={category.name}
            count={category.workCount ?? 0}
            noun={['project', 'projects']}
            loading={remove.isPending}
            onConfirm={() => remove.mutate()}
          />
        )
      }
    >
      <Field
        label="Label"
        error={errors.name?.message}
        hint="The industry shown in the /work filters and on the project page."
      >
        {(id, describedBy) => (
          <input
            id={id}
            autoComplete="off"
            placeholder="Real Estate"
            className={inputClass}
            aria-invalid={!!errors.name}
            aria-describedby={describedBy}
            {...name}
          />
        )}
      </Field>
      <Field label="Id (slug)" error={errors.slug?.message} hint="The website filters by this stable id.">
        {(id, describedBy) => (
          <input
            id={id}
            autoComplete="off"
            spellCheck={false}
            placeholder="real-estate"
            className={`${inputClass} font-mono`}
            aria-invalid={!!errors.slug}
            aria-describedby={describedBy}
            {...form.register('slug')}
          />
        )}
      </Field>
    </Drawer>
  );
}
