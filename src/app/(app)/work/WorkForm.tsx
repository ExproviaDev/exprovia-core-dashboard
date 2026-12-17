'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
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

/** The same rules as the backend's createWorkSchema */
const newWorkSchema = z.object({
  title: z.string().trim().min(1, 'Enter the project name').max(255),
  slug: z
    .string()
    .trim()
    .min(2, 'Needs at least 2 characters')
    .max(160)
    .regex(
      /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/,
      'Use lowercase letters, numbers and single hyphens, starting with a letter',
    ),
  tagline: z.string().trim().max(255),
});
type NewWork = z.infer<typeof newWorkSchema>;

export function WorkForm() {
  const router = useRouter();
  const qc = useQueryClient();
  const form = useForm<NewWork>({
    resolver: zodResolver(newWorkSchema),
    defaultValues: { title: '', slug: '', tagline: '' },
  });
  useEffect(() => () => form.reset(), [form]);
  const { errors, isDirty } = form.formState;
  const slug = useWatch({ control: form.control, name: 'slug' });

  const save = useMutation({
    mutationFn: (v: NewWork) => api.post<{ id: string; title: string }>('/work', v),
    onSuccess: async (item) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['list', '/work'] }),
        qc.invalidateQueries({ queryKey: ['work-options'] }),
        qc.invalidateQueries({ queryKey: ['work-catalog', '/work/options'] }),
      ]);
      toast({
        tone: 'green',
        message: `${item.title} was added as a draft. Now add its screenshot and details.`,
      });
      router.replace(`/work/edit?id=${item.id}`);
    },
    onError: (err) => showApiError(err, form.setError, 'slug'),
  });

  const title = form.register('title', {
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
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Add a project</h1>
        <p className="text-ink-soft">
          It is saved as a draft and stays off every website until you publish it.
        </p>
      </div>

      <FormCard title="Project" text="Start with its name and address. The rest is added in the editor.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Project name" error={errors.title?.message}>
            {(id, describedBy) => (
              <input
                id={id}
                className={inputClass}
                placeholder="Oliver’s Travels"
                aria-invalid={!!errors.title}
                aria-describedby={describedBy}
                {...title}
              />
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
            <Field
              label="Line under the name (optional)"
              error={errors.tagline?.message}
              hint="Shown under the name on the card and the page."
            >
              {(id, describedBy) => (
                <input
                  id={id}
                  className={inputClass}
                  placeholder="Luxury Villas & House Rentals"
                  aria-describedby={describedBy}
                  {...form.register('tagline')}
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
        saveLabel="Add project"
        onCancel={() => router.push('/work')}
      />
    </form>
  );
}
