'use client';

import { useId } from 'react';
import { TONE_OPTIONS, type Tone } from '@/schemas/solution';

/** How each colour looks on the website (same as the theme's accent, warning and success) */
export const TONE_SWATCH: Record<Tone, string> = {
  p: '#5b3df5',
  s: '#e85f2a',
  t: '#0b8f6e',
};
const AUTO_SWATCH = `conic-gradient(${TONE_SWATCH.p} 0 120deg, ${TONE_SWATCH.s} 0 240deg, ${TONE_SWATCH.t} 0)`;

/** A colour picker for a group or page: Auto, Purple, Orange or Green, shown as round swatches */
export function ToneField({
  label,
  hint,
  error,
  value,
  onChange,
  onBlur,
  name,
}: {
  label: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  name: string;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <fieldset
      className="space-y-2"
      aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
    >
      <legend className="mb-2 text-sm font-semibold text-ink">{label}</legend>
      <div role="radiogroup" className="flex flex-wrap gap-2">
        {TONE_OPTIONS.map((o) => {
          const checked = value === o.value;
          return (
            <label
              key={o.value || 'auto'}
              className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent ${
                checked
                  ? 'border-accent bg-accent-soft font-semibold text-ink ring-1 ring-accent'
                  : 'border-line bg-surface text-ink-soft hover:border-ink/30'
              }`}
            >
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={checked}
                onChange={() => onChange(o.value)}
                onBlur={onBlur}
                className="sr-only"
              />
              <span
                aria-hidden
                className={`size-6 shrink-0 rounded-full border-2 ${checked ? 'border-ink' : 'border-surface shadow-[0_0_0_1px_var(--color-line)]'}`}
                style={{ background: o.value ? TONE_SWATCH[o.value] : AUTO_SWATCH }}
              />
              {o.value ? o.label : 'Auto'}
            </label>
          );
        })}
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
    </fieldset>
  );
}
