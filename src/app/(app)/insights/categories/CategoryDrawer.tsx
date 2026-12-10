'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ColorField } from '@/components/ColorField';
import { Button, ConfirmButton, Field, inputClass } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { LEAVE_MESSAGE } from '@/lib/useLeaveGuard';
import { showApiError } from '@/lib/formErrors';
import { slugify } from '@/schemas/common';
import { categoryForm, toCategoryBody, type CategoryForm } from '@/schemas/insight';
import { CATEGORIES_KEY, type CategoryRow } from '../types';

/**
 * Add (category = null) or edit one category, in a panel from the right like the group drawer.
 * Native <dialog>: Esc and the backdrop close it, focus stays inside while it is open.
 */
export function CategoryDrawer({
  category: c,
  onClose,
}: {
  category: CategoryRow | null;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const hiding = useRef(false);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    hiding.current = false;
    if (!d.open) d.showModal();
    // a page Next keeps hidden must not keep a modal open over the next page
    return () => {
      if (!d.open) return;
      hiding.current = true;
      d.close();
    };
  }, []);

  const qc = useQueryClient();
  const form = useForm<CategoryForm>({
    resolver: zodResolver(categoryForm),
    defaultValues: c
      ? { label: c.label, tag: c.tag, slug: c.slug, color: c.color ?? '' }
      : { label: '', tag: '', slug: '', color: '' },
  });
  const { errors, isDirty } = form.formState;
  // Esc, a click outside and the × ask first when there are unsaved changes
  const dismiss = () => {
    if (!isDirty || window.confirm(LEAVE_MESSAGE)) onClose();
  };

  const done = (msg: string) => {
    qc.invalidateQueries({ queryKey: CATEGORIES_KEY });
    qc.invalidateQueries({ queryKey: ['list', '/insights'] });
    toast({ tone: 'green', message: msg });
    onClose();
  };
  const save = useMutation({
    mutationFn: (v: CategoryForm) =>
      c
        ? api.patch<CategoryRow>(`/insight-categories/${c.id}`, toCategoryBody(v))
        : api.post<CategoryRow>('/insight-categories', toCategoryBody(v)),
    onSuccess: (s) => done(c ? `${s.label} was saved` : `${s.label} was added at the end`),
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'SLUG_TAKEN')
        return form.setError('slug', { message: 'Another category already uses this slug' });
      showApiError(err, form.setError);
    },
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/insight-categories/${c!.id}`),
    onSuccess: () => done(`${c?.label ?? 'The category'} was deleted`),
    onError: (err) => showApiError(err),
  });

  const label = form.register('label', {
    onChange: (e) => {
      if (!c && !form.getFieldState('slug').isDirty)
        form.setValue('slug', slugify(e.target.value, 100), { shouldValidate: form.formState.isSubmitted });
      if (!c && !form.getFieldState('tag').isDirty)
        form.setValue('tag', e.target.value, { shouldValidate: form.formState.isSubmitted });
    },
  });
  const input = (name: 'tag' | 'slug', labelText: string, hint: string, placeholder: string) => (
    <Field label={labelText} error={errors[name]?.message} hint={hint}>
      {(fid, d) => (
        <input
          id={fid}
          autoComplete="off"
          spellCheck={name === 'slug' ? false : undefined}
          placeholder={placeholder}
          className={`${inputClass} ${name === 'slug' ? 'font-mono' : ''}`}
          aria-invalid={!!errors[name]}
          aria-describedby={d}
          {...form.register(name)}
        />
      )}
    </Field>
  );

  return (
    <dialog
      ref={ref}
      aria-labelledby="category-form-title"
      onCancel={(e) => {
        // Esc in the nested "Delete?" dialog lands here too: leave that one alone
        if (e.target !== ref.current) return;
        e.preventDefault();
        dismiss();
      }}
      onClose={(e) => {
        if (e.target !== ref.current || hiding.current || ref.current?.open) return;
        if (!isDirty || window.confirm(LEAVE_MESSAGE)) onClose();
        else ref.current?.showModal(); // stay: open it again
      }}
      onClick={(e) => {
        if (e.target === ref.current) dismiss(); // backdrop
      }}
      className="my-0 mr-0 ml-auto h-full max-h-none w-full max-w-xl border-l border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
    >
      <form noValidate onSubmit={form.handleSubmit((v) => save.mutate(v))} className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-line p-5">
          <h2 id="category-form-title" className="min-w-0 text-lg font-semibold break-words">
            {c ? `Edit ${c.label}` : 'New category'}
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
          <Field label="Label" error={errors.label?.message} hint="The topic filter on /insights.">
            {(fid, d) => (
              <input
                id={fid}
                autoComplete="off"
                placeholder="AI & Agents"
                className={inputClass}
                aria-invalid={!!errors.label}
                aria-describedby={d}
                {...label}
              />
            )}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            {input('tag', 'Card tag', 'The small label on each article card.', 'AI & Agents')}
            {input('slug', 'Id (slug)', 'The website filters by it.', 'ai-agents')}
          </div>
          <Controller
            control={form.control}
            name="color"
            render={({ field }) => (
              <ColorField
                label="Color"
                hint="The tag and card colour. An article can pick its own. Empty: purple."
                autoLabel="Auto"
                error={errors.color?.message}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
              />
            )}
          />
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-line p-5 sm:flex-row sm:items-center sm:justify-between">
          {c ? (
            c.articleCount > 0 ? (
              <p className="text-xs text-ink-faint">
                To delete it, first move its {c.articleCount} {c.articleCount === 1 ? 'article' : 'articles'}{' '}
                to another category.
              </p>
            ) : (
              <ConfirmButton
                label="Delete category"
                message={`Delete ${c.label}? This cannot be undone.`}
                loading={remove.isPending}
                onConfirm={() => remove.mutate()}
              />
            )
          ) : (
            <span />
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" loading={save.isPending} disabled={!!c && !isDirty}>
              {c ? 'Save changes' : 'Add category'}
            </Button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
