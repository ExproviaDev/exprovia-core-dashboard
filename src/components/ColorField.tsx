'use client';

import { useId, type Ref } from 'react';
import { Button, inputClass } from '@/components/ui';

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

/**
 * A color picker and its #RRGGBB code, the same as on Service categories.
 * With `autoLabel`, empty is allowed: the hint says what the website then uses.
 */
export function ColorField({
  label,
  hint,
  error,
  value,
  onChange,
  onBlur,
  ref,
  fallback = '#5B3DF5',
  autoLabel,
}: {
  label: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  ref?: Ref<HTMLInputElement>;
  /** shown in the picker while the code is empty or half typed */
  fallback?: string;
  /** e.g. "Auto": a button that empties the code */
  autoLabel?: string;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          type="color"
          aria-label={`Pick a color: ${label}`}
          // the picker only takes #rrggbb, so keep the last good one while typing
          value={HEX_RE.test(value) ? value : fallback}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-xl border border-line bg-surface p-1"
        />
        <input
          ref={ref}
          id={id}
          autoComplete="off"
          spellCheck={false}
          maxLength={7}
          placeholder={autoLabel ?? '#5B3DF5'} // the hint says what Auto means here
          className={`${inputClass} min-w-0 font-mono ${value ? 'uppercase' : ''}`}
          aria-invalid={!!error}
          aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
        />
        {autoLabel && value !== '' && (
          <Button className="shrink-0" onClick={() => onChange('')}>
            {autoLabel}
          </Button>
        )}
      </div>
      {hint && (
        <p id={hintId} className="text-xs text-ink-faint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
