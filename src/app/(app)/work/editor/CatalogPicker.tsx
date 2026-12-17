'use client';

import Link from 'next/link';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { LucideIconPreview } from '@/components/LucideIconField';
import { Button, inputClass, Spinner } from '@/components/ui';
import type { Picked } from '../types';

/** A small logo, or the first letter when there is none */
export function LogoBox({ item }: { item: Picked }) {
  if (item.icon !== undefined) return <LucideIconPreview name={item.icon} size="sm" />;
  return item.logoSrc ? (
    // eslint-disable-next-line @next/next/no-img-element -- a remote logo of any size
    <img
      src={item.logoSrc}
      alt=""
      className="size-9 shrink-0 rounded-xl border border-line bg-white object-contain p-1"
    />
  ) : (
    <span
      aria-hidden
      className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-accent/10 font-bold text-accent"
    >
      {item.name.slice(0, 1).toUpperCase()}
    </span>
  );
}

const MATCHES = 8;

/**
 * Pick entries from a list (the catalog, or other projects), in order: ↑ ↓ to move, × to remove.
 * Type to search; Enter picks the first match. With onCreate, a name that is not in the list can be
 * added to the catalog from here. The search results float over the form (they never push it down).
 */
export function CatalogPicker({
  title,
  text,
  value,
  options,
  onChange,
  onCreate,
  max,
  error,
  loading,
  catalogHref,
  noun,
  known,
  describe,
  renderDetails,
  bare,
}: {
  title: string;
  text: string;
  value: Picked[];
  options: Picked[];
  onChange: (next: Picked[]) => void;
  onCreate?: (name: string) => Promise<Picked>;
  max: number;
  error?: string;
  loading?: boolean;
  catalogHref?: string;
  /** "technology" */
  noun: string;
  /** every name already in the catalog, picked here or elsewhere: no "Add" for those */
  known?: string[];
  /** a line under each name, e.g. a plugin's stage and what it does */
  describe?: (id: string) => string | undefined;
  /** fields under each picked one (its own text on this project) */
  renderDetails?: (item: Picked, index: number) => ReactNode;
  /** inside another box: no box of its own */
  bare?: boolean;
}) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const listId = useId();
  const errorId = useId();

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const term = q.trim().toLowerCase();
  const free = options.filter((o) => !value.some((v) => v.id === o.id));
  const matches = free
    .filter((o) => !term || o.name.toLowerCase().includes(term) || o.slug.includes(term))
    .slice(0, MATCHES);
  const exact = (known ?? options.map((o) => o.name)).some((n) => n.toLowerCase() === term);
  const full = value.length >= max;
  const aNoun = `${/^[aeiou]/.test(noun) ? 'an' : 'a'} ${noun}`;

  const pick = (item: Picked) => {
    if (full) return;
    onChange([...value, item]);
    setQ('');
    // closed, so it never covers the save bar; typing opens it again
    setOpen(false);
  };
  const create = async () => {
    if (!onCreate || !q.trim() || creating) return;
    setCreating(true);
    try {
      pick(await onCreate(q.trim()));
    } finally {
      setCreating(false);
    }
  };
  const move = (i: number, by: number) => {
    const next = [...value];
    const [item] = next.splice(i, 1);
    next.splice(i + by, 0, item!);
    onChange(next);
  };

  return (
    <section className={bare ? undefined : 'rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6'}>
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          <p className="text-sm text-ink-soft">{text}</p>
        </div>
        {catalogHref && (
          <Link href={catalogHref} className="shrink-0 text-sm font-medium text-accent hover:underline">
            Edit the list
          </Link>
        )}
      </div>

      {value.length ? (
        <ol className="mb-4 divide-y divide-line rounded-2xl border border-line">
          {value.map((item, i) => (
            // with fields under each one, the fields follow the place in the list (the form keeps them by index)
            <li key={renderDetails ? i : item.id} className="p-2.5">
              <div className="flex items-center gap-2 sm:gap-3">
                <span className="hidden w-5 text-right sm:inline text-xs text-ink-faint">{i + 1}</span>
                <LogoBox item={item} />
                <span className="min-w-0 flex-1 break-words">
                  <span className="block font-medium text-ink">{item.name}</span>
                  {describe?.(item.id) && (
                    <span className="block text-xs text-ink-faint">{describe(item.id)}</span>
                  )}
                </span>
                <span className="flex shrink-0 gap-1">
                  <Button
                    className="px-3"
                    aria-label={`Move ${item.name} up`}
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                  >
                    ↑
                  </Button>
                  <Button
                    className="px-3"
                    aria-label={`Move ${item.name} down`}
                    disabled={i === value.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    ↓
                  </Button>
                  <Button
                    className="px-3"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => onChange(value.filter((x) => x.id !== item.id))}
                  >
                    ×
                  </Button>
                </span>
              </div>
              {renderDetails && (
                <div className="mt-3 border-t border-line pt-3 sm:pl-8">{renderDetails(item, i)}</div>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="mb-4 rounded-2xl border border-dashed border-line p-4 text-sm text-ink-faint">
          None yet. Search below to add one.
        </p>
      )}

      <div ref={box} className="relative">
        <input
          type="search"
          role="combobox"
          aria-label={`Add ${aNoun}`}
          aria-expanded={open}
          aria-controls={listId}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          className={inputClass}
          placeholder={full ? `The most is ${max}` : `Search to add ${aNoun}…`}
          disabled={full}
          value={q}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              // the browser would clear the search, which opens the list again
              e.preventDefault();
              setOpen(false);
            }
            if (e.key !== 'Enter') return;
            e.preventDefault();
            if (matches[0]) pick(matches[0]);
            else if (onCreate && term) void create();
          }}
        />
        {open && !full && (
          <ul
            id={listId}
            role="listbox"
            className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-2xl border border-line bg-surface p-1 shadow-lg"
          >
            {loading && (
              <li className="flex justify-center p-3">
                <Spinner small />
              </li>
            )}
            {matches.map((o) => (
              <li key={o.id} role="option" aria-selected={false}>
                <button
                  type="button"
                  className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-canvas focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none focus-visible:ring-inset"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(o)}
                >
                  <LogoBox item={o} />
                  <span className="min-w-0 break-words">
                    <span className="block text-sm text-ink">{o.name}</span>
                    {describe?.(o.id) && (
                      <span className="block text-xs text-ink-faint">{describe(o.id)}</span>
                    )}
                  </span>
                </button>
              </li>
            ))}
            {!loading && !matches.length && !(onCreate && term && !exact) && (
              <li className="p-3 text-sm text-ink-faint">
                {!term
                  ? `Every ${noun} is already picked.`
                  : exact
                    ? `“${q.trim()}” is already picked, here or in the other list.`
                    : `No ${noun} matches “${q.trim()}”.`}
              </li>
            )}
            {onCreate && term && !exact && (
              <li>
                <button
                  type="button"
                  disabled={creating}
                  className="flex w-full items-center gap-2 rounded-xl p-2 text-left text-sm font-medium text-accent hover:bg-canvas focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none focus-visible:ring-inset"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => void create()}
                >
                  {creating ? <Spinner small /> : <span aria-hidden>+</span>}
                  Add “{q.trim()}” to the list
                </button>
              </li>
            )}
          </ul>
        )}
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
