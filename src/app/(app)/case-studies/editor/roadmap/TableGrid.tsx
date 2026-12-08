'use client';

import type { CSSProperties } from 'react';
import { get, useFormContext, useFormState, useWatch } from 'react-hook-form';
import { Button, inputClass } from '@/components/ui';
import { friendlyMessage } from '@/schemas/service';
import { MAX_CELLS, type TableForm } from './blocks';

const MAX_ROWS = 30;

function Err({ m }: { m?: string }) {
  return m ? (
    <p role="alert" className="text-xs font-medium text-danger">
      {friendlyMessage(m)}
    </p>
  ) : null;
}

/**
 * The table block: named columns (each can show as badges) and rows of cells, one per column.
 * Columns and rows are added and removed together, so every row always has one cell per column.
 * On a phone each row stacks its cells, so nothing scrolls sideways.
 */
export function TableGrid({ path, n }: { path: string; n: number }) {
  const { control, setValue } = useFormContext();
  const { errors } = useFormState({ control, name: path });
  const columns = (useWatch({ control, name: `${path}.columns` }) as string[]) ?? [];
  const rows = (useWatch({ control, name: `${path}.rows` }) as string[][]) ?? [];
  const badges = (useWatch({ control, name: `${path}.badges` }) as boolean[]) ?? [];
  const err = (p: string) => (get(errors, `${path}.${p}`) as { message?: string } | undefined)?.message;

  const set = (patch: Partial<TableForm>) => {
    for (const [k, v] of Object.entries(patch))
      setValue(`${path}.${k}`, v, { shouldDirty: true, shouldValidate: false });
  };
  const grid = { '--cols': `repeat(${columns.length}, minmax(0, 1fr))` } as CSSProperties;

  const addColumn = () =>
    set({ columns: [...columns, ''], badges: [...badges, false], rows: rows.map((r) => [...r, '']) });
  const removeColumn = (c: number) =>
    set({
      columns: columns.filter((_, i) => i !== c),
      badges: badges.filter((_, i) => i !== c),
      rows: rows.map((r) => r.filter((_, i) => i !== c)),
    });

  return (
    <div className="space-y-4">
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-semibold text-ink">
          Columns{' '}
          <span className="font-normal text-ink-faint">
            ({columns.length} / {MAX_CELLS})
          </span>
        </legend>
        <ol className="grid gap-2 sm:[grid-template-columns:var(--cols)]" style={grid}>
          {columns.map((col, c) => (
            <li
              key={c}
              className="min-w-0 space-y-1.5 rounded-xl border border-accent/40 bg-accent-soft/40 p-2"
            >
              <input
                aria-label={`Column ${c + 1} name (block ${n})`}
                placeholder={`Column ${c + 1}`}
                autoComplete="off"
                value={col}
                aria-invalid={!!err(`columns.${c}`) || undefined}
                onChange={(e) => set({ columns: columns.map((x, i) => (i === c ? e.target.value : x)) })}
                className={`${inputClass} font-semibold`}
              />
              <Err m={err(`columns.${c}`) ?? err(`badgeColumns.${c}`)} />
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs text-ink-soft">
                  <input
                    type="checkbox"
                    className="size-4 accent-accent"
                    checked={!!badges[c]}
                    onChange={(e) =>
                      set({ badges: columns.map((_, i) => (i === c ? e.target.checked : !!badges[i])) })
                    }
                  />
                  Badges
                </label>
                <Button
                  variant="subtle"
                  className="size-8 px-0"
                  aria-label={`Remove column ${c + 1} (block ${n})`}
                  title="Remove this column"
                  disabled={columns.length <= 2}
                  onClick={() => removeColumn(c)}
                >
                  ✕
                </Button>
              </div>
            </li>
          ))}
        </ol>
        <Err m={err('columns')} />
        <p className="text-xs text-ink-faint">
          Badges: the cells of that column show as small coloured labels (e.g. High, Done).
        </p>
        <Button variant="subtle" className="px-3" disabled={columns.length >= MAX_CELLS} onClick={addColumn}>
          + Add column
        </Button>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-semibold text-ink">
          Rows{' '}
          <span className="font-normal text-ink-faint">
            ({rows.length} / {MAX_ROWS})
          </span>
        </legend>
        <ol className="space-y-2">
          {rows.map((cells, r) => (
            <li key={r} className="space-y-2 rounded-xl border border-line bg-surface p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold tracking-wide text-ink-soft uppercase">Row {r + 1}</p>
                <div className="flex gap-1">
                  <Button
                    variant="subtle"
                    className="size-8 px-0"
                    aria-label={`Move row ${r + 1} up (block ${n})`}
                    disabled={r === 0}
                    onClick={() =>
                      set({ rows: rows.map((x, i) => (i === r - 1 ? rows[r]! : i === r ? rows[r - 1]! : x)) })
                    }
                  >
                    ↑
                  </Button>
                  <Button
                    variant="subtle"
                    className="size-8 px-0"
                    aria-label={`Move row ${r + 1} down (block ${n})`}
                    disabled={r === rows.length - 1}
                    onClick={() =>
                      set({ rows: rows.map((x, i) => (i === r + 1 ? rows[r]! : i === r ? rows[r + 1]! : x)) })
                    }
                  >
                    ↓
                  </Button>
                  <Button
                    variant="subtle"
                    className="size-8 px-0"
                    aria-label={`Remove row ${r + 1} (block ${n})`}
                    onClick={() => set({ rows: rows.filter((_, i) => i !== r) })}
                  >
                    ✕
                  </Button>
                </div>
              </div>
              <div className="grid gap-2 sm:[grid-template-columns:var(--cols)]" style={grid}>
                {cells.map((cell, c) => (
                  <div key={c} className="min-w-0 space-y-1">
                    <input
                      aria-label={`Row ${r + 1}, ${columns[c] || `column ${c + 1}`} (block ${n})`}
                      placeholder={columns[c] || `Column ${c + 1}`}
                      autoComplete="off"
                      value={cell}
                      aria-invalid={!!err(`rows.${r}.${c}`) || undefined}
                      onChange={(e) =>
                        set({
                          rows: rows.map((row, i) =>
                            i === r ? row.map((x, j) => (j === c ? e.target.value : x)) : row,
                          ),
                        })
                      }
                      className={inputClass}
                    />
                    <Err m={err(`rows.${r}.${c}`)} />
                  </div>
                ))}
              </div>
              {/* "Every row needs 3 cells" sits on the row itself */}
              <Err m={err(`rows.${r}`)} />
            </li>
          ))}
        </ol>
        <Err m={err('rows')} />
        <Button
          variant="subtle"
          className="px-3"
          disabled={rows.length >= MAX_ROWS}
          onClick={() => set({ rows: [...rows, columns.map(() => '')] })}
        >
          + Add row
        </Button>
      </fieldset>
    </div>
  );
}
