'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Button, Field, inputClass, Modal } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { slugify } from '@/schemas/common';
import { newSolutionForm, type NewSolutionForm } from '@/schemas/solution';
import { useGroups } from './types';

type Key = keyof NewSolutionForm;

/** A new solution: the fields a page cannot be without. It starts as a draft on no website. */
export function NewSolutionModal({
  groupId,
  onClose,
  onCreated,
}: {
  groupId: string;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const groups = useGroups();
  const form = useForm<NewSolutionForm>({
    resolver: zodResolver(newSolutionForm),
    defaultValues: {
      name: '',
      slug: '',
      groupId,
      summary: '',
      heroHeading: '',
      heroIntro: '',
      ctaHeading: 'Not sure where to start? Let’s talk.',
      ctaText: 'Tell us about your business. We reply within one business day with honest next steps.',
    },
  });
  const { errors } = form.formState;

  const save = useMutation({
    mutationFn: (v: NewSolutionForm) => api.post<{ id: string; name: string }>('/solutions', v),
    onSuccess: (s) => {
      toast({ tone: 'green', message: `${s.name} was added as a draft. Fill its tabs, then put it live.` });
      onCreated(s.id);
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'SLUG_TAKEN')
        return form.setError('slug', { message: 'Another solution already uses this slug' });
      showApiError(err, form.setError);
    },
  });

  const name = form.register('name', {
    onChange: (e) => {
      if (!form.getFieldState('slug').isDirty)
        form.setValue('slug', slugify(e.target.value, 255), { shouldValidate: form.formState.isSubmitted });
    },
  });
  const box = (key: Key, label: string, hint?: string, rows?: number, placeholder?: string) => (
    <Field label={label} error={errors[key]?.message} hint={hint}>
      {(id, d) =>
        rows ? (
          <textarea
            id={id}
            rows={rows}
            className={`${inputClass} resize-y`}
            aria-invalid={!!errors[key]}
            aria-describedby={d}
            {...form.register(key)}
          />
        ) : (
          <input
            id={id}
            autoComplete="off"
            placeholder={placeholder}
            className={`${inputClass} ${key === 'slug' ? 'font-mono' : ''}`}
            spellCheck={key === 'slug' ? false : undefined}
            aria-invalid={!!errors[key]}
            aria-describedby={d}
            {...(key === 'name' ? name : form.register(key))}
          />
        )
      }
    </Field>
  );

  return (
    <Modal open onClose={onClose} title="New solution" wide>
      <form noValidate onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {box(
            'name',
            'Name',
            'In the menu, on cards and in the breadcrumb.',
            undefined,
            'E-commerce & Retail',
          )}
          {box(
            'slug',
            'Short name (slug)',
            'The page address: /solutions/<slug>',
            undefined,
            'ecommerce-retail',
          )}
        </div>
        <Field label="Category" error={errors.groupId?.message} hint="It goes to the end of this category.">
          {(id, d) => (
            <select id={id} className={inputClass} aria-describedby={d} {...form.register('groupId')}>
              <option value="" disabled>
                Pick one
              </option>
              {groups.data?.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          )}
        </Field>
        {box('summary', 'Summary', 'One or two sentences for cards, menus and Google.', 2)}
        {box('heroHeading', 'Page heading', 'The big heading at the top of the page.')}
        {box('heroIntro', 'Intro under the heading', undefined, 3)}
        {box(
          'ctaHeading',
          'Call to action: heading',
          'The box at the end of the page. Change it later in its tab.',
        )}
        {box('ctaText', 'Call to action: text', undefined, 2)}
        <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={save.isPending}>
            Add solution
          </Button>
        </div>
      </form>
    </Modal>
  );
}
