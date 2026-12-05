'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { FormActions, FormCard } from '@/components/FormPage';
import { Field, inputClass } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { slugify } from '@/schemas/common';
import { newServiceForm, type NewServiceForm } from '@/schemas/service';
import { useCategories } from './types';

/**
 * A new service starts as a draft with just its card. The editor opens next, where the hero,
 * the sections and the rest are filled in tab by tab.
 */
export function ServiceForm() {
  const router = useRouter();
  const qc = useQueryClient();
  const categories = useCategories();
  const form = useForm<NewServiceForm>({
    resolver: zodResolver(newServiceForm),
    // ?categoryId= from the categories page picks the main service
    defaultValues: {
      title: '',
      slug: '',
      categoryId: useSearchParams().get('categoryId') ?? '',
      shortDescription: '',
    },
  });
  // Next keeps a page alive (hidden) after you leave it: start clean next time
  useEffect(() => () => form.reset(), [form]);
  const { errors, isDirty } = form.formState;
  const slug = useWatch({ control: form.control, name: 'slug' });
  const shortLen = (useWatch({ control: form.control, name: 'shortDescription' }) ?? '').length;

  const save = useMutation({
    mutationFn: (v: NewServiceForm) => api.post<{ id: string; title: string }>('/services', v),
    onSuccess: (s) => {
      qc.invalidateQueries({ queryKey: ['list', '/services'] });
      qc.invalidateQueries({ queryKey: ['service-categories'] });
      toast({ tone: 'green', message: `${s.title} was added as a draft. Now fill in its page.` });
      router.replace(`/services/edit?id=${s.id}&tab=hero`);
    },
    onError: (err) => showApiError(err, form.setError, 'slug'),
  });

  const title = form.register('title', {
    onChange: (e) => {
      // suggest a slug from the name until the user edits the slug
      if (!form.getFieldState('slug').isDirty)
        form.setValue('slug', slugify(e.target.value, 255), { shouldValidate: form.formState.isSubmitted });
    },
  });

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((v) => save.mutate(v))}
      className="mx-auto max-w-3xl space-y-6"
    >
      <div className="space-y-2">
        <Link
          href="/services"
          className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
        >
          ← All services
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Add a new service</h1>
        <p className="text-ink-soft">
          Start with its card. It is saved as a draft, so no website shows it until you put it live.
        </p>
      </div>

      <FormCard
        title="Listing card"
        text="The card in its main service block on the home page and /services."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" error={errors.title?.message}>
            {(id, d) => (
              <input
                id={id}
                placeholder="e.g. AI Chatbots"
                autoComplete="off"
                className={inputClass}
                aria-invalid={!!errors.title}
                aria-describedby={d}
                {...title}
              />
            )}
          </Field>
          <Field
            label="Short name (slug)"
            error={errors.slug?.message}
            hint={`The page address: /services/${slug || '…'}`}
          >
            {(id, d) => (
              <input
                id={id}
                placeholder="ai-chatbots"
                autoComplete="off"
                spellCheck={false}
                className={`${inputClass} font-mono`}
                aria-invalid={!!errors.slug}
                aria-describedby={d}
                {...form.register('slug')}
              />
            )}
          </Field>
        </div>
        <Field
          label="Main service"
          error={errors.categoryId?.message}
          hint="The block on /services this card sits in."
        >
          {(id, d) => (
            <select
              id={id}
              className={inputClass}
              disabled={!categories.data}
              aria-invalid={!!errors.categoryId}
              aria-describedby={d}
              {...form.register('categoryId')}
            >
              <option value="" disabled>
                Pick a main service
              </option>
              {categories.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field
          label="Card text"
          error={errors.shortDescription?.message}
          hint={
            <span className="flex justify-between gap-2">
              One or two sentences, 10 to 500 characters.
              <span className={`tabular-nums ${shortLen > 500 ? 'text-danger' : ''}`}>{shortLen} / 500</span>
            </span>
          }
        >
          {(id, d) => (
            <textarea
              id={id}
              rows={3}
              className={`${inputClass} resize-y`}
              aria-invalid={!!errors.shortDescription}
              aria-describedby={d}
              {...form.register('shortDescription')}
            />
          )}
        </Field>
      </FormCard>

      <FormActions
        editing={false}
        dirty={isDirty}
        saving={save.isPending}
        saveLabel="Add service"
        onCancel={() => router.push('/services')}
      />
    </form>
  );
}
