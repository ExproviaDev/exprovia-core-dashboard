'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Button, Field, inputClass, Modal } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { slugify } from '@/schemas/common';
import { newInsightForm, type NewInsightForm } from '@/schemas/insight';
import { useCategories } from './types';

/** A new article: title, address, card text and category. It starts as a draft on no website. */
export function NewInsightModal({
  categoryId,
  onClose,
  onCreated,
}: {
  categoryId: string;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const categories = useCategories();
  const form = useForm<NewInsightForm>({
    resolver: zodResolver(newInsightForm),
    defaultValues: { title: '', slug: '', excerpt: '', categoryId },
  });
  const { errors } = form.formState;

  const save = useMutation({
    mutationFn: (v: NewInsightForm) => api.post<{ id: string; title: string }>('/insights', v),
    onSuccess: (a) => {
      toast({ tone: 'green', message: `${a.title} was added as a draft. Write its body, then put it live.` });
      onCreated(a.id);
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'SLUG_TAKEN')
        return form.setError('slug', { message: 'Another article already uses this slug' });
      showApiError(err, form.setError);
    },
  });

  const title = form.register('title', {
    onChange: (e) => {
      if (!form.getFieldState('slug').isDirty)
        form.setValue('slug', slugify(e.target.value, 255), { shouldValidate: form.formState.isSubmitted });
    },
  });

  return (
    <Modal open onClose={onClose} title="New article" wide>
      <form noValidate onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-4">
        <Field label="Title" error={errors.title?.message} hint="The big heading and the card title.">
          {(id, d) => (
            <input
              id={id}
              autoComplete="off"
              placeholder="AI Agent Development: A Practical Process"
              className={inputClass}
              aria-invalid={!!errors.title}
              aria-describedby={d}
              {...title}
            />
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Short name (slug)"
            error={errors.slug?.message}
            hint="The page address: /insights/<slug>"
          >
            {(id, d) => (
              <input
                id={id}
                autoComplete="off"
                spellCheck={false}
                placeholder="ai-agent-development-process"
                className={`${inputClass} font-mono`}
                aria-invalid={!!errors.slug}
                aria-describedby={d}
                {...form.register('slug')}
              />
            )}
          </Field>
          <Field label="Category" error={errors.categoryId?.message}>
            {(id, d) => (
              <select id={id} className={inputClass} aria-describedby={d} {...form.register('categoryId')}>
                <option value="" disabled>
                  Pick one
                </option>
                {categories.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>
        <Field
          label="Excerpt"
          error={errors.excerpt?.message}
          hint="One or two sentences under the title, on cards and on Google."
        >
          {(id, d) => (
            <textarea
              id={id}
              rows={3}
              className={`${inputClass} resize-y`}
              aria-invalid={!!errors.excerpt}
              aria-describedby={d}
              {...form.register('excerpt')}
            />
          )}
        </Field>
        <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={save.isPending}>
            Add article
          </Button>
        </div>
      </form>
    </Modal>
  );
}
