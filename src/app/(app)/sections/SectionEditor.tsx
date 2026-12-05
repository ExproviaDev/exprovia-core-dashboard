'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Button, ConfirmButton, Field, inputClass, Switch } from '@/components/ui';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { SECTION_TYPES, sectionForm, type SectionForm } from '@/schemas/section';
import type { Section, SectionBody } from './types';

export const TYPE_LABEL = { HOMEPAGE: 'Home page', NAVIGATION: 'Navigation' } as const;

/**
 * Any section except the mega menu: its content is JSON written by hand.
 * section = edit (type and key stay as they are), no section = new.
 */
export function SectionEditor({
  siteId,
  section,
  existing,
  onSaved,
  onCancel,
}: {
  siteId: string;
  section?: Section;
  existing: Section[]; // to stop "new" from silently overwriting a section with the same type + key
  onSaved: (msg: string) => void;
  onCancel: () => void;
}) {
  const form = useForm<SectionForm>({
    resolver: zodResolver(sectionForm),
    defaultValues: section
      ? {
          sectionType: section.sectionType,
          sectionKey: section.sectionKey,
          content: JSON.stringify(section.content ?? {}, null, 2),
          displayOrder: section.displayOrder,
          isActive: section.isActive,
        }
      : { sectionType: 'HOMEPAGE', sectionKey: '', content: '{}', displayOrder: 0, isActive: true },
  });
  const { errors, isDirty } = form.formState;

  const save = useMutation({
    mutationFn: (v: SectionForm) =>
      api.put<Section>(`/sections/site/${siteId}`, {
        ...v,
        content: JSON.parse(v.content),
      } satisfies SectionBody),
    onSuccess: (s) => onSaved(`${s.sectionKey} was saved`),
    onError: (err) => {
      // the server checks the content's shape (e.g. a mega menu): its paths start with "content."
      if (err instanceof ApiError && err.code === 'VALIDATION_ERROR' && err.details.length) {
        for (const d of err.details) {
          const top = d.path.split('.')[0] as keyof SectionForm;
          const field = top in sectionForm.shape ? top : 'content';
          // a deep path (content.0.items.1.slug) is kept in the message so the writer can find the spot
          form.setError(field, { message: d.path.includes('.') ? `${d.path}: ${d.message}` : d.message });
        }
        return;
      }
      showApiError(err);
    },
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/sections/${section!.id}`),
    onSuccess: () => onSaved(`${section!.sectionKey} was deleted`),
    onError: (err) => showApiError(err),
  });

  const submit = form.handleSubmit((v) => {
    const taken = existing.some((s) => s.sectionType === v.sectionType && s.sectionKey === v.sectionKey);
    if (!section && taken) {
      form.setError('sectionKey', {
        message: 'This website already has this section. Edit it from the list.',
      });
      return;
    }
    save.mutate(v);
  });

  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      {section ? (
        <p className="text-sm text-ink-soft">
          {TYPE_LABEL[section.sectionType]} · <span className="font-mono">{section.sectionKey}</span>
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type" error={errors.sectionType?.message}>
            {(fid, describedBy) => (
              <select
                id={fid}
                className={inputClass}
                aria-describedby={describedBy}
                {...form.register('sectionType')}
              >
                {SECTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TYPE_LABEL[t]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Key" error={errors.sectionKey?.message} hint="e.g. hero, testimonials">
            {(fid, describedBy) => (
              <input
                id={fid}
                placeholder="hero"
                autoComplete="off"
                spellCheck={false}
                className={`${inputClass} font-mono`}
                aria-invalid={!!errors.sectionKey}
                aria-describedby={describedBy}
                {...form.register('sectionKey')}
              />
            )}
          </Field>
        </div>
      )}

      <Field
        label="Content (JSON)"
        error={errors.content?.message}
        hint="What the website shows in this section, as JSON."
      >
        {(fid, describedBy) => (
          <textarea
            id={fid}
            rows={12}
            spellCheck={false}
            className={`${inputClass} resize-y font-mono text-xs leading-relaxed`}
            aria-invalid={!!errors.content}
            aria-describedby={describedBy}
            {...form.register('content')}
          />
        )}
      </Field>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <Field label="Order" error={errors.displayOrder?.message} hint="Smaller comes first.">
          {(fid, describedBy) => (
            <input
              id={fid}
              type="number"
              min={0}
              step={1}
              className={`${inputClass} w-28`}
              aria-invalid={!!errors.displayOrder}
              aria-describedby={describedBy}
              {...form.register('displayOrder', { valueAsNumber: true })}
            />
          )}
        </Field>
        <Switch label="Shown on the website" {...form.register('isActive')} />
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          {section && (
            <ConfirmButton
              label="Delete section"
              message={`Delete the ${section.sectionKey} section? It disappears from the website. This cannot be undone.`}
              loading={remove.isPending}
              onConfirm={() => remove.mutate()}
            />
          )}
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button onClick={onCancel}>Cancel</Button>
          <Button type="submit" variant="primary" loading={save.isPending} disabled={!!section && !isDirty}>
            {section ? 'Save changes' : 'Add section'}
          </Button>
        </div>
      </div>
    </form>
  );
}
