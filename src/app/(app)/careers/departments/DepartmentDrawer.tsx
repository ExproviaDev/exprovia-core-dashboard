'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Drawer, DrawerDelete } from '@/components/Drawer';
import { Field, inputClass } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { departmentForm, type DepartmentForm } from '@/schemas/career';
import { slugify } from '@/schemas/common';
import { TONES, type Department } from '../types';

export const DEPARTMENTS_KEY = ['career-departments'] as const;

/** Add (department = null) or edit one department, in the shared category drawer. */
export function DepartmentDrawer({
  department,
  onClose,
}: {
  department: Department | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const form = useForm<DepartmentForm>({
    resolver: zodResolver(departmentForm),
    defaultValues: department
      ? { label: department.label, slug: department.slug, tone: department.tone }
      : { label: '', slug: '', tone: 'p' },
  });
  const { errors, isDirty } = form.formState;
  const done = (message: string) => {
    void qc.invalidateQueries({ queryKey: DEPARTMENTS_KEY });
    void qc.invalidateQueries({ queryKey: ['list', '/careers/jobs'] });
    toast({ tone: 'green', message });
    onClose();
  };
  const save = useMutation({
    mutationFn: (value: DepartmentForm) =>
      department
        ? api.patch<Department>(`/careers/departments/${department.id}`, value)
        : api.post<Department>('/careers/departments', value),
    onSuccess: (row) => done(department ? `${row.label} was saved` : `${row.label} was added`),
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409)
        return form.setError('slug', { message: 'Another department already uses this slug' });
      showApiError(error, form.setError);
    },
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/careers/departments/${department!.id}`),
    onSuccess: () => done(`${department?.label ?? 'The department'} was deleted`),
    // DEPARTMENT_IN_USE: the server says how many jobs still use it
    onError: (error) => showApiError(error),
  });
  const label = form.register('label', {
    onChange: (event) => {
      if (!department && !form.getFieldState('slug').isDirty)
        form.setValue('slug', slugify(event.target.value, 100), {
          shouldValidate: form.formState.isSubmitted,
        });
    },
  });
  return (
    <Drawer
      title={department ? `Edit ${department.label}` : 'New department'}
      dirty={isDirty}
      onClose={onClose}
      onSubmit={(e) => {
        form.clearErrors();
        form.handleSubmit((value) => save.mutate(value))(e);
      }}
      submitLabel={department ? 'Save changes' : 'Add department'}
      saving={save.isPending}
      submitDisabled={!!department && !isDirty}
      footerStart={
        department && (
          <DrawerDelete
            name={department.label}
            count={department.jobCount ?? 0}
            noun={['job', 'jobs']}
            label="Delete department"
            loading={remove.isPending}
            onConfirm={() => remove.mutate()}
          />
        )
      }
    >
      <Field
        label="Label"
        error={errors.label?.message}
        hint="The tab on the job board, and the line above a job title."
      >
        {(id, describedBy) => (
          <input
            id={id}
            autoComplete="off"
            placeholder="AI Engineering"
            className={inputClass}
            aria-invalid={!!errors.label}
            aria-describedby={describedBy}
            {...label}
          />
        )}
      </Field>
      <Field
        label="Id (slug)"
        error={errors.slug?.message}
        hint="The website filters jobs by this stable id."
      >
        {(id, describedBy) => (
          <input
            id={id}
            autoComplete="off"
            spellCheck={false}
            placeholder="ai-engineering"
            className={`${inputClass} font-mono`}
            aria-invalid={!!errors.slug}
            aria-describedby={describedBy}
            {...form.register('slug')}
          />
        )}
      </Field>
      <Field
        label="Colour"
        error={errors.tone?.message}
        hint="The website's colour for this department's dot and label."
      >
        {(id, describedBy) => (
          <select id={id} className={inputClass} aria-describedby={describedBy} {...form.register('tone')}>
            {TONES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        )}
      </Field>
    </Drawer>
  );
}
