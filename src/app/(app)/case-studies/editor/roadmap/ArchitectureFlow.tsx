'use client';

import { get, useFieldArray, useFormContext, useFormState, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui';
import { friendlyMessage } from '@/schemas/service';
import { FieldsEditor } from '../../../services/editor/FieldsEditor';
import { BRANCH_FIELDS, NODE_FIELDS, newFlowItem, type FlowItemForm } from './blocks';

const MAX_LAYERS = 30;

/**
 * The architecture block's flow, top to bottom: a layer is one box, or 1 to 4 boxes side by side
 * (parallel paths). Each has ↑ ↓ ✕.
 */
export function ArchitectureFlow({ path, n }: { path: string; n: number }) {
  const { control } = useFormContext();
  const flow = useFieldArray({ control, name: `${path}.flow` });
  const { errors } = useFormState({ control, name: `${path}.flow` });
  const listError = (get(errors, `${path}.flow`) as { message?: string } | undefined)?.message;
  return (
    <fieldset className="space-y-3">
      <legend className="mb-1 text-sm font-semibold text-ink">
        Flow, top to bottom{' '}
        <span className="font-normal text-ink-faint">
          ({flow.fields.length} / {MAX_LAYERS})
        </span>
      </legend>
      {flow.fields.length === 0 && (
        <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-ink-soft">
          No layers yet. Add a layer (one box) or parallel paths (boxes side by side).
        </p>
      )}
      <ol className="space-y-3">
        {flow.fields.map((row, i) => {
          const kind = (row as unknown as FlowItemForm).kind;
          const label = `${kind === 'node' ? 'Layer' : 'Parallel paths'} ${i + 1}`;
          return (
            <li key={row.id} className="space-y-3 rounded-2xl border border-line bg-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-ink">
                  <span aria-hidden className="mr-1 text-ink-faint">
                    {kind === 'node' ? '▭' : '⫴'}
                  </span>
                  {label}
                </p>
                <div className="flex gap-1">
                  <Button
                    variant="subtle"
                    className="size-9 px-0"
                    aria-label={`Move ${label} up (block ${n})`}
                    disabled={i === 0}
                    onClick={() => flow.move(i, i - 1)}
                  >
                    ↑
                  </Button>
                  <Button
                    variant="subtle"
                    className="size-9 px-0"
                    aria-label={`Move ${label} down (block ${n})`}
                    disabled={i === flow.fields.length - 1}
                    onClick={() => flow.move(i, i + 1)}
                  >
                    ↓
                  </Button>
                  <Button
                    variant="subtle"
                    className="size-9 px-0"
                    aria-label={`Remove ${label} (block ${n})`}
                    onClick={() => flow.remove(i)}
                  >
                    ✕
                  </Button>
                </div>
              </div>
              <FieldsEditor
                fields={kind === 'node' ? NODE_FIELDS : BRANCH_FIELDS}
                base={`${path}.flow.${i}`}
              />
            </li>
          );
        })}
      </ol>
      {listError && (
        <p role="alert" className="text-xs font-medium text-danger">
          {friendlyMessage(listError)}
        </p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="subtle"
          className="px-3"
          disabled={flow.fields.length >= MAX_LAYERS}
          onClick={() => flow.append(newFlowItem('node'))}
        >
          + Add layer
        </Button>
        <Button
          variant="subtle"
          className="px-3"
          disabled={flow.fields.length >= MAX_LAYERS}
          onClick={() => flow.append(newFlowItem('branches'))}
        >
          + Add parallel paths (1–4)
        </Button>
      </div>
    </fieldset>
  );
}

const SHADES = ['bg-accent', 'bg-accent/70', 'bg-accent/45', 'bg-accent/25'];

/** The distribution block: the bar as the website draws it, from the values typed below */
export function DistributionPreview({ path }: { path: string }) {
  const { control } = useFormContext();
  const segments =
    (useWatch({ control, name: `${path}.segments` }) as { value: string; label: string }[]) ?? [];
  const parts = segments.map((s) => ({ label: s.label, value: Number(s.value) })).filter((s) => s.value > 0);
  const total = parts.reduce((a, s) => a + s.value, 0);
  if (!total)
    return (
      <p className="rounded-2xl border border-dashed border-line p-3 text-sm text-ink-soft">
        Preview: type a value above 0 in a segment.
      </p>
    );
  return (
    <div className="space-y-2" aria-label="Preview of the bar">
      <div className="flex h-6 w-full overflow-hidden rounded-lg border border-line">
        {parts.map((s, i) => (
          <span key={i} className={SHADES[i]} style={{ width: `${(s.value / total) * 100}%` }} />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
        {parts.map((s, i) => (
          <li key={i} className="inline-flex min-w-0 items-center gap-1.5">
            <span aria-hidden className={`size-2.5 shrink-0 rounded-sm ${SHADES[i]}`} />
            <span className="break-words">
              {s.label || 'No label'}: {Math.round((s.value / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
