'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Button, Field, inputClass, Modal } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { newCaseStudyForm, type NewCaseStudyForm } from '@/schemas/caseStudy';
import { slugify } from '@/schemas/common';

/** A new case study: address, client, card headline and summary. It starts as a draft on no website. */
export function NewCaseStudyModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const form = useForm<NewCaseStudyForm>({
    resolver: zodResolver(newCaseStudyForm),
    defaultValues: { slug: '', client: '', headline: '', summary: '' },
  });
  const { errors } = form.formState;

  const save = useMutation({
    mutationFn: (v: NewCaseStudyForm) => api.post<{ id: string; client: string }>('/case-studies', v),
    onSuccess: (cs) => {
      toast({
        tone: 'green',
        message: `${cs.client} was added as a draft. Fill in its tabs, then put it live.`,
      });
      onCreated(cs.id);
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'SLUG_TAKEN')
        return form.setError('slug', { message: 'Another case study already uses this slug' });
      showApiError(err, form.setError);
    },
  });

  const client = form.register('client', {
    onChange: (e) => {
      if (!form.getFieldState('slug').isDirty)
        form.setValue('slug', slugify(e.target.value, 255), { shouldValidate: form.formState.isSubmitted });
    },
  });

  return (
    <Modal open onClose={onClose} title="New case study" wide>
      <form noValidate onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Client" error={errors.client?.message} hint="The client or product name.">
            {(id, d) => (
              <input
                id={id}
                autoComplete="off"
                placeholder="Velora"
                className={inputClass}
                aria-invalid={!!errors.client}
                aria-describedby={d}
                {...client}
              />
            )}
          </Field>
          <Field
            label="Short name (slug)"
            error={errors.slug?.message}
            hint="The page address: /case-studies/<slug>"
          >
            {(id, d) => (
              <input
                id={id}
                autoComplete="off"
                spellCheck={false}
                placeholder="velora"
                className={`${inputClass} font-mono`}
                aria-invalid={!!errors.slug}
                aria-describedby={d}
                {...form.register('slug')}
              />
            )}
          </Field>
        </div>
        <Field label="Card headline" error={errors.headline?.message} hint="The title on listing cards.">
          {(id, d) => (
            <input
              id={id}
              autoComplete="off"
              className={inputClass}
              aria-invalid={!!errors.headline}
              aria-describedby={d}
              {...form.register('headline')}
            />
          )}
        </Field>
        <Field
          label="Summary"
          error={errors.summary?.message}
          hint="One or two sentences. Also the meta description on Google."
        >
          {(id, d) => (
            <textarea
              id={id}
              rows={3}
              className={`${inputClass} resize-y`}
              aria-invalid={!!errors.summary}
              aria-describedby={d}
              {...form.register('summary')}
            />
          )}
        </Field>
        <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={save.isPending}>
            Add case study
          </Button>
        </div>
      </form>
    </Modal>
  );
}
