'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import {
  useFieldArray,
  useForm,
  useWatch,
  type Control,
  type UseFormRegister,
  type UseFormSetValue,
} from 'react-hook-form';
import { FormCard } from '@/components/FormPage';
import { Field, inputClass, Switch } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { SaveBar } from '../SaveBar';
import { FIELD_MAX, FIELD_WHAT, LOCKED_FIELDS, type FormField } from './types';

type Values = { items: (Omit<FormField, 'maxLength'> & { maxLength: string })[] };

const toForm = (fields: FormField[]): Values => ({
  items: fields.map((f) => ({ ...f, maxLength: String(f.maxLength) })),
});

const moveButton =
  'grid size-9 place-items-center rounded-lg border border-line text-ink-soft transition-colors hover:text-accent disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none';

/** The 7 usual fields of the form: label, placeholder, on or off, required, longest answer, order */
export function FormFieldsPanel({
  siteId,
  fields,
  onSaved,
  onDirty,
}: {
  siteId: string;
  fields: FormField[];
  onSaved: () => Promise<unknown>;
  onDirty: (dirty: boolean) => void;
}) {
  const values = useMemo(() => toForm(fields), [fields]);
  const form = useForm<Values>({ values });
  const rows = useFieldArray({ control: form.control, name: 'items' });
  const { isDirty, errors } = form.formState;
  useEffect(() => onDirty(isDirty), [isDirty, onDirty]);

  const save = useMutation({
    mutationFn: (v: Values) =>
      api.put(`/careers/form/${siteId}/fields`, {
        items: v.items.map((f) => ({
          ...f,
          maxLength: f.maxLength.trim() === '' ? null : Number(f.maxLength),
        })),
      }),
    onSuccess: async () => {
      await onSaved();
      toast({ tone: 'green', message: 'The fields were saved' });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.details.length && err.status < 500) {
        for (const d of err.details) form.setError(d.path as never, { message: d.message });
        toast({ tone: 'red', title: 'Not saved', message: 'Some boxes need a fix. They are marked in red.' });
        return;
      }
      showApiError(err);
    },
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        form.clearErrors();
        form.handleSubmit((v) => save.mutate(v))(e);
      }}
      className="space-y-6"
    >
      <FormCard
        title="Fields"
        text="The usual fields of the form, in this order. Full name and email are always on and required: the team needs them to reply."
      >
        <ol className="space-y-4">
          {rows.fields.map((row, i) => (
            <li key={row.id} className="space-y-4 rounded-2xl border border-line p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-bold text-ink">
                  {i + 1}. {FIELD_WHAT[row.name]}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className={moveButton}
                    aria-label={`Move ${FIELD_WHAT[row.name]} up`}
                    disabled={i === 0}
                    onClick={() => rows.move(i, i - 1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className={moveButton}
                    aria-label={`Move ${FIELD_WHAT[row.name]} down`}
                    disabled={i === rows.fields.length - 1}
                    onClick={() => rows.move(i, i + 1)}
                  >
                    ↓
                  </button>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Label" error={errors.items?.[i]?.label?.message}>
                  {(id, d) => (
                    <input
                      id={id}
                      className={inputClass}
                      aria-describedby={d}
                      aria-invalid={!!errors.items?.[i]?.label}
                      {...form.register(`items.${i}.label`)}
                    />
                  )}
                </Field>
                <Field label="Placeholder" error={errors.items?.[i]?.placeholder?.message}>
                  {(id, d) => (
                    <input
                      id={id}
                      className={inputClass}
                      aria-describedby={d}
                      {...form.register(`items.${i}.placeholder`)}
                    />
                  )}
                </Field>
                <Field
                  label="Longest answer (characters)"
                  error={errors.items?.[i]?.maxLength?.message}
                  hint={`At most ${FIELD_MAX[row.name]}.`}
                >
                  {(id, d) => (
                    <input
                      id={id}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={FIELD_MAX[row.name]}
                      className={inputClass}
                      aria-describedby={d}
                      aria-invalid={!!errors.items?.[i]?.maxLength}
                      {...form.register(`items.${i}.maxLength`)}
                    />
                  )}
                </Field>
                <Toggles
                  i={i}
                  control={form.control}
                  register={form.register}
                  setValue={form.setValue}
                  name={row.name}
                />
              </div>
              {(errors.items?.[i]?.required || errors.items?.[i]?.enabled) && (
                <p className="text-sm text-danger">
                  {errors.items?.[i]?.required?.message ?? errors.items?.[i]?.enabled?.message}
                </p>
              )}
            </li>
          ))}
        </ol>
        {errors.items?.message && <p className="text-sm text-danger">{errors.items.message}</p>}
      </FormCard>
      <SaveBar
        dirty={isDirty}
        saving={save.isPending}
        onUndo={() => form.reset(values)}
        saveLabel="Save fields"
      />
    </form>
  );
}

/** On the form, and required. Full name and email: a click says why they stay on, instead of a grey switch */
function Toggles({
  i,
  control,
  register,
  setValue,
  name,
}: {
  i: number;
  control: Control<Values>;
  register: UseFormRegister<Values>;
  setValue: UseFormSetValue<Values>;
  name: FormField['name'];
}) {
  const enabled = useWatch({ control, name: `items.${i}.enabled` });
  const locked = LOCKED_FIELDS.includes(name);
  const why = () =>
    toast({
      tone: 'red',
      title: 'Always on',
      message: `${FIELD_WHAT[name]} is always on the form and required: the team needs it to reply.`,
    });
  if (locked)
    return (
      <div className="flex flex-wrap items-center gap-5 self-end pb-2">
        <Switch label="On the form" checked readOnly onClick={(e) => (e.preventDefault(), why())} />
        <Switch label="Required" checked readOnly onClick={(e) => (e.preventDefault(), why())} />
      </div>
    );
  return (
    <div className="flex flex-wrap items-center gap-5 self-end pb-2">
      <Switch
        label="On the form"
        {...register(`items.${i}.enabled`, {
          // a field off the form cannot be required
          onChange: (e) => !e.target.checked && setValue(`items.${i}.required`, false, { shouldDirty: true }),
        })}
      />
      <Switch
        label="Required"
        {...register(`items.${i}.required`)}
        onClick={(e) => {
          if (!enabled) {
            e.preventDefault();
            toast({
              tone: 'red',
              message: 'Turn the field on first: only a field on the form can be required.',
            });
          }
        }}
      />
    </div>
  );
}
