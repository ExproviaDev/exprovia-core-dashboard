'use client';

import {
  createElement,
  useDeferredValue,
  useEffect,
  useRef,
  useState,
  type RefObject,
  type Ref,
} from 'react';
import type { IconType } from 'react-icons';
import { Field, inputClass } from './ui';

/*
 * Icons are Lucide names from react-icons/lu ("LuShoppingCart"). The websites render the same
 * name with react-icons, so what the picker shows is what the page shows.
 * The ~1,500 icons load on first use, in their own chunk, so pages without an icon stay light.
 */

type IconSet = Record<string, IconType>;
let loading: Promise<IconSet> | null = null;
const loadIcons = () =>
  (loading ??= import('react-icons/lu').then((m) => {
    const icons: IconSet = {};
    for (const [name, icon] of Object.entries(m)) if (name.startsWith('Lu')) icons[name] = icon as IconType;
    return icons;
  }));

/** All Lucide icons by name, or null while they load */
export function useLucideIcons() {
  const [icons, setIcons] = useState<IconSet | null>(null);
  useEffect(() => {
    let live = true;
    loadIcons().then((set) => live && setIcons(set));
    return () => {
      live = false;
    };
  }, []);
  return icons;
}

/** "LuShoppingCart" → "Shopping Cart" */
export const iconLabel = (name: string) => name.replace(/^Lu/, '').replace(/([a-z0-9])([A-Z])/g, '$1 $2');

/** One icon in a box. Empty: a dashed box. A name that is not a Lucide icon: a warning. */
export function LucideIconPreview({
  name,
  size = 'md',
}: {
  name: string | null | undefined;
  size?: 'sm' | 'md';
}) {
  const icons = useLucideIcons();
  const value = (name ?? '').trim();
  const box = size === 'sm' ? 'size-9' : 'size-11';
  const icon = value ? icons?.[value] : undefined;
  if (icon)
    return (
      <span
        title={value}
        className={`flex ${box} shrink-0 items-center justify-center rounded-xl border border-line bg-canvas text-ink`}
      >
        {createElement(icon, { size: size === 'sm' ? 18 : 22, 'aria-hidden': true })}
      </span>
    );
  const unknown = !!value && !!icons; // loaded, but no such icon
  return (
    <span
      aria-hidden
      title={unknown ? `${value} is not a Lucide icon` : value ? 'Loading…' : 'No icon'}
      className={`flex ${box} shrink-0 items-center justify-center rounded-xl border border-dashed text-xs ${
        unknown ? 'border-danger/50 text-danger' : 'border-line text-ink-faint'
      }`}
    >
      {unknown ? '!' : '—'}
    </span>
  );
}

/** How many icons the grid draws at once; type to narrow the rest */
const GRID_LIMIT = 180;

/**
 * Pick a Lucide icon: the chosen icon, and a button that opens a search box and a grid of icons.
 * The grid floats over the form (it does not push the fields below), above the button when
 * there is more room there. A click outside or Esc closes it.
 * Controlled: use it with react-hook-form's Controller (value, onChange, onBlur, ref).
 * optional: shows "No icon" to clear it ('' = no icon).
 */
export function LucideIconField({
  label,
  error,
  hint,
  value,
  onChange,
  onBlur,
  optional,
  ref,
}: {
  label: string;
  error?: string;
  hint?: string;
  value: string;
  onChange: (name: string) => void;
  onBlur?: () => void;
  optional?: boolean;
  ref?: Ref<HTMLButtonElement>;
}) {
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const openGrid = () => {
    // open upwards when the space below the field is too small for the grid
    const r = box.current?.getBoundingClientRect();
    if (r) {
      const below = window.innerHeight - r.bottom;
      setUp(below < 420 && r.top > below);
    }
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    onBlur?.();
  };
  return (
    <Field
      label={label}
      error={error}
      hint={hint ?? 'The website draws this Lucide icon in the page colour.'}
    >
      {(id, describedBy) => (
        <div ref={box} className="relative">
          <div className="flex flex-wrap items-center gap-2">
            <LucideIconPreview name={value} />
            <button
              ref={ref}
              id={id}
              type="button"
              aria-expanded={open}
              aria-describedby={describedBy}
              onClick={() => (open ? close() : openGrid())}
              className={`${inputClass} w-auto min-w-0 flex-1 text-left ${error ? 'border-danger' : ''}`}
            >
              {value ? (
                <span className="font-medium">{iconLabel(value)}</span>
              ) : (
                <span className="text-ink-faint">{optional ? 'No icon: choose one' : 'Choose an icon'}</span>
              )}
            </button>
            {optional && value && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  close();
                }}
                className="min-h-11 rounded-xl px-3 text-sm text-ink-soft hover:bg-canvas hover:text-ink"
              >
                Remove
              </button>
            )}
          </div>
          {open && (
            <IconGrid
              anchor={box}
              up={up}
              value={value}
              onPick={(name) => {
                onChange(name);
                close();
              }}
              onClose={close}
            />
          )}
        </div>
      )}
    </Field>
  );
}

function IconGrid({
  anchor,
  up,
  value,
  onPick,
  onClose,
}: {
  /** the field: a click outside it closes the grid */
  anchor: RefObject<HTMLDivElement | null>;
  up: boolean;
  value: string;
  onPick: (name: string) => void;
  onClose: () => void;
}) {
  const icons = useLucideIcons();
  const [query, setQuery] = useState('');
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!anchor.current?.contains(e.target as Node)) onClose();
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [anchor, onClose]);
  const q = useDeferredValue(query.trim().toLowerCase().replace(/\s+/g, ''));
  const names = icons ? Object.keys(icons) : [];
  const matches = q ? names.filter((n) => n.slice(2).toLowerCase().includes(q)) : names;
  // keep the chosen icon in view, first
  const shown = matches.slice(0, GRID_LIMIT);
  if (value && icons?.[value] && !shown.includes(value) && matches.includes(value)) shown.unshift(value);
  return (
    <div
      role="dialog"
      aria-label="Choose an icon"
      className={`absolute inset-x-0 z-30 space-y-2 rounded-xl border border-line bg-surface p-3 shadow-xl ${
        up ? 'bottom-full mb-2' : 'top-full mt-2'
      }`}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <input
        autoFocus
        type="search"
        aria-label="Search icons"
        placeholder="Search icons: cart, chart, shield…"
        className={inputClass}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {!icons ? (
        <p className="py-6 text-center text-sm text-ink-faint">Loading icons…</p>
      ) : matches.length === 0 ? (
        <p className="py-6 text-center text-sm text-ink-faint">No icon matches “{query}”.</p>
      ) : (
        <>
          <ul className="grid max-h-64 grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1 overflow-y-auto p-1">
            {shown.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  title={iconLabel(name)}
                  aria-label={iconLabel(name)}
                  aria-pressed={name === value}
                  onClick={() => onPick(name)}
                  className={`flex size-11 items-center justify-center rounded-lg text-ink transition hover:bg-accent/10 hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none focus-visible:ring-inset ${
                    name === value ? 'bg-accent/15 text-accent ring-2 ring-accent ring-inset' : ''
                  }`}
                >
                  {createElement(icons[name]!, { size: 20, 'aria-hidden': true })}
                </button>
              </li>
            ))}
          </ul>
          <p className="text-xs text-ink-faint">
            {matches.length > shown.length
              ? `Showing ${shown.length} of ${matches.length}. Type to find the rest.`
              : `${matches.length} icon${matches.length === 1 ? '' : 's'}`}
          </p>
        </>
      )}
    </div>
  );
}
