'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { FormCard } from '@/components/FormPage';
import { InlineTextField } from '@/components/InlineTextField';
import { Button, Field, inputClass, Switch } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { CLOUDINARY_IMAGE_RE } from '@/schemas/insight';
import { friendlyMessage } from '@/schemas/service';
import { move } from '../../mappings/order';
import { BLOCK_TYPES, CODE_LANGUAGES, type ApiBlock, type BlockType, type InsightEditor } from '../types';

const MAX_BLOCKS = 200;
const MAX_ITEMS = 20;
const COLS = { min: 2, max: 6 };
const MAX_ROWS = 30;

const TYPE_LABEL: Record<BlockType, string> = {
  heading: 'Heading',
  paragraph: 'Paragraph',
  list: 'List',
  callout: 'Callout',
  quote: 'Quote',
  image: 'Image',
  table: 'Table',
  code: 'Code',
};
const TYPE_HINT: Record<BlockType, string> = {
  heading: 'A section title (H2) or a sub-title (H3). H2s make the table of contents.',
  paragraph: 'Running text.',
  list: 'Bullet points or numbered steps.',
  callout: 'A highlighted box: a tip or a definition.',
  quote: 'A quote, with who said it.',
  image: 'A Cloudinary picture with alt text.',
  table: 'A small grid: 2 to 6 columns.',
  code: 'A code sample in a monospace box.',
};

/** One block while it is being edited: every box, only its type's are sent */
type Draft = {
  key: string;
  type: BlockType;
  level: '2' | '3';
  anchor: string;
  title: string;
  text: string;
  cite: string;
  ordered: boolean;
  items: string[];
  imageUrl: string;
  imageAlt: string;
  caption: string;
  language: string;
  code: string;
  header: boolean;
  rows: string[][];
};

let seq = 0;
const newKey = () => `b${++seq}`;

function emptyDraft(type: BlockType): Draft {
  return {
    key: newKey(),
    type,
    level: '2',
    anchor: '',
    title: '',
    text: '',
    cite: '',
    ordered: false,
    items: type === 'list' ? [''] : [],
    imageUrl: '',
    imageAlt: '',
    caption: '',
    language: '',
    code: '',
    header: true,
    rows: [
      ['', ''],
      ['', ''],
    ],
  };
}

function fromApi(b: ApiBlock): Draft {
  return {
    ...emptyDraft(b.type),
    level: b.level === 3 ? '3' : '2',
    anchor: b.anchor ?? '',
    title: b.title ?? '',
    text: b.text ?? '',
    cite: b.cite ?? '',
    ordered: !!b.ordered,
    items: b.items,
    imageUrl: b.imageUrl ?? '',
    imageAlt: b.imageAlt ?? '',
    caption: b.caption ?? '',
    language: b.language ?? '',
    code: b.code ?? '',
    header: b.rows[0]?.isHeader ?? false,
    rows: b.type === 'table' ? b.rows.map((r) => r.cells) : emptyDraft('table').rows,
  };
}

/** The body PUT /insights/:id/blocks takes: only the block's own fields; '' = not given */
function toApi(d: Draft) {
  switch (d.type) {
    case 'heading':
      return { type: d.type, level: Number(d.level), anchor: d.anchor, text: d.text };
    case 'paragraph':
      return { type: d.type, text: d.text };
    case 'list':
      return { type: d.type, ordered: d.ordered, items: d.items };
    case 'callout':
      return { type: d.type, title: d.title, text: d.text };
    case 'quote':
      return { type: d.type, text: d.text, cite: d.cite };
    case 'image':
      return { type: d.type, imageUrl: d.imageUrl, imageAlt: d.imageAlt, caption: d.caption };
    case 'table':
      return { type: d.type, rows: d.rows.map((cells, i) => ({ isHeader: d.header && i === 0, cells })) };
    case 'code':
      return { type: d.type, language: d.language, code: d.code };
  }
}

const snapshot = (list: Draft[]) => JSON.stringify(list.map(toApi));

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

export function BodyEditor({
  article,
  onSaved,
  onDirty,
}: {
  article: InsightEditor;
  onSaved: () => Promise<unknown>;
  onDirty: (dirty: boolean) => void;
}) {
  const initial = useMemo(() => article.blocks.map(fromApi), [article.blocks]);
  const [blocks, setBlocks] = useState<Draft[]>(initial);
  // the editor remounts after a save (key = updatedAt), so `initial` is what is saved
  const saved = useMemo(() => snapshot(initial), [initial]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [adding, setAdding] = useState(false);
  const dirty = snapshot(blocks) !== saved;
  useEffect(() => onDirty(dirty), [dirty, onDirty]);
  const focusKey = useRef<string | null>(null);
  useEffect(() => {
    if (!focusKey.current) return;
    document.getElementById(`block-${focusKey.current}`)?.focus();
    focusKey.current = null;
  });

  /** A block was edited: its old messages go (the others stay until the next save) */
  const change = (i: number, patch: Partial<Draft>) => {
    setBlocks((list) => list.map((b, j) => (j === i ? { ...b, ...patch } : b)));
    setErrors((e) =>
      Object.fromEntries(
        Object.entries(e).filter(([p]) => p !== `blocks.${i}` && !p.startsWith(`blocks.${i}.`)),
      ),
    );
  };
  /** Blocks moved or removed: the numbers in the messages no longer fit, so they all go */
  const reorder = (next: Draft[]) => {
    setBlocks(next);
    setErrors({});
  };
  const add = (type: BlockType) => {
    const d = emptyDraft(type);
    focusKey.current = d.key;
    setBlocks((list) => [...list, d]);
    setAdding(false);
  };
  /** Errors of one block: "blocks.3.text" → errorAt(3, 'text') */
  const errorAt = (i: number, path: string) => {
    const hit = Object.entries(errors).find(
      ([p]) => p === `blocks.${i}.${path}` || p.startsWith(`blocks.${i}.${path}.`),
    );
    return hit ? friendlyMessage(hit[1]) : undefined;
  };

  const save = useMutation({
    mutationFn: () => api.put(`/insights/${article.id}/blocks`, { blocks: blocks.map(toApi) }),
    onSuccess: async () => {
      setErrors({});
      await onSaved();
      toast({ tone: 'green', message: 'Body was saved' });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'VALIDATION_ERROR' && err.details.length) {
        setErrors(Object.fromEntries(err.details.map((d) => [d.path, d.message])));
        toast({
          tone: 'red',
          title: 'Not saved',
          message: 'Some blocks need a fix. They are marked in red.',
        });
        return;
      }
      showApiError(err);
    },
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      className="space-y-6"
    >
      <FormCard
        title="Body"
        text="Block by block, top to bottom. Use the B, I, S, </> and Link buttons above the text boxes ('How to format' lists the marks). Saved as a whole."
      >
        {blocks.length === 0 && (
          <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-ink-soft">
            No blocks yet. An article needs at least one block before it can go live. Press “+ Add block”.
          </p>
        )}
        <ol className="space-y-4">
          {blocks.map((b, i) => {
            const name = `Block ${i + 1} (${TYPE_LABEL[b.type]})`;
            const blockError =
              errors[`blocks.${i}`] ?? (b.type === 'table' ? errors[`blocks.${i}.rows`] : undefined);
            return (
              <li
                key={b.key}
                id={`block-${b.key}`}
                tabIndex={-1}
                className={`space-y-3 rounded-2xl border bg-canvas/40 p-4 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
                  Object.keys(errors).some((p) => p === `blocks.${i}` || p.startsWith(`blocks.${i}.`))
                    ? 'border-danger/60'
                    : 'border-line'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 text-sm font-bold text-ink">
                    <span className="text-ink-faint tabular-nums">{i + 1}.</span> {TYPE_LABEL[b.type]}
                  </p>
                  <div className="flex shrink-0 gap-1">
                    <IconButton
                      label={`Move ${name} up`}
                      disabled={i === 0}
                      onClick={() => reorder(move(blocks, i, i - 1))}
                    >
                      ↑
                    </IconButton>
                    <IconButton
                      label={`Move ${name} down`}
                      disabled={i === blocks.length - 1}
                      onClick={() => reorder(move(blocks, i, i + 1))}
                    >
                      ↓
                    </IconButton>
                    <IconButton
                      label={`Remove ${name}`}
                      onClick={() => reorder(blocks.filter((_, j) => j !== i))}
                    >
                      ✕
                    </IconButton>
                  </div>
                </div>
                <BlockFields b={b} i={i} change={(p) => change(i, p)} errorAt={(p) => errorAt(i, p)} />
                {blockError && (
                  <p role="alert" className="text-xs font-medium text-danger">
                    {friendlyMessage(blockError)}
                  </p>
                )}
              </li>
            );
          })}
        </ol>

        {adding ? (
          <fieldset className="space-y-2 rounded-2xl border border-line p-3">
            <legend className="px-1 text-sm font-semibold text-ink">Which block?</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {BLOCK_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-label={`Add ${TYPE_LABEL[t]} block: ${TYPE_HINT[t]}`}
                  onClick={() => add(t)}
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
            disabled={blocks.length >= MAX_BLOCKS}
            onClick={() => setAdding(true)}
          >
            + Add block
          </Button>
        )}
      </FormCard>

      <div className="sticky bottom-0 z-10 -mx-1 flex flex-col-reverse gap-2 rounded-2xl border border-line bg-surface/90 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <p className="hidden text-sm text-ink-soft sm:block">
          {dirty ? 'You have unsaved changes in this tab.' : 'No changes in this tab.'} {blocks.length} /{' '}
          {MAX_BLOCKS} blocks.
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button
            disabled={!dirty || save.isPending}
            onClick={() => {
              setBlocks(initial);
              setErrors({});
            }}
          >
            Undo changes
          </Button>
          <Button type="submit" variant="primary" loading={save.isPending} disabled={!dirty}>
            Save body
          </Button>
        </div>
      </div>
    </form>
  );
}

/** A plain one-line box with its label */
function TextBox({
  label,
  value,
  onChange,
  error,
  hint,
  mono,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  hint?: ReactNode;
  mono?: boolean;
  placeholder?: string;
}) {
  return (
    <Field label={label} error={error} hint={hint}>
      {(id, d) => (
        <input
          id={id}
          autoComplete="off"
          spellCheck={mono ? false : undefined}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error || undefined}
          aria-describedby={d}
          className={`${inputClass} ${mono ? 'font-mono' : ''}`}
        />
      )}
    </Field>
  );
}

function BlockFields({
  b,
  i,
  change,
  errorAt,
}: {
  b: Draft;
  i: number;
  change: (p: Partial<Draft>) => void;
  errorAt: (path: string) => string | undefined;
}) {
  const n = i + 1;
  switch (b.type) {
    case 'heading':
      return (
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
          <TextBox
            label={`Heading text (block ${n})`}
            value={b.text}
            onChange={(text) => change({ text })}
            error={errorAt('text')}
          />
          <Field label="Size" error={errorAt('level')}>
            {(id) => (
              <select
                id={id}
                className={inputClass}
                value={b.level}
                onChange={(e) => change({ level: e.target.value as '2' | '3' })}
              >
                <option value="2">H2: section</option>
                <option value="3">H3: sub-title</option>
              </select>
            )}
          </Field>
          <div className="sm:col-span-2">
            <TextBox
              label="Anchor (optional)"
              mono
              placeholder="what-is-an-ai-agent"
              value={b.anchor}
              onChange={(anchor) => change({ anchor })}
              error={errorAt('anchor')}
              hint="For links like #what-is-an-ai-agent. Empty: made from the text."
            />
          </div>
        </div>
      );
    case 'paragraph':
      return (
        <InlineTextField
          label={`Text (block ${n})`}
          rows={4}
          value={b.text}
          onChange={(text) => change({ text })}
          error={errorAt('text')}
        />
      );
    case 'callout':
      return (
        <div className="space-y-3">
          <TextBox
            label="Title (optional)"
            placeholder="A quick test"
            value={b.title}
            onChange={(title) => change({ title })}
            error={errorAt('title')}
          />
          <InlineTextField
            label={`Callout text (block ${n})`}
            value={b.text}
            onChange={(text) => change({ text })}
            error={errorAt('text')}
          />
        </div>
      );
    case 'quote':
      return (
        <div className="space-y-3">
          <Field label={`Quote (block ${n})`} error={errorAt('text')}>
            {(id, d) => (
              <textarea
                id={id}
                rows={3}
                value={b.text}
                onChange={(e) => change({ text: e.target.value })}
                aria-invalid={!!errorAt('text') || undefined}
                aria-describedby={d}
                className={`${inputClass} resize-y`}
              />
            )}
          </Field>
          <TextBox
            label="Who said it (optional)"
            value={b.cite}
            onChange={(cite) => change({ cite })}
            error={errorAt('cite')}
          />
        </div>
      );
    case 'image':
      return (
        <div className="space-y-3">
          <TextBox
            label={`Picture link (block ${n})`}
            mono
            placeholder="https://res.cloudinary.com/…/picture.webp"
            value={b.imageUrl}
            onChange={(imageUrl) => change({ imageUrl })}
            error={errorAt('imageUrl')}
            hint="A Cloudinary picture: .webp, .png, .jpg or .svg."
          />
          {CLOUDINARY_IMAGE_RE.test(b.imageUrl.trim()) && (
            // eslint-disable-next-line @next/next/no-img-element -- a preview of any Cloudinary link
            <img
              src={b.imageUrl.trim()}
              alt={b.imageAlt}
              className="max-h-72 w-full rounded-xl border border-line object-contain"
            />
          )}
          <TextBox
            label="Alt text"
            value={b.imageAlt}
            onChange={(imageAlt) => change({ imageAlt })}
            error={errorAt('imageAlt')}
            hint="What the picture shows. Needed before the article can go live."
          />
          <TextBox
            label="Caption (optional)"
            value={b.caption}
            onChange={(caption) => change({ caption })}
            error={errorAt('caption')}
          />
        </div>
      );
    case 'code':
      return (
        <div className="space-y-3">
          <Field label="Language (optional)" error={errorAt('language')}>
            {(id) => (
              <select
                id={id}
                className={`${inputClass} sm:w-56`}
                value={b.language}
                onChange={(e) => change({ language: e.target.value })}
              >
                <option value="">— None —</option>
                {CODE_LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label={`Code (block ${n})`} error={errorAt('code')}>
            {(id, d) => (
              <textarea
                id={id}
                rows={6}
                spellCheck={false}
                value={b.code}
                onChange={(e) => change({ code: e.target.value })}
                aria-invalid={!!errorAt('code') || undefined}
                aria-describedby={d}
                className={`${inputClass} resize-y font-mono text-sm whitespace-pre`}
              />
            )}
          </Field>
        </div>
      );
    case 'list':
      return <ListFields b={b} n={n} change={change} errorAt={errorAt} />;
    case 'table':
      return <TableFields b={b} n={n} change={change} errorAt={errorAt} />;
  }
}

function ListFields({
  b,
  n,
  change,
  errorAt,
}: {
  b: Draft;
  n: number;
  change: (p: Partial<Draft>) => void;
  errorAt: (path: string) => string | undefined;
}) {
  const set = (items: string[]) => change({ items });
  return (
    <div className="space-y-3">
      <Switch
        label="Numbered (1, 2, 3 …)"
        checked={b.ordered}
        onChange={(e) => change({ ordered: e.target.checked })}
      />
      <ol className="space-y-3">
        {b.items.map((item, j) => (
          <li key={j} className="flex items-start gap-2">
            <span className="w-6 shrink-0 pt-11 text-right text-sm text-ink-faint tabular-nums">
              {b.ordered ? `${j + 1}.` : '•'}
            </span>
            <div className="min-w-0 flex-1">
              <InlineTextField
                label={`Item ${j + 1} (block ${n})`}
                rows={2}
                value={item}
                onChange={(v) => set(b.items.map((x, k) => (k === j ? v : x)))}
                error={errorAt(`items.${j}`)}
              />
            </div>
            <span className="flex shrink-0 flex-col gap-1 pt-9">
              <IconButton
                label={`Move item ${j + 1} up`}
                disabled={j === 0}
                onClick={() => set(move(b.items, j, j - 1))}
              >
                ↑
              </IconButton>
              <IconButton
                label={`Move item ${j + 1} down`}
                disabled={j === b.items.length - 1}
                onClick={() => set(move(b.items, j, j + 1))}
              >
                ↓
              </IconButton>
              <IconButton
                label={`Remove item ${j + 1}`}
                onClick={() => set(b.items.filter((_, k) => k !== j))}
              >
                ✕
              </IconButton>
            </span>
          </li>
        ))}
      </ol>
      {errorAt('items') && !b.items.length && (
        <p role="alert" className="text-xs font-medium text-danger">
          {errorAt('items')}
        </p>
      )}
      <Button
        variant="subtle"
        className="px-3"
        disabled={b.items.length >= MAX_ITEMS}
        onClick={() => set([...b.items, ''])}
      >
        + Add item{' '}
        <span className="font-normal text-ink-faint">
          ({b.items.length} / {MAX_ITEMS})
        </span>
      </Button>
    </div>
  );
}

/** A small grid: rows of cells. On a phone each row stacks its cells, so nothing scrolls sideways. */
function TableFields({
  b,
  n,
  change,
  errorAt,
}: {
  b: Draft;
  n: number;
  change: (p: Partial<Draft>) => void;
  errorAt: (path: string) => string | undefined;
}) {
  const cols = b.rows[0]?.length ?? COLS.min;
  const setRows = (rows: string[][]) => change({ rows });
  const grid = { '--cols': `repeat(${cols}, minmax(0, 1fr))` } as CSSProperties;
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <Switch
          label="First row is the header"
          checked={b.header}
          onChange={(e) => change({ header: e.target.checked })}
        />
        <span className="flex flex-wrap items-center gap-1 text-sm text-ink-soft">
          {cols} columns
          <Button
            variant="subtle"
            className="px-3"
            aria-label={`Add a column (block ${n})`}
            disabled={cols >= COLS.max}
            onClick={() => setRows(b.rows.map((r) => [...r, '']))}
          >
            + Column
          </Button>
          <Button
            variant="subtle"
            className="px-3"
            aria-label={`Remove the last column (block ${n})`}
            disabled={cols <= COLS.min}
            onClick={() => setRows(b.rows.map((r) => r.slice(0, -1)))}
          >
            − Column
          </Button>
        </span>
      </div>
      <ol className="space-y-3">
        {b.rows.map((cells, r) => {
          const head = b.header && r === 0;
          return (
            <li
              key={r}
              className={`space-y-2 rounded-xl border p-3 ${head ? 'border-accent/40 bg-accent-soft/40' : 'border-line bg-surface'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold tracking-wide text-ink-soft uppercase">
                  {head ? 'Header row' : `Row ${r + 1}`}
                </p>
                <IconButton
                  label={`Remove row ${r + 1} (block ${n})`}
                  disabled={b.rows.length <= 1}
                  onClick={() => setRows(b.rows.filter((_, k) => k !== r))}
                >
                  ✕
                </IconButton>
              </div>
              <div className="grid gap-2 sm:[grid-template-columns:var(--cols)]" style={grid}>
                {cells.map((cell, c) => (
                  <InlineTextField
                    key={c}
                    label={`Row ${r + 1}, column ${c + 1}`}
                    rows={1}
                    value={cell}
                    onChange={(v) =>
                      setRows(b.rows.map((row, k) => (k === r ? row.map((x, m) => (m === c ? v : x)) : row)))
                    }
                    error={errorAt(`rows.${r}.cells.${c}`)}
                  />
                ))}
              </div>
              {errorAt(`rows.${r}.cells`) && !errorAt(`rows.${r}.cells.0`) && (
                <p role="alert" className="text-xs font-medium text-danger">
                  {errorAt(`rows.${r}.cells`)}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <Button
        variant="subtle"
        className="px-3"
        disabled={b.rows.length >= MAX_ROWS}
        onClick={() => setRows([...b.rows, Array.from({ length: cols }, () => '')])}
      >
        + Add row{' '}
        <span className="font-normal text-ink-faint">
          ({b.rows.length} / {MAX_ROWS})
        </span>
      </Button>
    </div>
  );
}
