'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Button } from '@/components/ui';

export type ExportType = 'xlsx' | 'csv';

const FORMATS: { type: ExportType; label: string; text: string }[] = [
  { type: 'xlsx', label: 'Excel (.xlsx)', text: 'Opens in Excel or Google Sheets' },
  { type: 'csv', label: 'CSV (.csv)', text: 'Plain text, for any app or CRM' },
];

/** One Export button: it opens a small menu, and picking a format starts the download */
export function ExportMenu({
  onPick,
  loading,
  disabled,
}: {
  onPick: (type: ExportType) => void;
  loading: boolean;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!open) return;
    items.current[0]?.focus();
    const outside = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  const close = () => {
    setOpen(false);
    // back to the Export button (the first button in the box)
    box.current?.querySelector<HTMLButtonElement>('button')?.focus();
  };
  const pick = (type: ExportType) => {
    close();
    onPick(type);
  };
  // ↑ ↓ move between the formats, Esc closes, Tab leaves the menu
  const onKey = (e: KeyboardEvent) => {
    const i = items.current.findIndex((el) => el === document.activeElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const n = FORMATS.length;
      items.current[(i + (e.key === 'ArrowDown' ? 1 : n - 1)) % n]?.focus();
    } else if (e.key === 'Tab') setOpen(false);
  };

  return (
    <div ref={box} className="relative w-full sm:w-auto">
      <Button
        className="w-full sm:w-auto"
        aria-haspopup="menu"
        aria-expanded={open}
        loading={loading}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
      >
        {loading ? 'Exporting…' : 'Export'}
        {!loading && (
          <svg aria-hidden viewBox="0 0 20 20" className={`size-4 transition ${open ? 'rotate-180' : ''}`}>
            <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        )}
      </Button>
      {open && (
        <div
          role="menu"
          aria-label="Export format"
          onKeyDown={onKey}
          className="absolute right-0 left-0 z-30 mt-2 overflow-hidden rounded-2xl border border-line bg-surface p-1 shadow-lg sm:left-auto sm:w-64"
        >
          {FORMATS.map((f, i) => (
            <button
              key={f.type}
              ref={(el) => {
                items.current[i] = el;
              }}
              type="button"
              role="menuitem"
              onClick={() => pick(f.type)}
              className="block w-full rounded-xl px-3 py-2.5 text-left hover:bg-ink/5 focus-visible:bg-ink/5 focus-visible:outline-none"
            >
              <span className="block text-sm font-semibold text-ink">{f.label}</span>
              <span className="block text-xs text-ink-soft">{f.text}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
