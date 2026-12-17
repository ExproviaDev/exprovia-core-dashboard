'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { FormActions, FormCard } from '@/components/FormPage';
import { Field, inputClass } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { newJobForm, type NewJobForm } from '@/schemas/career';
import { slugify } from '@/schemas/common';
import { DEPARTMENTS_KEY } from './departments/DepartmentDrawer';
import type { Department } from './types';

/** /careers/new — a job starts with its title, address and department; the rest is in the editor */
export function JobForm() {
  const router = useRouter();
  const qc = useQueryClient();
  const departments = useQuery({
    queryKey: DEPARTMENTS_KEY,
    queryFn: () => api.get<Department[]>('/careers/departments'),
  });
  const form = useForm<NewJobForm>({
    resolver: zodResolver(newJobForm),
    defaultValues: { title: '', slug: '', departmentId: '' },
  });
  useEffect(() => () => form.reset(), [form]);
  const { errors, isDirty } = form.formState;
  const slug = useWatch({ control: form.control, name: 'slug' });

  const save = useMutation({
    mutationFn: (v: NewJobForm) => api.post<{ id: string; title: string }>('/careers/jobs', v),
    onSuccess: async (job) => {
      await qc.invalidateQueries({ queryKey: ['list', '/careers/jobs'] });
      toast({ tone: 'green', message: `${job.title} was added as a draft. Now write its details.` });
      router.replace(`/careers/edit?id=${job.id}`);
    },
    onError: (err) => showApiError(err, form.setError, 'slug'),
  });

  const title = form.register('title', {
    onChange: (e) => {
      if (!form.getFieldState('slug').isDirty)
        form.setValue('slug', slugify(e.target.value, 160), { shouldValidate: form.formState.isSubmitted });
    },
  });
  const noDepartments = departments.isSuccess && departments.data.length === 0;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        form.clearErrors();
        form.handleSubmit((v) => save.mutate(v))(e);
      }}
      className="space-y-6"
    >
      <div className="space-y-2">
        <Link href="/careers" className="inline-flex text-sm font-medium text-ink-soft hover:text-accent">
          ← All jobs
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Add a job</h1>
        <p className="text-ink-soft">
          It is saved as a draft and stays off every website until you publish it.
        </p>
      </div>

      <FormCard
        title="Job"
        text="Start with its title, address and department. The rest is added in the editor."
      >
        {noDepartments && (
          <p className="rounded-2xl border border-warning/40 bg-warning/5 p-3 text-sm text-ink-soft">
            There is no department yet.{' '}
            <Link href="/careers/departments" className="font-semibold text-accent underline">
              Add one first
            </Link>
            .
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Job title" error={errors.title?.message}>
            {(id, describedBy) => (
              <input
                id={id}
                className={inputClass}
                placeholder="Senior AI Engineer"
                aria-invalid={!!errors.title}
                aria-describedby={describedBy}
                {...title}
              />
            )}
          </Field>
          <Field
            label="URL slug"
            error={errors.slug?.message}
            hint={`The page address: /careers/${slug || '…'}`}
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
          <Field label="Department" error={errors.departmentId?.message}>
            {(id, describedBy) => (
              <select
                id={id}
                className={inputClass}
                aria-invalid={!!errors.departmentId}
                aria-describedby={describedBy}
                {...form.register('departmentId')}
              >
                <option value="" disabled>
                  Pick one
                </option>
                {departments.data?.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>
      </FormCard>

      <FormActions
        editing={false}
        dirty={isDirty}
        saving={save.isPending}
        saveLabel="Add job"
        onCancel={() => router.push('/careers')}
      />
    </form>
  );
}
