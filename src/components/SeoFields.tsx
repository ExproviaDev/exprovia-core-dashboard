'use client';

import { Controller, useFormContext, useWatch, type FieldErrors } from 'react-hook-form';
import type { SeoFields as Seo } from '@/schemas/common';
import { TagsInput } from './TagsInput';
import { Field, inputClass, Switch } from './ui';

/** "12 / 120", red when over the limit */
function Count({ n, max }: { n: number; max: number }) {
  return (
    <span className={`text-xs font-normal tabular-nums ${n > max ? 'text-danger' : 'text-ink-faint'}`}>
      {n} / {max}
    </span>
  );
}

/**
 * The seoMetadata part of a form, with a Google-style preview.
 * The parent wraps its form in <FormProvider {...form}>.
 */
export function SeoFields({ slugPath }: { slugPath?: string }) {
  const { register, control, formState } = useFormContext<{ seoMetadata: Seo }>();
  const errors = (formState.errors.seoMetadata ?? {}) as FieldErrors<Seo>;
  const title = useWatch({ control, name: 'seoMetadata.metaTitle' }) ?? '';
  const desc = useWatch({ control, name: 'seoMetadata.metaDescription' }) ?? '';

  return (
    <div className="space-y-5">
      {/* What people see on Google */}
      <div aria-hidden className="space-y-1 rounded-2xl border border-line bg-canvas/60 p-4">
        <p className="text-xs font-semibold tracking-wide text-ink-faint uppercase">Google preview</p>
        <p className="truncate text-xs text-ink-soft">exprovia.com{slugPath ?? ''}</p>
        <p className="truncate text-lg leading-snug text-accent">{title || 'Your page title'}</p>
        <p className="line-clamp-2 text-sm text-ink-soft">
          {desc || 'A short description of the page that shows under the title.'}
        </p>
      </div>

      <Field
        label="Title on Google"
        error={errors.metaTitle?.message}
        hint={
          <span className="flex justify-between gap-2">
            Best under 60 characters. <Count n={title.length} max={120} />
          </span>
        }
      >
        {(id, describedBy) => (
          <input
            id={id}
            className={inputClass}
            aria-invalid={!!errors.metaTitle}
            aria-describedby={describedBy}
            {...register('seoMetadata.metaTitle')}
          />
        )}
      </Field>
      <Field
        label="Description on Google"
        error={errors.metaDescription?.message}
        hint={
          <span className="flex justify-between gap-2">
            Best around 150 characters. <Count n={desc.length} max={320} />
          </span>
        }
      >
        {(id, describedBy) => (
          <textarea
            id={id}
            rows={3}
            className={`${inputClass} resize-y`}
            aria-invalid={!!errors.metaDescription}
            aria-describedby={describedBy}
            {...register('seoMetadata.metaDescription')}
          />
        )}
      </Field>
      <Field
        label="Keywords (optional)"
        error={errors.keywords?.message ?? errors.keywords?.root?.message}
        hint="Type a word and press Enter. Up to 30."
      >
        {(id, describedBy) => (
          <Controller
            control={control}
            name="seoMetadata.keywords"
            render={({ field }) => (
              <TagsInput
                id={id}
                describedBy={describedBy}
                value={field.value ?? []}
                onChange={field.onChange}
                max={30}
                placeholder="e.g. cloud migration"
                errors={(field.value ?? []).map((_, i) => errors.keywords?.[i]?.message)}
              />
            )}
          />
        )}
      </Field>
      <Field
        label="Share image link (optional)"
        error={errors.ogImage?.message}
        hint="The picture shown when the page is shared on social media."
      >
        {(id, describedBy) => (
          <input
            id={id}
            type="url"
            inputMode="url"
            spellCheck={false}
            className={inputClass}
            placeholder="https://…/image.jpg"
            aria-invalid={!!errors.ogImage}
            aria-describedby={describedBy}
            {...register('seoMetadata.ogImage')}
          />
        )}
      </Field>
    </div>
  );
}

/**
 * A switch for pages that can borrow SEO from their parent (a location uses its service's).
 * Off: the SEO fields are hidden and the API gets seoMetadata: null. On: the normal SEO fields.
 */
export function CustomSeo({ slugPath, inheritsFrom }: { slugPath?: string; inheritsFrom: string }) {
  const { register, control } = useFormContext<{ customSeo: boolean }>();
  const on = useWatch({ control, name: 'customSeo' });
  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <Switch label="Use its own Google text" {...register('customSeo')} />
        <p className="text-xs text-ink-faint">
          {on
            ? 'This page shows the text below on Google.'
            : `Off: this page uses the ${inheritsFrom}’s Google text. Turn it on to write its own.`}
        </p>
      </div>
      {on && <SeoFields slugPath={slugPath} />}
    </div>
  );
}
