'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Controller,
  FormProvider,
  get,
  useFieldArray,
  useForm,
  useFormContext,
  useFormState,
  useWatch,
} from 'react-hook-form';
import { FormCard } from '@/components/FormPage';
import { TagsInput } from '@/components/TagsInput';
import { Button, Field, inputClass } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { BLOCK_TYPES, roadmapSchema, type BlockType } from '@/schemas/caseStudy';
import { slugify } from '@/schemas/common';
import { friendlyMessage } from '@/schemas/service';
import { FieldsEditor } from '../../../services/editor/FieldsEditor';
import type { CaseStudyEditor } from '../../types';
import { ArchitectureFlow, DistributionPreview } from './ArchitectureFlow';
import {
  BLOCK_FIELDS,
  friendlyPath,
  MAX_BLOCKS,
  MAX_PHASES,
  MAX_SECTIONS,
  newBlock,
  newPhase,
  newSection,
  NO_FIELDS_NOTE,
  roadmapBody,
  roadmapForm,
  TYPE_HINT,
  TYPE_LABEL,
  type BlockForm,
  type RoadmapForm,
} from './blocks';
import { TableGrid } from './TableGrid';

type Issue = { path: string; message: string };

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

function MoveButtons({
  name,
  i,
  count,
  onMove,
  onRemove,
}: {
  name: string;
  i: number;
  count: number;
  onMove: (from: number, to: number) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex shrink-0 gap-1">
      <IconButton label={`Move ${name} up`} disabled={i === 0} onClick={() => onMove(i, i - 1)}>
        ↑
      </IconButton>
      <IconButton label={`Move ${name} down`} disabled={i === count - 1} onClick={() => onMove(i, i + 1)}>
        ↓
      </IconButton>
      <IconButton label={`Remove ${name}`} onClick={onRemove}>
        ✕
      </IconButton>
    </div>
  );
}

const errorAt = (errors: object, path: string) =>
  (get(errors, path) as { message?: string } | undefined)?.message;

/** Is there any error at or under this path? */
const hasErrorUnder = (errors: object, path: string) => !!get(errors, path);

/** One text box bound to the form */
function TextField({
  path,
  label,
  hint,
  mono,
  rows,
  placeholder,
  onInput,
}: {
  path: string;
  label: string;
  hint?: string;
  mono?: boolean;
  rows?: number;
  placeholder?: string;
  onInput?: (v: string) => void;
}) {
  const { register, control } = useFormContext();
  const { errors } = useFormState({ control, name: path, exact: true });
  const m = errorAt(errors, path);
  const reg = register(path, onInput ? { onChange: (e) => onInput(e.target.value) } : undefined);
  return (
    <Field label={label} error={m ? friendlyMessage(m) : undefined} hint={hint}>
      {(id, d) =>
        rows ? (
          <textarea
            id={id}
            rows={rows}
            placeholder={placeholder}
            aria-invalid={!!m || undefined}
            aria-describedby={d}
            className={`${inputClass} resize-y`}
            {...reg}
          />
        ) : (
          <input
            id={id}
            autoComplete="off"
            spellCheck={mono ? false : undefined}
            placeholder={placeholder}
            aria-invalid={!!m || undefined}
            aria-describedby={d}
            className={`${inputClass} ${mono ? 'font-mono' : ''}`}
            {...reg}
          />
        )
      }
    </Field>
  );
}

export function RoadmapEditor({
  caseStudy,
  onSaved,
  onDirty,
}: {
  caseStudy: CaseStudyEditor;
  onSaved: () => Promise<unknown>;
  onDirty: (dirty: boolean) => void;
}) {
  const values = useMemo(() => roadmapForm(caseStudy.phases), [caseStudy.phases]);
  const form = useForm<RoadmapForm>({ defaultValues: values });
  const { isDirty } = form.formState;
  useEffect(() => onDirty(isDirty), [isDirty, onDirty]);
  const phases = useFieldArray({ control: form.control, name: 'phases' });
  const [issues, setIssues] = useState<Issue[]>([]);
  const summaryRef = useRef<HTMLDivElement>(null);

  /** Moved or removed: the numbers in the messages no longer fit, so they all go */
  const clear = () => {
    form.clearErrors();
    setIssues([]);
  };
  const show = (list: Issue[]) => {
    form.clearErrors();
    for (const i of list) form.setError(i.path as never, { message: i.message });
    setIssues(list);
    toast({ tone: 'red', title: 'Not saved', message: 'Some parts need a fix. They are listed at the top.' });
    requestAnimationFrame(() => summaryRef.current?.focus());
  };

  const save = useMutation({
    mutationFn: (body: ReturnType<typeof roadmapBody>) =>
      api.put(`/case-studies/${caseStudy.id}/roadmap`, body),
    onSuccess: async () => {
      clear();
      await onSaved();
      toast({ tone: 'green', message: 'Roadmap was saved' });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'VALIDATION_ERROR' && err.details.length)
        return show(err.details.map((d) => ({ path: d.path, message: d.message })));
      showApiError(err);
    },
  });

  const send = (v: RoadmapForm) => {
    const body = roadmapBody(v);
    // the same checks as the backend first: a mistake shows at once, and nothing is sent
    const check = roadmapSchema.safeParse(body);
    if (!check.success)
      return show(check.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })));
    save.mutate(body);
  };

  const current = form.getValues();

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={(e) => {
          // errors from the last save sit on paths that are not inputs (a list, a table cell): react-hook-form
          // would keep them and never send again, so they go first; the checks below find what is still wrong
          form.clearErrors();
          form.handleSubmit(send)(e);
        }}
        className="space-y-6"
      >
        <FormCard
          title="Roadmap"
          text="The story of the project, phase by phase. Each phase has sections (a menu entry each), and each section has blocks. The whole roadmap is saved at once."
        >
          {issues.length > 0 && (
            <div
              ref={summaryRef}
              tabIndex={-1}
              role="alert"
              className="space-y-2 rounded-2xl border border-danger/50 bg-danger/5 p-4 text-sm focus-visible:outline-none"
            >
              <p className="font-bold text-danger">
                Not saved: {issues.length === 1 ? '1 thing needs' : `${issues.length} things need`} a fix
              </p>
              <ul className="list-disc space-y-1 pl-5 text-ink">
                {issues.slice(0, 12).map((i) => (
                  <li key={`${i.path}:${i.message}`} className="break-words">
                    <span className="font-semibold">{friendlyPath(i.path, current)}</span>:{' '}
                    {friendlyMessage(i.message)}
                  </li>
                ))}
              </ul>
              {issues.length > 12 && (
                <p className="text-ink-soft">…and {issues.length - 12} more, marked in red.</p>
              )}
            </div>
          )}
          <NoDemoChoice />
          {phases.fields.length === 0 && (
            <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-ink-soft">
              No phases yet. A case study needs at least one phase with a section before it can go live.
            </p>
          )}
          <ol className="space-y-6">
            {phases.fields.map((p, pi) => (
              <PhaseCard
                key={p.id}
                pi={pi}
                count={phases.fields.length}
                onMove={(a, b) => {
                  phases.move(a, b);
                  clear();
                }}
                onRemove={() => {
                  phases.remove(pi);
                  clear();
                }}
              />
            ))}
          </ol>
          <Button
            variant="subtle"
            className="px-3"
            disabled={phases.fields.length >= MAX_PHASES}
            onClick={() => phases.append(newPhase())}
          >
            + Add phase{' '}
            <span className="font-normal text-ink-faint">
              ({phases.fields.length} / {MAX_PHASES})
            </span>
          </Button>
        </FormCard>

        <div className="sticky bottom-0 z-10 -mx-1 flex flex-col-reverse gap-2 rounded-2xl border border-line bg-surface/90 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          <p className="hidden text-sm text-ink-soft sm:block">
            {isDirty ? 'You have unsaved changes in the roadmap.' : 'No changes in the roadmap.'}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              disabled={!isDirty || save.isPending}
              onClick={() => {
                form.reset(values);
                clear();
              }}
            >
              Undo changes
            </Button>
            <Button type="submit" variant="primary" loading={save.isPending} disabled={!isDirty}>
              Save roadmap
            </Button>
          </div>
        </div>
      </form>
    </FormProvider>
  );
}

/** "No interactive demo": on when no section holds the demo */
function NoDemoChoice() {
  const { control, getValues, setValue } = useFormContext<RoadmapForm>();
  const phases = useWatch({ control, name: 'phases' }) ?? [];
  const any = phases.some((p) => p.sections?.some((s) => s.isDemoTarget));
  return (
    <div className="rounded-2xl border border-line bg-canvas/60 p-3 text-sm text-ink-soft">
      <label className="inline-flex items-center gap-2 font-medium text-ink">
        <input
          type="radio"
          name="cs-demo-target"
          className="size-4 accent-accent"
          checked={!any}
          onChange={() =>
            getValues('phases').forEach((p, pi) =>
              p.sections.forEach((_, si) =>
                setValue(`phases.${pi}.sections.${si}.isDemoTarget`, false, { shouldDirty: true }),
              ),
            )
          }
        />
        No interactive demo
      </label>
      <p className="mt-1 text-xs">
        Pick “Interactive demo এখানে” on one section to show the “Try the Interactive Demo” button in the
        hero. It opens that section.
      </p>
    </div>
  );
}

function PhaseCard({
  pi,
  count,
  onMove,
  onRemove,
}: {
  pi: number;
  count: number;
  onMove: (from: number, to: number) => void;
  onRemove: () => void;
}) {
  const { control, clearErrors } = useFormContext<RoadmapForm>();
  const base = `phases.${pi}` as const;
  const sections = useFieldArray({ control, name: `${base}.sections` });
  const { errors } = useFormState({ control, name: `${base}.sections` });
  const listError = errorAt(errors, `${base}.sections`);
  const title = useWatch({ control, name: `${base}.title` });
  const name = `Phase ${pi + 1}`;
  return (
    <li className="space-y-4 rounded-3xl border-2 border-accent/30 bg-surface p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 pt-1.5 text-base font-bold break-words text-ink">
          <span className="text-accent">{name}</span>
          {title?.trim() ? `: ${title}` : ''}
        </h3>
        <MoveButtons name={name} i={pi} count={count} onMove={onMove} onRemove={onRemove} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField path={`${base}.title`} label="Phase title" placeholder="Discovery" />
        <TextField
          path={`${base}.summary`}
          label="Summary (optional)"
          hint="One line under the phase title."
        />
      </div>
      <ol className="space-y-4">
        {sections.fields.map((s, si) => (
          <SectionCard
            key={s.id}
            pi={pi}
            si={si}
            count={sections.fields.length}
            onMove={(a, b) => {
              sections.move(a, b);
              clearErrors();
            }}
            onRemove={() => {
              sections.remove(si);
              clearErrors();
            }}
          />
        ))}
      </ol>
      {listError && (
        <p role="alert" className="text-xs font-medium text-danger">
          {friendlyMessage(listError)}
        </p>
      )}
      <Button
        variant="subtle"
        className="px-3"
        disabled={sections.fields.length >= MAX_SECTIONS}
        onClick={() => sections.append(newSection())}
      >
        + Add section to {name.toLowerCase()}{' '}
        <span className="font-normal text-ink-faint">
          ({sections.fields.length} / {MAX_SECTIONS})
        </span>
      </Button>
    </li>
  );
}

function SectionCard({
  pi,
  si,
  count,
  onMove,
  onRemove,
}: {
  pi: number;
  si: number;
  count: number;
  onMove: (from: number, to: number) => void;
  onRemove: () => void;
}) {
  const { control, getValues, setValue, clearErrors } = useFormContext<RoadmapForm>();
  const base = `phases.${pi}.sections.${si}` as const;
  const blocks = useFieldArray({ control, name: `${base}.blocks` });
  const { errors } = useFormState({
    control,
    name: [`${base}.aliases`, `${base}.isDemoTarget`, `${base}.blocks`],
  });
  const isDemo = useWatch({ control, name: `${base}.isDemoTarget` });
  const title = useWatch({ control, name: `${base}.title` });
  const [adding, setAdding] = useState(false);
  // the anchor follows the title until someone types their own (an existing anchor is kept: old links)
  const lastTitle = useRef(getValues(`${base}.title`));
  const followTitle = (v: string) => {
    const anchor = getValues(`${base}.anchor`);
    if (!anchor || anchor === slugify(lastTitle.current, 80))
      setValue(`${base}.anchor`, slugify(v, 80), { shouldDirty: true });
    lastTitle.current = v;
  };
  const chooseDemo = () =>
    getValues('phases').forEach((p, a) =>
      p.sections.forEach((_, b) =>
        setValue(`phases.${a}.sections.${b}.isDemoTarget`, a === pi && b === si, { shouldDirty: true }),
      ),
    );
  const name = `Section ${si + 1} of phase ${pi + 1}`;
  const demoError = errorAt(errors, `${base}.isDemoTarget`);
  const aliasError =
    errorAt(errors, `${base}.aliases`) ??
    (get(errors, `${base}.aliases`) as { message?: string }[] | undefined)?.find?.((x) => x?.message)
      ?.message;
  const blocksError = errorAt(errors, `${base}.blocks`);

  return (
    <li className="space-y-4 rounded-2xl border border-line bg-canvas/40 p-4">
      <div className="flex items-start justify-between gap-2">
        <h4 className="min-w-0 pt-1.5 text-sm font-bold break-words text-ink">
          Section {si + 1}
          {title?.trim() ? `: ${title}` : ''}
        </h4>
        <MoveButtons name={name} i={si} count={count} onMove={onMove} onRemove={onRemove} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField path={`${base}.title`} label="Section title" onInput={followTitle} />
        <TextField
          path={`${base}.navLabel`}
          label="Menu label"
          hint="The short name in the page’s side menu."
        />
        <TextField
          path={`${base}.anchor`}
          label="Anchor"
          mono
          hint="The #link to this section. Made from the title; change it only on purpose (old links break)."
        />
        <Field
          label="Old anchors (optional)"
          error={aliasError ? friendlyMessage(aliasError) : undefined}
          hint="Earlier #links that should still open this section. Type, then press Enter."
        >
          {(id, d) => (
            <Controller
              control={control}
              name={`${base}.aliases`}
              render={({ field }) => (
                <TagsInput
                  id={id}
                  value={field.value ?? []}
                  onChange={field.onChange}
                  max={10}
                  placeholder="old-anchor"
                  describedBy={d}
                  invalid={!!aliasError}
                />
              )}
            />
          )}
        </Field>
        <div className="sm:col-span-2">
          <TextField path={`${base}.intro`} label="Intro (optional)" rows={2} />
        </div>
        <div className="sm:col-span-2">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-ink">
            <input
              type="radio"
              name="cs-demo-target"
              className="size-4 accent-accent"
              checked={!!isDemo}
              onChange={chooseDemo}
            />
            Interactive demo এখানে
          </label>
          {demoError && (
            <p role="alert" className="text-xs font-medium text-danger">
              {friendlyMessage(demoError)}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-sm font-semibold text-ink">
          Blocks{' '}
          <span className="font-normal text-ink-faint">
            ({blocks.fields.length} / {MAX_BLOCKS})
          </span>
        </p>
        {blocks.fields.length === 0 && (
          <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-ink-soft">
            No blocks yet. Press “+ Add block”.
          </p>
        )}
        <ol className="space-y-3">
          {blocks.fields.map((b, bi) => (
            <BlockCard
              key={b.id}
              path={`${base}.blocks.${bi}`}
              type={(b as unknown as BlockForm).type}
              bi={bi}
              count={blocks.fields.length}
              onMove={(a, c) => {
                blocks.move(a, c);
                clearErrors();
              }}
              onRemove={() => {
                blocks.remove(bi);
                clearErrors();
              }}
            />
          ))}
        </ol>
        {blocksError && (
          <p role="alert" className="text-xs font-medium text-danger">
            {friendlyMessage(blocksError)}
          </p>
        )}
        {adding ? (
          <fieldset className="space-y-2 rounded-2xl border border-line bg-surface p-3">
            <legend className="px-1 text-sm font-semibold text-ink">Which block?</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {BLOCK_TYPES.map((t: BlockType) => (
                <button
                  key={t}
                  type="button"
                  aria-label={`Add ${TYPE_LABEL[t]} block: ${TYPE_HINT[t]}`}
                  onClick={() => {
                    blocks.append(newBlock(t));
                    setAdding(false);
                  }}
                  className="rounded-xl border border-line bg-surface p-3 text-left transition-colors hover:border-accent hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
                >
                  <span className="block text-sm font-bold text-ink">{TYPE_LABEL[t]}</span>
                  <span className="block text-xs text-ink-soft">{TYPE_HINT[t]}</span>
                </button>
              ))}
            </div>
            <Button onClick={() => setAdding(false)}>Cancel</Button>
          </fieldset>
        ) : (
          <Button
            variant="subtle"
            className="px-3"
            disabled={blocks.fields.length >= MAX_BLOCKS}
            onClick={() => setAdding(true)}
          >
            + Add block
          </Button>
        )}
      </div>
    </li>
  );
}

function BlockCard({
  path,
  type,
  bi,
  count,
  onMove,
  onRemove,
}: {
  path: string;
  type: BlockType;
  bi: number;
  count: number;
  onMove: (from: number, to: number) => void;
  onRemove: () => void;
}) {
  const { control, getValues } = useFormContext();
  const { errors } = useFormState({ control, name: path });
  const bad = hasErrorUnder(errors, path);
  const own = errorAt(errors, path);
  // a block added just now (no field filled yet) starts open; saved ones start closed
  const [open, setOpen] = useState(() => isEmpty(getValues(path) as BlockForm));
  const shown = open || bad;
  const n = bi + 1;
  const name = `Block ${n} (${TYPE_LABEL[type]})`;
  const id = `${path.replaceAll('.', '-')}-body`;
  return (
    <li
      className={`space-y-3 rounded-2xl border bg-surface p-3 sm:p-4 ${bad ? 'border-danger/60' : 'border-line'}`}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-expanded={shown}
          aria-controls={id}
          onClick={() => setOpen(!shown)}
          className="flex min-w-0 items-center gap-2 rounded-lg text-left text-sm font-bold text-ink focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          <span aria-hidden className="text-ink-faint">
            {shown ? '▾' : '▸'}
          </span>
          <span className="text-ink-faint tabular-nums">{n}.</span>
          <span className="break-words">{TYPE_LABEL[type]}</span>
        </button>
        <MoveButtons name={name} i={bi} count={count} onMove={onMove} onRemove={onRemove} />
      </div>
      {own && (
        <p role="alert" className="text-xs font-medium text-danger">
          {friendlyMessage(own)}
        </p>
      )}
      {shown && (
        <div id={id} className="space-y-4">
          <p className="text-xs text-ink-faint">{TYPE_HINT[type]}</p>
          {NO_FIELDS_NOTE[type] ? (
            <p className="rounded-xl border border-line bg-canvas/60 p-3 text-sm text-ink-soft">
              {NO_FIELDS_NOTE[type]}
            </p>
          ) : (
            <FieldsEditor fields={BLOCK_FIELDS[type]} base={path} />
          )}
          {type === 'table' && <TableGrid path={path} n={n} />}
          {type === 'architecture' && <ArchitectureFlow path={path} n={n} />}
          {type === 'distribution' && <DistributionPreview path={path} />}
        </div>
      )}
    </li>
  );
}

/** Nothing typed yet (a new block) */
function isEmpty(b: BlockForm | undefined) {
  if (!b) return true;
  const filled = (v: unknown): boolean =>
    Array.isArray(v)
      ? v.some(filled)
      : v !== null && typeof v === 'object'
        ? Object.values(v).some(filled)
        : typeof v === 'string' && v.trim() !== '';
  const { type: _type, ...rest } = b;
  return !filled(rest);
}
