'use client';

import { Controller, get, useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { ColorField } from '@/components/ColorField';
import { InlineTextField } from '@/components/InlineTextField';
import { LucideIconField } from '@/components/LucideIconField';
import { CountriesField, PlaceField, type Place } from '@/components/PlaceFields';
import { SearchSelect } from '@/components/SearchSelect';
import { TagsInput } from '@/components/TagsInput';
import { Button, Field, inputClass, Switch } from '@/components/ui';
import { friendlyMessage } from '@/schemas/service';
import { emptyItem, type FieldDef } from '@/schemas/serviceFields';

type Values = Record<string, unknown>;
type Options = Record<string, readonly { value: string; label: string }[]>;

const join = (base: string, name: string) => (base ? `${base}.${name}` : name);
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** The error under a path, in plain words */
function useErrorAt(path: string) {
  const { formState } = useFormContext();
  const e = get(formState.errors, path) as { message?: string } | undefined;
  return e?.message ? friendlyMessage(e.message) : undefined;
}

function ErrorText({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="text-xs font-medium text-danger">
      {message}
    </p>
  ) : null;
}

/** Small square button (↑ ↓ ✕) */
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

/**
 * Draws a list of fields under `base` (a form path, '' for the top).
 * `parent` is the item one level up, for fields that depend on it (extra section types).
 */
export function FieldsEditor({
  fields,
  base = '',
  parent,
  options = {},
}: {
  fields: FieldDef[];
  base?: string;
  parent?: Values;
  options?: Options;
}) {
  const { control } = useFormContext();
  // the values next to these fields, for showIf: only this part of the form, so typing in one block
  // of a big form (the case study roadmap) does not redraw every other block
  const item = (useWatch({ control, name: (base || undefined) as string }) ?? {}) as Values;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((f) =>
        f.kind === 'keep' || (f.showIf && !f.showIf(item, parent)) ? null : (
          <div key={f.name} className={f.wide || f.kind === 'list' ? 'sm:col-span-2' : undefined}>
            <OneField f={f} path={join(base, f.name)} item={item} options={options} />
          </div>
        ),
      )}
    </div>
  );
}

function OneField({ f, path, item, options }: { f: FieldDef; path: string; item: Values; options: Options }) {
  const { register, control } = useFormContext();
  const error = useErrorAt(path);

  switch (f.kind) {
    case 'checkbox':
      return (
        <div className="space-y-1">
          <Switch label={f.label} {...register(path)} />
          {f.hint && <p className="text-xs text-ink-faint">{f.hint}</p>}
          <ErrorText message={error} />
        </div>
      );
    case 'tags':
      return (
        <Field label={f.label} error={error} hint={f.hint ?? 'Type, then press Enter to add.'}>
          {(id, describedBy) => (
            <Controller
              control={control}
              name={path}
              render={({ field }) => (
                <TagsInput
                  id={id}
                  value={(field.value as string[]) ?? []}
                  onChange={field.onChange}
                  max={f.max}
                  placeholder={f.placeholder ?? 'Type and press Enter'}
                  describedBy={describedBy}
                  invalid={!!error}
                />
              )}
            />
          )}
        </Field>
      );
    case 'select': {
      const list = options[f.name] ?? (f.options.length ? f.options : []);
      const optional = f.optional;
      return (
        <Field label={f.label} error={error} hint={f.hint}>
          {(id, describedBy) => (
            <select
              id={id}
              aria-describedby={describedBy}
              aria-invalid={!!error || undefined}
              className={inputClass}
              {...register(path)}
            >
              <option value="" disabled={!optional}>
                {optional ? '— None —' : 'Pick one'}
              </option>
              {list.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          )}
        </Field>
      );
    }
    case 'color':
      return (
        <Controller
          control={control}
          name={path}
          render={({ field }) => (
            <ColorField
              label={f.label}
              hint={f.hint}
              error={error}
              autoLabel="Auto"
              value={(field.value as string) ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
            />
          )}
        />
      );
    case 'icon':
      return (
        <Controller
          control={control}
          name={path}
          render={({ field }) => (
            <LucideIconField
              label={f.label}
              hint={f.hint}
              error={error}
              optional={f.optional}
              value={(field.value as string) ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
            />
          )}
        />
      );
    case 'place':
      return (
        <Controller
          control={control}
          name={path}
          render={({ field }) => (
            <PlaceField
              label={f.label}
              hint={f.hint}
              error={error}
              placeholder={f.placeholder}
              value={(field.value as Place | null) ?? null}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
      );
    case 'search':
      return (
        <Controller
          control={control}
          name={path}
          render={({ field }) => (
            <SearchSelect
              label={f.label}
              hint={f.hint}
              error={error}
              options={f.options}
              none={f.none}
              value={(field.value as string) ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
      );
    case 'countries':
      return (
        <Controller
          control={control}
          name={path}
          render={({ field }) => (
            <CountriesField
              label={f.label}
              hint={f.hint}
              error={error}
              placeholder={f.placeholder}
              value={(field.value as string[]) ?? []}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
      );
    case 'keep':
      return null;
    case 'link':
      return (
        <fieldset className="space-y-1.5">
          <legend className="mb-1.5 text-sm font-semibold text-ink">{f.label}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            <SubInput path={`${path}.label`} label={`${f.label}: text`} placeholder="Button text" />
            <SubInput path={`${path}.href`} label={`${f.label}: link`} placeholder="/#contact" mono />
          </div>
          {f.hint && <p className="text-xs text-ink-faint">{f.hint}</p>}
          <ErrorText message={error} />
        </fieldset>
      );
    case 'weeks':
      return (
        <fieldset className="space-y-1.5">
          <legend className="mb-1.5 text-sm font-semibold text-ink">{f.label}</legend>
          <div className="grid grid-cols-2 gap-2">
            <SubInput path={`${path}.start`} label="First week" placeholder="First week" number />
            <SubInput path={`${path}.end`} label="Last week" placeholder="Last week" number />
          </div>
          {f.hint && !error && <p className="text-xs text-ink-faint">{f.hint}</p>}
          {/* the backend checks the pair: the error sits on "weeks" or on one of its two numbers */}
          <ErrorText message={error} />
        </fieldset>
      );
    case 'group':
      return (
        <fieldset className="space-y-2 rounded-2xl border border-line p-4">
          <legend className="px-1 text-sm font-semibold text-ink">{f.label}</legend>
          {f.hint && <p className="text-xs text-ink-faint">{f.hint}</p>}
          <FieldsEditor fields={f.fields} base={path} parent={item} />
          <ErrorText message={error} />
        </fieldset>
      );
    case 'inline':
      return (
        <Controller
          control={control}
          name={path}
          render={({ field }) => (
            <InlineTextField
              label={f.label}
              hint={f.hint}
              error={error}
              rows={f.rows}
              value={(field.value as string) ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
            />
          )}
        />
      );
    case 'list':
      return <ListField f={f} path={path} parent={item} options={options} />;
    default:
      return (
        <Field label={f.label} error={error} hint={f.hint}>
          {(id, describedBy) =>
            f.kind === 'textarea' ? (
              <textarea
                id={id}
                rows={f.rows ?? 3}
                placeholder={f.placeholder}
                aria-invalid={!!error || undefined}
                aria-describedby={describedBy}
                className={`${inputClass} resize-y`}
                {...register(path)}
              />
            ) : (
              <input
                id={id}
                type={f.kind === 'date' ? 'date' : undefined}
                inputMode={f.kind === 'number' ? 'numeric' : undefined}
                placeholder={f.kind === 'date' ? undefined : f.placeholder}
                autoComplete="off"
                spellCheck={f.kind === 'text' && f.mono ? false : undefined}
                aria-invalid={!!error || undefined}
                aria-describedby={describedBy}
                className={`${inputClass} ${f.kind === 'text' && f.mono ? 'font-mono' : ''}`}
                {...register(path)}
              />
            )
          }
        </Field>
      );
  }
}

/** One of two boxes that make a link or a week pair */
function SubInput({
  path,
  label,
  placeholder,
  mono,
  number,
}: {
  path: string;
  label: string;
  placeholder: string;
  mono?: boolean;
  number?: boolean;
}) {
  const { register } = useFormContext();
  const error = useErrorAt(path);
  return (
    <div className="space-y-1">
      <input
        aria-label={label}
        placeholder={placeholder}
        autoComplete="off"
        inputMode={number ? 'numeric' : undefined}
        spellCheck={mono ? false : undefined}
        aria-invalid={!!error || undefined}
        className={`${inputClass} ${mono ? 'font-mono' : ''}`}
        {...register(path)}
      />
      <ErrorText message={error} />
    </div>
  );
}

/** A list of items, each in its own box, with ↑ ↓ ✕ and "Add …" */
function ListField({
  f,
  path,
  parent,
  options,
}: {
  f: FieldDef & { kind: 'list' };
  path: string;
  parent: Values;
  options: Options;
}) {
  const { control } = useFormContext();
  const list = useFieldArray({ control, name: path });
  const listError = useErrorAt(path);
  const Item = cap(f.item);
  return (
    <fieldset className="space-y-3">
      <legend className="mb-1 text-sm font-semibold text-ink">
        {f.label}{' '}
        <span className="font-normal text-ink-faint">
          ({list.fields.length} / {f.max})
        </span>
      </legend>
      {list.fields.length === 0 && (
        <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-ink-soft">
          {f.emptyText ?? 'Nothing yet. An empty list hides this part of the page.'}
        </p>
      )}
      {list.fields.map((row, i) => (
        <ListItem
          key={row.id}
          f={f}
          path={`${path}.${i}`}
          index={i}
          count={list.fields.length}
          parent={parent}
          options={options}
          onMove={list.move}
          onRemove={list.remove}
          label={`${Item} ${i + 1}`}
        />
      ))}
      <ErrorText message={listError} />
      <Button
        variant="subtle"
        className="px-3"
        disabled={list.fields.length >= f.max}
        onClick={() => list.append(emptyItem(f.fields))}
      >
        + Add {f.item}
      </Button>
    </fieldset>
  );
}

function ListItem({
  f,
  path,
  index: i,
  count,
  parent,
  options,
  onMove,
  onRemove,
  label,
}: {
  f: FieldDef & { kind: 'list' };
  path: string;
  index: number;
  count: number;
  parent: Values;
  options: Options;
  onMove: (from: number, to: number) => void;
  onRemove: (i: number) => void;
  label: string;
}) {
  // a plain-string item (checklist line) reports its error on the item itself
  const itemError = useErrorAt(path);
  return (
    <div className="space-y-3 rounded-2xl border border-line bg-canvas/40 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold text-ink">{label}</p>
        <div className="flex gap-1">
          <IconButton label={`Move ${label} up`} disabled={i === 0} onClick={() => onMove(i, i - 1)}>
            ↑
          </IconButton>
          <IconButton
            label={`Move ${label} down`}
            disabled={i === count - 1}
            onClick={() => onMove(i, i + 1)}
          >
            ↓
          </IconButton>
          <IconButton label={`Remove ${label}`} onClick={() => onRemove(i)}>
            ✕
          </IconButton>
        </div>
      </div>
      <FieldsEditor fields={f.fields} base={path} parent={parent} options={options} />
      <ErrorText message={itemError} />
    </div>
  );
}
