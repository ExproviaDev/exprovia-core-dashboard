'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { ColorField } from '@/components/ColorField';
import { Drawer, DrawerDelete } from '@/components/Drawer';
import { Field, inputClass } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { slugify } from '@/schemas/common';
import { categoryForm, toCategoryBody, type CategoryForm } from '@/schemas/insight';
import { CATEGORIES_KEY, type CategoryRow } from '../types';

/**
 * Add (category = null) or edit one insight category, in the shared category drawer.
 */
export function CategoryDrawer({
  category: c,
  onClose,
}: {
  category: CategoryRow | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const form = useForm<CategoryForm>({
    resolver: zodResolver(categoryForm),
    defaultValues: c
      ? { label: c.label, tag: c.tag, slug: c.slug, color: c.color ?? '' }
      : { label: '', tag: '', slug: '', color: '' },
  });
  const { errors, isDirty } = form.formState;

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
    <Drawer
      title={c ? `Edit ${c.label}` : 'New insight category'}
      dirty={isDirty}
      onClose={onClose}
      onSubmit={(e) => form.handleSubmit((v) => save.mutate(v))(e)}
      submitLabel={c ? 'Save changes' : 'Add category'}
      saving={save.isPending}
      submitDisabled={!!c && !isDirty}
      footerStart={
        c && (
          <DrawerDelete
            name={c.label}
            count={c.articleCount}
            noun={['article', 'articles']}
            loading={remove.isPending}
            onConfirm={() => remove.mutate()}
          />
        )
      }
    >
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
    </Drawer>
  );
}
