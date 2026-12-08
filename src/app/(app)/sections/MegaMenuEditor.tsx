'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import { useFieldArray, useForm, useFormContext, FormProvider, type FieldPath } from 'react-hook-form';
import { Button, inputClass } from '@/components/ui';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import {
  MAX_MENU_COLUMNS,
  MAX_MENU_LINKS,
  megaMenuForm,
  menuPath,
  type MegaMenuForm,
} from '@/schemas/section';
import type { Section, SectionBody } from './types';

/** Small square icon button (↑ ↓ ✕) */
function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: string;
}) {
  return (
    <Button
      variant="subtle"
      className="size-9 px-0"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function ErrorText({ message }: { message?: string }) {
  return message ? <p className="text-xs font-medium text-danger">{message}</p> : null;
}

/** The links inside one column: its own useFieldArray, so each column moves its links on its own */
function ColumnLinks({ col }: { col: number }) {
  const { control, register, formState } = useFormContext<MegaMenuForm>();
  const links = useFieldArray({ control, name: `columns.${col}.items` });
  const errors = formState.errors.columns?.[col]?.items;
  return (
    <div className="space-y-2">
      {links.fields.map((l, i) => (
        <div key={l.id} className="flex items-start gap-1.5">
          <div className="grid flex-1 gap-2 sm:grid-cols-2">
            <div className="space-y-1">
              <input
                aria-label={`Column ${col + 1}, link ${i + 1} text`}
                placeholder="Link text, e.g. Cloud"
                autoComplete="off"
                className={inputClass}
                aria-invalid={!!errors?.[i]?.label}
                {...register(`columns.${col}.items.${i}.label`)}
              />
              <ErrorText message={errors?.[i]?.label?.message} />
            </div>
            <div className="space-y-1">
              <input
                aria-label={`Column ${col + 1}, link ${i + 1} address`}
                placeholder="/services/cloud"
                autoComplete="off"
                spellCheck={false}
                className={`${inputClass} font-mono`}
                aria-invalid={!!errors?.[i]?.slug}
                {...register(`columns.${col}.items.${i}.slug`)}
              />
              <ErrorText message={errors?.[i]?.slug?.message} />
            </div>
          </div>
          <IconButton label={`Move link ${i + 1} up`} disabled={i === 0} onClick={() => links.move(i, i - 1)}>
            ↑
          </IconButton>
          <IconButton label={`Remove link ${i + 1}`} onClick={() => links.remove(i)}>
            ✕
          </IconButton>
        </div>
      ))}
      <ErrorText message={errors?.message ?? errors?.root?.message} />
      <Button
        variant="subtle"
        className="px-3"
        disabled={links.fields.length >= MAX_MENU_LINKS}
        onClick={() => links.append({ label: '', slug: '/' })}
      >
        + Add link
      </Button>
    </div>
  );
}

/** NAVIGATION + megaMenu: columns of links in the website header */
export function MegaMenuEditor({
  siteId,
  section,
  onSaved,
  onCancel,
}: {
  siteId: string;
  section: Section;
  onSaved: (msg: string) => void;
  onCancel: () => void;
}) {
  const form = useForm<MegaMenuForm>({
    resolver: zodResolver(megaMenuForm),
    // a menu saved in a wrong shape (e.g. by hand) opens empty instead of crashing
    defaultValues: { columns: megaMenuForm.shape.columns.safeParse(section.content).data ?? [] },
  });
  const columns = useFieldArray({ control: form.control, name: 'columns' });
  const { errors, isDirty } = form.formState;

  // Always PUT (not PATCH): the backend checks the menu's shape on PUT. Order and "shown" stay as they are.
  const save = useMutation({
    mutationFn: (v: MegaMenuForm) =>
      api.put<Section>(`/sections/site/${siteId}`, {
        sectionType: 'NAVIGATION',
        sectionKey: 'megaMenu',
        content: v.columns,
        displayOrder: section.displayOrder,
        isActive: section.isActive,
      } satisfies SectionBody),
    onSuccess: () => onSaved('The menu was saved'),
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'VALIDATION_ERROR' && err.details.length) {
        for (const d of err.details)
          form.setError(menuPath(d.path) as FieldPath<MegaMenuForm>, { message: d.message });
        return;
      }
      showApiError(err);
    },
  });

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-4">
        <p className="text-sm text-ink-soft">
          The menu in the website header. Each column has a title and a list of links. Addresses start with /.
        </p>
        <p className="rounded-xl border border-line bg-canvas/60 px-3 py-2 text-sm text-ink-soft">
          The Solutions columns are not made here: they come from the{' '}
          <Link href="/solutions/groups" className="font-medium text-accent hover:underline">
            Solutions page
          </Link>{' '}
          (its live groups and pages on this website).
        </p>

        {columns.fields.length === 0 && (
          <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-ink-faint">
            The menu is empty. Add a column to start.
          </p>
        )}
        <ol className="space-y-3">
          {columns.fields.map((c, i) => (
            <li key={c.id} className="space-y-3 rounded-2xl border border-line bg-canvas/50 p-4">
              <div className="flex items-start gap-1.5">
                <div className="flex-1 space-y-1">
                  <input
                    aria-label={`Column ${i + 1} title`}
                    placeholder="Column title, e.g. Services"
                    autoComplete="off"
                    className={`${inputClass} font-semibold`}
                    aria-invalid={!!errors.columns?.[i]?.title}
                    {...form.register(`columns.${i}.title`)}
                  />
                  <ErrorText message={errors.columns?.[i]?.title?.message} />
                </div>
                <IconButton
                  label={`Move column ${i + 1} up`}
                  disabled={i === 0}
                  onClick={() => columns.move(i, i - 1)}
                >
                  ↑
                </IconButton>
                <IconButton
                  label={`Move column ${i + 1} down`}
                  disabled={i === columns.fields.length - 1}
                  onClick={() => columns.move(i, i + 1)}
                >
                  ↓
                </IconButton>
                <IconButton label={`Remove column ${i + 1}`} onClick={() => columns.remove(i)}>
                  ✕
                </IconButton>
              </div>
              <ColumnLinks col={i} />
            </li>
          ))}
        </ol>
        <ErrorText message={errors.columns?.message ?? errors.columns?.root?.message} />
        <Button
          disabled={columns.fields.length >= MAX_MENU_COLUMNS}
          onClick={() => columns.append({ title: '', items: [] })}
        >
          + Add column
        </Button>

        <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
          <Button onClick={onCancel}>Cancel</Button>
          <Button type="submit" variant="primary" loading={save.isPending} disabled={!isDirty}>
            Save menu
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
