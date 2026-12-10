'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { Button, ConfirmButton, Field, inputClass } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { LEAVE_MESSAGE } from '@/lib/useLeaveGuard';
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

export function WorkCategoryDrawer({
  category,
  onClose,
}: {
  category: WorkCategory | null;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const hiding = useRef(false);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    hiding.current = false;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (!dialog.open) return;
      hiding.current = true;
      dialog.close();
    };
  }, []);
  const qc = useQueryClient();
  const form = useForm<CategoryForm>({
    resolver: zodResolver(categoryForm),
    defaultValues: category ? { name: category.name, slug: category.slug } : { name: '', slug: '' },
  });
  const { errors, isDirty } = form.formState;
  // Esc, a click outside and the × ask first when there are unsaved changes
  const dismiss = () => {
    if (!isDirty || window.confirm(LEAVE_MESSAGE)) onClose();
  };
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
        return form.setError('slug', { message: 'Another category already uses this slug' });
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
    <dialog
      ref={ref}
      aria-labelledby="work-category-title"
      onCancel={(event) => {
        if (event.target !== ref.current) return;
        event.preventDefault();
        dismiss();
      }}
      onClose={(event) => {
        if (event.target !== ref.current || hiding.current || ref.current?.open) return;
        if (!isDirty || window.confirm(LEAVE_MESSAGE)) onClose();
        else ref.current?.showModal(); // stay: open it again
      }}
      onClick={(event) => {
        if (event.target === ref.current) dismiss();
      }}
      className="my-0 mr-0 ml-auto h-full max-h-none w-full max-w-xl border-l border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
    >
      <form
        noValidate
        onSubmit={form.handleSubmit((value) => save.mutate(value))}
        className="flex h-full flex-col"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line p-5">
          <h2 id="work-category-title" className="min-w-0 text-lg font-semibold break-words">
            {category ? `Edit ${category.name}` : 'New category'}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={dismiss}
            className="rounded-lg p-1.5 text-ink-faint transition hover:bg-canvas hover:text-ink focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              className="size-5"
              aria-hidden
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <Field
            label="Label"
            error={errors.name?.message}
            hint="The category shown on Work cards and filters."
          >
            {(id, describedBy) => (
              <input
                id={id}
                autoComplete="off"
                placeholder="AI & Agents"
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
                placeholder="ai-agents"
                className={`${inputClass} font-mono`}
                aria-invalid={!!errors.slug}
                aria-describedby={describedBy}
                {...form.register('slug')}
              />
            )}
          </Field>
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-line p-5 sm:flex-row sm:items-center sm:justify-between">
          {category ? (
            category.workCount ? (
              <p className="text-xs text-ink-faint">
                Remove this category from its {category.workCount}{' '}
                {category.workCount === 1 ? 'Work item' : 'Work items'} before deleting it.
              </p>
            ) : (
              <ConfirmButton
                label="Delete category"
                message={`Delete ${category.name}? This cannot be undone.`}
                loading={remove.isPending}
                onConfirm={() => remove.mutate()}
              />
            )
          ) : (
            <span />
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button onClick={onClose}>Cancel</Button>
            <Button
              type="submit"
              variant="primary"
              loading={save.isPending}
              disabled={!!category && !isDirty}
            >
              {category ? 'Save changes' : 'Add category'}
            </Button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
